
import React from 'react';

interface StatusPanelProps {
  status: 'IDLE' | 'ANALYZING' | 'ALERT';
}

const StatusPanel: React.FC<StatusPanelProps> = ({ status }) => {
  const configs = {
    IDLE: {
      icon: 'fa-power-off',
      label: 'System Inactive',
      desc: 'Start analysis to monitor audio',
      color: 'gray'
    },
    ANALYZING: {
      icon: 'fa-brain',
      label: 'Deep Analysis Active',
      desc: 'Detecting acoustic artifacts...',
      color: 'blue'
    },
    ALERT: {
      icon: 'fa-triangle-exclamation',
      label: 'SPEAKERPHONE DETECTED',
      desc: 'Unauthorized hands-free mode!',
      color: 'red'
    }
  };

  const config = configs[status];

  return (
    <div className={`p-4 rounded-xl border transition-all duration-300 ${
      status === 'ALERT' 
      ? 'bg-red-500/20 border-red-500 animate-pulse shadow-lg shadow-red-500/20' 
      : status === 'ANALYZING'
      ? 'bg-blue-500/10 border-blue-500/50'
      : 'bg-gray-800/50 border-gray-700'
    }`}>
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl ${
          status === 'ALERT' ? 'bg-red-500 text-white' : 'bg-gray-800 text-gray-400'
        }`}>
          <i className={`fa-solid ${config.icon}`}></i>
        </div>
        <div>
          <h3 className={`font-bold uppercase tracking-wider ${
             status === 'ALERT' ? 'text-red-500' : 'text-gray-100'
          }`}>{config.label}</h3>
          <p className="text-xs text-gray-400">{config.desc}</p>
        </div>
      </div>
    </div>
  );
};

export default StatusPanel;
