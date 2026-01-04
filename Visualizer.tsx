
import React, { useMemo } from 'react';
import { AudioStats } from '../types';

interface VisualizerProps {
  stats: AudioStats;
  active: boolean;
  alert: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ stats, active, alert }) => {
  const bars = useMemo(() => {
    if (!active || stats.frequencyData.length === 0) return Array(40).fill(5);
    // Smooth and scale data
    const res: number[] = [];
    const step = Math.floor(stats.frequencyData.length / 40);
    for (let i = 0; i < 40; i++) {
      const val = stats.frequencyData[i * step] || 0;
      res.push(Math.max(5, (val / 255) * 100));
    }
    return res;
  }, [stats.frequencyData, active]);

  return (
    <div className={`w-full h-full flex items-center justify-center gap-1 transition-colors duration-500 ${alert ? 'bg-red-500/10' : ''}`}>
      {!active ? (
        <div className="text-gray-600 text-sm flex flex-col items-center gap-3">
          <i className="fa-solid fa-microphone-slash text-4xl mb-2 opacity-20"></i>
          <span>Awaiting Input Stream...</span>
        </div>
      ) : (
        <div className="flex items-end h-64 gap-[2px] w-full px-4">
          {bars.map((height, i) => (
            <div
              key={i}
              className={`flex-1 rounded-t-sm transition-all duration-75 ${
                alert ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.3)]'
              }`}
              style={{ height: `${height}%` }}
            ></div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Visualizer;
