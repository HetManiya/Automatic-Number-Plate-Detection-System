
import React from 'react';
import { Detection, ViewMode } from '../types';

interface DashboardProps {
  detections: Detection[];
  onNavigate: (view: ViewMode) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ detections, onNavigate }) => {
  const stats = [
    { label: 'Total Scans', value: detections.length, color: 'text-blue-400' },
    { label: 'Avg Confidence', value: detections.length ? `${(detections.reduce((a, b) => a + b.confidence, 0) / detections.length * 100).toFixed(1)}%` : '0%', color: 'text-emerald-400' },
    { label: 'Today', value: detections.filter(d => new Date(d.timestamp).toDateString() === new Date().toDateString()).length, color: 'text-purple-400' }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-bold text-white">System Dashboard</h2>
        <p className="text-slate-400 mt-2">Real-time Automatic Number Plate Recognition analytics.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-blue-500/50 transition-all">
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">{stat.label}</p>
            <p className={`text-4xl font-bold mt-2 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-6 border-b border-slate-800 flex justify-between items-center">
            <h3 className="font-bold text-lg">Recent Detections</h3>
            <button 
              onClick={() => onNavigate(ViewMode.LOGS)}
              className="text-blue-400 text-sm hover:underline"
            >
              View All Logs
            </button>
          </div>
          <div className="divide-y divide-slate-800">
            {detections.slice(0, 5).map((det) => (
              <div key={det.id} className="p-4 flex items-center justify-between hover:bg-slate-800/50">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-slate-800 rounded flex items-center justify-center text-xl">
                    🚗
                  </div>
                  <div>
                    <p className="text-xl font-mono text-blue-300 font-bold">{det.plate}</p>
                    <p className="text-xs text-slate-500">{new Date(det.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded text-xs border border-emerald-500/20">
                    {(det.confidence * 100).toFixed(1)}% Conf
                  </span>
                </div>
              </div>
            ))}
            {detections.length === 0 && (
              <div className="p-8 text-center text-slate-500">
                No detections recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-2xl text-white">
            <h3 className="text-2xl font-bold mb-4">Start New Scan</h3>
            <p className="mb-6 opacity-90">Ready to deploy the vision engine? Choose an input source below.</p>
            <div className="flex space-x-4">
              <button 
                onClick={() => onNavigate(ViewMode.LIVE_FEED)}
                className="flex-1 bg-white text-blue-700 px-4 py-3 rounded-xl font-bold hover:bg-blue-50 transition-colors"
              >
                📹 Live Camera
              </button>
              <button 
                onClick={() => onNavigate(ViewMode.IMAGE_UPLOAD)}
                className="flex-1 bg-blue-500 text-white px-4 py-3 rounded-xl font-bold hover:bg-blue-400 transition-colors"
              >
                📁 Upload Image
              </button>
            </div>
          </div>
          
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
            <h3 className="font-bold mb-4">Implementation Hub</h3>
            <p className="text-sm text-slate-400 mb-4">Get the Python code for YOLOv8 and EasyOCR integration.</p>
            <button 
              onClick={() => onNavigate(ViewMode.PYTHON_IMPLEMENTATION)}
              className="w-full bg-slate-800 text-slate-200 px-4 py-3 rounded-xl font-medium border border-slate-700 hover:border-slate-500 transition-all flex items-center justify-center space-x-2"
            >
              <span>🐍 Browse Source Code</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
