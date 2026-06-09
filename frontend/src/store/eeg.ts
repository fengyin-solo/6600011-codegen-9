import { create } from 'zustand';
import { EEGData, BandPower, BrainState, CorrelationData, Recording, RecordingFrame, PlaybackState, DeviceInfo, ConnectionProgress, ConnectionResult } from '../types';

const STORAGE_KEY = 'eeg_recordings';

const loadRecordings = (): Recording[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const saveRecordings = (recordings: Recording[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recordings));
  } catch {}
};

const API_BASE = 'http://localhost:8000/api';

const CONNECTION_STEPS: { step: ConnectionProgress['step']; label: string; percent: number; message: string }[] = [
  { step: 'detecting', label: '设备检测', percent: 20, message: '正在搜索附近采集设备...' },
  { step: 'handshaking', label: '握手认证', percent: 45, message: '正在与设备建立通信...' },
  { step: 'configuring', label: '参数配置', percent: 70, message: '正在配置采样参数...' },
  { step: 'streaming', label: '数据流就绪', percent: 95, message: '正在建立数据通道...' },
];

interface EEGState {
  eegData: EEGData | null;
  selectedChannel: string;
  bandPower: BandPower | null;
  isStreaming: boolean;
  brainState: BrainState | null;
  correlationData: CorrelationData | null;
  isRecording: boolean;
  recordingStartTime: number;
  currentRecordingFrames: RecordingFrame[];
  recordings: Recording[];
  playbackMode: boolean;
  activeRecording: Recording | null;
  playbackState: PlaybackState;
  devices: DeviceInfo[];
  connectionProgress: ConnectionProgress | null;
  lastConnectionResult: ConnectionResult | null;
  connectingDeviceId: string | null;
  setEEGData: (d: EEGData | null) => void;
  setChannel: (c: string) => void;
  setBandPower: (b: BandPower | null) => void;
  setStreaming: (v: boolean) => void;
  setBrainState: (s: BrainState | null) => void;
  setCorrelationData: (c: CorrelationData | null) => void;
  startRecording: () => void;
  stopRecording: (name: string) => void;
  addRecordingFrame: (eeg: EEGData, bands: BandPower, brainState: BrainState) => void;
  deleteRecording: (id: string) => void;
  enterPlaybackMode: (recording: Recording) => void;
  exitPlaybackMode: () => void;
  setPlaybackTime: (time: number) => void;
  togglePlayback: () => void;
  setPlaybackPlaying: (playing: boolean) => void;
  fetchDevices: () => Promise<void>;
  connectDevice: (deviceId: string) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
}

export const useEEGStore = create<EEGState>((set, get) => ({
  eegData: null,
  selectedChannel: 'Fp1',
  bandPower: null,
  isStreaming: false,
  brainState: null,
  correlationData: null,
  isRecording: false,
  recordingStartTime: 0,
  currentRecordingFrames: [],
  recordings: loadRecordings(),
  playbackMode: false,
  activeRecording: null,
  playbackState: {
    isPlaying: false,
    currentTime: 0,
    currentFrame: null,
  },
  devices: [],
  connectionProgress: null,
  lastConnectionResult: null,
  connectingDeviceId: null,
  setEEGData: (d) => set({ eegData: d }),
  setChannel: (c) => set({ selectedChannel: c }),
  setBandPower: (b) => set({ bandPower: b }),
  setStreaming: (v) => set({ isStreaming: v }),
  setBrainState: (s) => set({ brainState: s }),
  setCorrelationData: (c) => set({ correlationData: c }),
  startRecording: () => {
    const { selectedChannel } = get();
    set({
      isRecording: true,
      recordingStartTime: Date.now(),
      currentRecordingFrames: [],
      playbackMode: false,
      activeRecording: null,
    });
  },
  stopRecording: (name: string) => {
    const { currentRecordingFrames, recordingStartTime, selectedChannel } = get();
    if (currentRecordingFrames.length === 0) {
      set({ isRecording: false, currentRecordingFrames: [] });
      return;
    }
    const endTime = Date.now();
    const duration = (endTime - recordingStartTime) / 1000;
    const newRecording: Recording = {
      id: `rec_${endTime}`,
      name: name || `录制 ${new Date(recordingStartTime).toLocaleString()}`,
      channel: selectedChannel,
      startTime: recordingStartTime,
      endTime,
      duration,
      frames: currentRecordingFrames,
    };
    const recordings = [...get().recordings, newRecording];
    saveRecordings(recordings);
    set({
      isRecording: false,
      recordingStartTime: 0,
      currentRecordingFrames: [],
      recordings,
    });
  },
  addRecordingFrame: (eeg, bands, brainState) => {
    const { isRecording, recordingStartTime, currentRecordingFrames } = get();
    if (!isRecording) return;
    const relativeTime = (Date.now() - recordingStartTime) / 1000;
    const frame: RecordingFrame = { relativeTime, eeg, bands, brainState };
    set({ currentRecordingFrames: [...currentRecordingFrames, frame] });
  },
  deleteRecording: (id) => {
    const recordings = get().recordings.filter(r => r.id !== id);
    saveRecordings(recordings);
    const { activeRecording } = get();
    if (activeRecording?.id === id) {
      set({ recordings, playbackMode: false, activeRecording: null });
    } else {
      set({ recordings });
    }
  },
  enterPlaybackMode: (recording) => {
    if (recording.frames.length === 0) return;
    set({
      playbackMode: true,
      activeRecording: recording,
      playbackState: {
        isPlaying: false,
        currentTime: 0,
        currentFrame: recording.frames[0],
      },
      eegData: recording.frames[0].eeg,
      bandPower: recording.frames[0].bands,
      brainState: recording.frames[0].brainState,
    });
  },
  exitPlaybackMode: () => {
    set({
      playbackMode: false,
      activeRecording: null,
      playbackState: {
        isPlaying: false,
        currentTime: 0,
        currentFrame: null,
      },
    });
  },
  setPlaybackTime: (time) => {
    const { activeRecording } = get();
    if (!activeRecording || activeRecording.frames.length === 0) return;
    const frames = activeRecording.frames;
    let frameIndex = 0;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i].relativeTime <= time) {
        frameIndex = i;
      } else {
        break;
      }
    }
    const frame = frames[frameIndex];
    set({
      playbackState: {
        ...get().playbackState,
        currentTime: time,
        currentFrame: frame,
      },
      eegData: frame.eeg,
      bandPower: frame.bands,
      brainState: frame.brainState,
    });
  },
  togglePlayback: () => {
    const { playbackState } = get();
    set({
      playbackState: {
        ...playbackState,
        isPlaying: !playbackState.isPlaying,
      },
    });
  },
  setPlaybackPlaying: (playing) => {
    set({
      playbackState: {
        ...get().playbackState,
        isPlaying: playing,
      },
    });
  },
  fetchDevices: async () => {
    try {
      const res = await fetch(`${API_BASE}/device/list`);
      const data = await res.json();
      set({ devices: data.devices });
    } catch {
      set({ devices: [] });
    }
  },
  connectDevice: async (deviceId: string) => {
    const startTime = Date.now();
    const device = get().devices.find(d => d.id === deviceId);
    if (!device) return;

    set({
      connectingDeviceId: deviceId,
      connectionProgress: { step: 'detecting', stepLabel: '设备检测', percent: 5, message: '开始连接...' },
      devices: get().devices.map(d => d.id === deviceId ? { ...d, status: 'connecting' as const } : d),
    });

    for (const stepInfo of CONNECTION_STEPS) {
      await new Promise<void>(resolve => setTimeout(resolve, 600 + Math.random() * 800));
      set({
        connectionProgress: {
          step: stepInfo.step,
          stepLabel: stepInfo.label,
          percent: stepInfo.percent,
          message: stepInfo.message,
        },
      });
    }

    const shouldSucceed = deviceId !== 'dev_error';
    const duration = (Date.now() - startTime) / 1000;

    if (shouldSucceed) {
      try {
        await fetch(`${API_BASE}/device/connect/${deviceId}`, { method: 'POST' });
      } catch {}

      set({
        connectionProgress: {
          step: 'streaming',
          stepLabel: '已连接',
          percent: 100,
          message: '设备连接成功，数据流已就绪',
        },
        devices: get().devices.map(d => d.id === deviceId ? { ...d, status: 'online' as const, lastSeen: Date.now() } : d),
        lastConnectionResult: { success: true, deviceId, timestamp: Date.now(), duration },
        isStreaming: true,
      });

      setTimeout(() => {
        set({ connectionProgress: null, connectingDeviceId: null });
      }, 1500);
    } else {
      set({
        connectionProgress: {
          step: 'failed',
          stepLabel: '连接失败',
          percent: 0,
          message: '设备连接失败，请检查设备状态',
        },
        devices: get().devices.map(d => d.id === deviceId ? { ...d, status: 'error' as const } : d),
        lastConnectionResult: { success: false, deviceId, timestamp: Date.now(), duration, errorMessage: '设备连接失败，请检查设备状态' },
      });
    }
  },
  disconnectDevice: async (deviceId: string) => {
    try {
      await fetch(`${API_BASE}/device/disconnect/${deviceId}`, { method: 'POST' });
    } catch {}

    const wasStreaming = get().devices.find(d => d.id === deviceId)?.status === 'online';
    set({
      devices: get().devices.map(d => d.id === deviceId ? { ...d, status: 'offline' as const, lastSeen: Date.now() } : d),
      connectionProgress: {
        step: 'disconnected',
        stepLabel: '已断开',
        percent: 0,
        message: '设备已断开连接',
      },
      ...(wasStreaming ? { isStreaming: false } : {}),
    });
    setTimeout(() => set({ connectionProgress: null }), 1500);
  },
}));
