
import React from 'react';
import { DetectionResult } from '../types';

interface DetectionLogProps {
  logs: DetectionResult[];
}

const DetectionLog: React.FC<DetectionLogProps> = ({ logs }) => {
  if (logs.length === 0) {
    return (
      <div className="h-48 flex flex-col items-center justify-center text-gray-600 border-2 border-dashed border-gray-800 rounded-xl">
        <i className="fa-solid fa-list-check text-2xl mb-2 opacity-20"></i>
        <p className="text-sm">No detection events recorded</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
      {logs.map((log) => (
        <div 
          key={log.timestamp}
          className="p-4 bg-gray-950 rounded-xl border border-gray-800 flex items-start gap-4 animate-in slide-in-from-right duration-300"
        >
          <div className="bg-red-500/10 p-2 rounded-lg">
            <i className="fa-solid fa-bullhorn text-red-500"></i>
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-bold text-red-400">Speaker Detected</span>
              <span className="text-xs text-gray-500">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed mb-2">
              {log.reasoning}
            </p>
            <div className="flex items-center gap-2">
              <div className="h-1 flex-1 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-red-500" 
                  style={{ width: `${log.confidence * 100}%` }}
                ></div>
              </div>
              <span className="text-[10px] font-mono text-gray-500">
                {(log.confidence * 100).toFixed(0)}% CONF
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DetectionLog;
