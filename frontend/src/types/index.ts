export interface EEGData { channels: string[]; sample_rate: number; data: Record<string, number[]>; time: number[]; duration: number; }
export interface BandPower { delta: number; theta: number; alpha: number; beta: number; gamma: number; }
export interface BrainState {
  focus: number;
  relaxation: number;
  fatigue: number;
  status: 'focused' | 'relaxed' | 'fatigued' | 'neutral';
  statusLabel: string;
  statusColor: string;
  timestamp: number;
}
export interface ChannelCorrelation {
  channel: string;
  targetChannel: string;
  correlation: number;
  coherence: number;
}
export interface CorrelationData {
  targetChannel: string;
  correlations: ChannelCorrelation[];
}

export interface RecordingFrame {
  relativeTime: number;
  eeg: EEGData;
  bands: BandPower;
  brainState: BrainState;
}

export interface Recording {
  id: string;
  name: string;
  channel: string;
  startTime: number;
  endTime: number;
  duration: number;
  frames: RecordingFrame[];
}

export type DeviceStatus = 'online' | 'offline' | 'connecting' | 'error';
export type ConnectionStep = 'idle' | 'detecting' | 'handshaking' | 'configuring' | 'streaming' | 'failed' | 'disconnected';

export interface DeviceInfo {
  id: string;
  name: string;
  model: string;
  status: DeviceStatus;
  battery: number;
  signalStrength: number;
  firmware: string;
  channels: string[];
  lastSeen: number;
}

export interface ConnectionProgress {
  step: ConnectionStep;
  stepLabel: string;
  percent: number;
  message: string;
}

export interface ConnectionResult {
  success: boolean;
  deviceId: string;
  timestamp: number;
  duration: number;
  errorMessage?: string;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  currentFrame: RecordingFrame | null;
}
