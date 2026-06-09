import React, { useEffect } from 'react';
import { useEEGStore } from '../store/eeg';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  online: { label: '在线', color: '#2e7d32', bg: '#e8f5e9', dot: '#4caf50' },
  offline: { label: '离线', color: '#757575', bg: '#f5f5f5', dot: '#9e9e9e' },
  connecting: { label: '连接中', color: '#e65100', bg: '#fff3e0', dot: '#ff9800' },
  error: { label: '异常', color: '#c62828', bg: '#ffebee', dot: '#f44336' },
};

const SIGNAL_BARS = [0, 1, 2, 3, 4];

const SignalIndicator: React.FC<{ strength: number }> = ({ strength }) => {
  const level = Math.round(strength / 25);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '14px' }}>
      {SIGNAL_BARS.map(i => (
        <div
          key={i}
          style={{
            width: '3px',
            height: `${4 + i * 3}px`,
            borderRadius: '1px',
            background: i <= level ? '#4caf50' : '#e0e0e0',
            transition: 'background 0.3s',
          }}
        />
      ))}
    </div>
  );
};

const BatteryIndicator: React.FC<{ level: number }> = ({ level }) => {
  const color = level > 60 ? '#4caf50' : level > 20 ? '#ff9800' : '#f44336';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <div style={{
        width: '24px',
        height: '12px',
        border: `1.5px solid ${color}`,
        borderRadius: '2px',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        padding: '1.5px',
      }}>
        <div style={{
          width: `${level}%`,
          height: '100%',
          background: color,
          borderRadius: '1px',
          transition: 'width 0.3s',
        }} />
        <div style={{
          position: 'absolute',
          right: '-4px',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '2px',
          height: '5px',
          background: color,
          borderRadius: '0 1px 1px 0',
        }} />
      </div>
      <span style={{ fontSize: '10px', color }}>{level}%</span>
    </div>
  );
};

const formatLastSeen = (ts: number): string => {
  if (!ts) return '从未';
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  return new Date(ts).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins > 0 ? `${mins}分${secs}秒` : `${secs.toFixed(1)}秒`;
};

export const DeviceConnectionPanel: React.FC = () => {
  const {
    devices,
    connectionProgress,
    lastConnectionResult,
    connectingDeviceId,
    fetchDevices,
    connectDevice,
    disconnectDevice,
  } = useEEGStore();

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const onlineCount = devices.filter(d => d.status === 'online').length;

  return (
    <div style={{
      padding: '16px',
      background: '#fff',
      borderRadius: '12px',
      margin: '16px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
      }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>📡</span>
          设备连接
        </h3>
        <button
          onClick={fetchDevices}
          style={{
            padding: '4px 10px',
            background: '#f5f5f5',
            border: '1px solid #e0e0e0',
            borderRadius: '6px',
            fontSize: '11px',
            cursor: 'pointer',
            color: '#666',
          }}
        >
          🔄 刷新
        </button>
      </div>

      <div style={{
        display: 'flex',
        gap: '8px',
        marginBottom: '16px',
        padding: '10px 12px',
        background: '#f5f7fa',
        borderRadius: '8px',
      }}>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#333' }}>{devices.length}</div>
          <div style={{ fontSize: '10px', color: '#999' }}>总设备</div>
        </div>
        <div style={{ width: '1px', background: '#e0e0e0' }} />
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#2e7d32' }}>{onlineCount}</div>
          <div style={{ fontSize: '10px', color: '#999' }}>在线</div>
        </div>
        <div style={{ width: '1px', background: '#e0e0e0' }} />
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#757575' }}>{devices.length - onlineCount}</div>
          <div style={{ fontSize: '10px', color: '#999' }}>离线</div>
        </div>
      </div>

      {connectionProgress && (
        <div style={{
          marginBottom: '16px',
          padding: '14px',
          background: connectionProgress.step === 'failed'
            ? 'linear-gradient(135deg, #ffebee, #ffcdd2)'
            : connectionProgress.step === 'disconnected'
            ? 'linear-gradient(135deg, #f5f5f5, #e0e0e0)'
            : connectionProgress.percent === 100
            ? 'linear-gradient(135deg, #e8f5e9, #c8e6c9)'
            : 'linear-gradient(135deg, #e3f2fd, #bbdefb)',
          borderRadius: '10px',
          border: `1px solid ${
            connectionProgress.step === 'failed'
              ? '#ef9a9a'
              : connectionProgress.step === 'disconnected'
              ? '#bdbdbd'
              : connectionProgress.percent === 100
              ? '#a5d6a7'
              : '#90caf9'
          }`,
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px',
          }}>
            <span style={{
              fontSize: '13px',
              fontWeight: 600,
              color: connectionProgress.step === 'failed' ? '#c62828' : '#333',
            }}>
              {connectionProgress.stepLabel}
            </span>
            <span style={{
              fontSize: '14px',
              fontWeight: 700,
              color: connectionProgress.step === 'failed' ? '#c62828' : '#1565c0',
            }}>
              {connectionProgress.percent}%
            </span>
          </div>

          {connectionProgress.percent > 0 && connectionProgress.percent < 100 && connectionProgress.step !== 'failed' && (
            <div style={{
              height: '6px',
              background: '#90caf9',
              borderRadius: '3px',
              overflow: 'hidden',
              marginBottom: '8px',
            }}>
              <div style={{
                height: '100%',
                width: `${connectionProgress.percent}%`,
                background: 'linear-gradient(90deg, #1565c0, #42a5f5)',
                borderRadius: '3px',
                transition: 'width 0.5s ease-out',
              }} />
            </div>
          )}

          <div style={{ fontSize: '11px', color: '#666' }}>
            {connectionProgress.message}
          </div>

          {connectionProgress.step !== 'failed' && connectionProgress.percent < 100 && (
            <div style={{
              display: 'flex',
              gap: '6px',
              marginTop: '8px',
            }}>
              {['检测', '握手', '配置', '就绪'].map((label, i) => {
                const isActive = connectionProgress.percent >= (i + 1) * 25;
                return (
                  <div key={label} style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '3px 0',
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#1565c0' : '#999',
                    background: isActive ? 'rgba(21, 101, 192, 0.1)' : 'transparent',
                  }}>
                    {label}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {lastConnectionResult && !connectionProgress && (
        <div style={{
          marginBottom: '16px',
          padding: '12px',
          background: lastConnectionResult.success
            ? 'linear-gradient(135deg, #e8f5e9, #c8e6c9)'
            : 'linear-gradient(135deg, #ffebee, #ffcdd2)',
          borderRadius: '8px',
          border: `1px solid ${lastConnectionResult.success ? '#a5d6a7' : '#ef9a9a'}`,
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '14px' }}>
                {lastConnectionResult.success ? '✅' : '❌'}
              </span>
              <span style={{
                fontSize: '12px',
                fontWeight: 600,
                color: lastConnectionResult.success ? '#2e7d32' : '#c62828',
              }}>
                最近连接: {lastConnectionResult.success ? '成功' : '失败'}
              </span>
            </div>
            <span style={{ fontSize: '10px', color: '#999' }}>
              {formatDuration(lastConnectionResult.duration)}
            </span>
          </div>
          {lastConnectionResult.errorMessage && (
            <div style={{ fontSize: '11px', color: '#c62828', marginTop: '4px' }}>
              {lastConnectionResult.errorMessage}
            </div>
          )}
          <div style={{ fontSize: '10px', color: '#999', marginTop: '4px' }}>
            {new Date(lastConnectionResult.timestamp).toLocaleString('zh-CN')}
          </div>
        </div>
      )}

      <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px', fontWeight: 500 }}>
        采集设备列表
      </div>

      {devices.length === 0 ? (
        <div style={{
          padding: '24px',
          textAlign: 'center',
          color: '#999',
          fontSize: '13px',
          border: '1px dashed #e0e0e0',
          borderRadius: '8px',
        }}>
          未发现采集设备
        </div>
      ) : (
        <div style={{ maxHeight: '320px', overflow: 'auto' }}>
          {devices.map(device => {
            const cfg = STATUS_CONFIG[device.status] || STATUS_CONFIG.offline;
            const isConnecting = connectingDeviceId === device.id;

            return (
              <div
                key={device.id}
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  border: device.status === 'online' ? '2px solid #a5d6a7' : '1px solid #e0e0e0',
                  marginBottom: '8px',
                  background: device.status === 'online' ? '#f1f8e9' : '#fff',
                }}
              >
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '8px',
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '2px',
                    }}>
                      <span style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: cfg.dot,
                        animation: isConnecting ? 'devicePulse 1s infinite' : 'none',
                        flexShrink: 0,
                      }} />
                      <span style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#333',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        {device.name}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#999', marginLeft: '14px' }}>
                      {device.model} · {device.firmware}
                    </div>
                  </div>
                  <span style={{
                    padding: '2px 8px',
                    borderRadius: '10px',
                    fontSize: '10px',
                    fontWeight: 600,
                    color: cfg.color,
                    background: cfg.bg,
                    flexShrink: 0,
                    marginLeft: '8px',
                  }}>
                    {cfg.label}
                  </span>
                </div>

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '10px',
                  marginLeft: '14px',
                }}>
                  <SignalIndicator strength={device.signalStrength} />
                  <BatteryIndicator level={device.battery} />
                  <span style={{ fontSize: '10px', color: '#999' }}>
                    {formatLastSeen(device.lastSeen)}
                  </span>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '8px',
                  marginLeft: '14px',
                }}>
                  {device.status === 'online' ? (
                    <button
                      onClick={() => disconnectDevice(device.id)}
                      style={{
                        padding: '6px 14px',
                        background: '#fff3e0',
                        color: '#e65100',
                        border: '1px solid #ffcc80',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      断开连接
                    </button>
                  ) : device.status === 'connecting' ? (
                    <button
                      disabled
                      style={{
                        padding: '6px 14px',
                        background: '#e3f2fd',
                        color: '#1565c0',
                        border: '1px solid #90caf9',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'not-allowed',
                        opacity: 0.7,
                      }}
                    >
                      连接中...
                    </button>
                  ) : (
                    <button
                      onClick={() => connectDevice(device.id)}
                      style={{
                        padding: '6px 14px',
                        background: '#1565c0',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'background 0.2s',
                      }}
                    >
                      连接设备
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes devicePulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
};
