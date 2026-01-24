
import React from 'react';
import { Detection, ViewMode } from '../types';

interface DashboardProps {
  detections: Detection[];
  onNavigate: (view: ViewMode) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ detections, onNavigate }) => {
  const avgConfidence = detections.length 
    ? (detections.reduce((a, b) => a + b.confidence, 0) / detections.length * 100).toFixed(1)
    : '0';

  const stats = [
    { label: 'Total Analyzed', value: detections.length, icon: '🛰️', color: 'from-blue-600 to-blue-400' },
    { label: 'Avg Accuracy', value: `${avgConfidence}%`, icon: '🎯', color: 'from-emerald-600 to-emerald-400' },
    { label: 'Active Today', value: detections.filter(d => new Date(d.timestamp).toDateString() === new Date().toDateString()).length, icon: '🕒', color: 'from-violet-600 to-violet-400' }
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-extrabold text-white tracking-tight">Fleet Intelligence</h2>
          <p className="text-slate-400 mt-2 font-medium">Operational oversight and real-time vision analytics.</p>
        </div>
        <div className="flex space-x-2">
          <span className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full text-xs font-bold uppercase tracking-widest">Secure Node</span>
          <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold uppercase tracking-widest">Verified</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="glass p-8 rounded-[2rem] hover:border-slate-700 transition-all group relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${stat.color} opacity-5 blur-3xl group-hover:opacity-10 transition-opacity`} />
            <div className="flex justify-between items-start mb-4">
              <span className="text-2xl">{stat.icon}</span>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Live Metric</span>
            </div>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
            <p className="text-5xl font-extrabold mt-2 text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-7 gap-8">
        <div className="lg:col-span-4 glass rounded-[2.5rem] overflow-hidden">
          <div className="p-8 border-b border-slate-800/50 flex justify-between items-center">
            <h3 className="font-bold text-xl text-white">Surveillance Stream</h3>
            <button 
              onClick={() => onNavigate(ViewMode.LOGS)}
              className="text-blue-400 text-sm font-bold hover:text-blue-300 transition-colors flex items-center space-x-1"
            >
              <span>Explore Logs</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <div className="divide-y divide-slate-800/50">
            {detections.slice(0, 4).map((det) => (
              <div key={det.id} className="p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors cursor-pointer group">
                <div className="flex items-center space-x-5">
                  <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center text-2xl border border-slate-700/50 group-hover:scale-110 transition-transform">
                    {det.vehicleType === 'Truck' ? '🚛' : det.vehicleType === 'Motorcycle' ? '🏍️' : '🚗'}
                  </div>
                  <div>
                    <p className="text-2xl font-mono text-blue-400 font-bold tracking-tighter">{det.plate}</p>
                    <p className="text-xs text-slate-500 font-semibold">{new Date(det.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-[10px] font-black border border-blue-500/20 mb-1">
                    CAPTURED
                  </span>
                  <p className="text-xs font-bold text-emerald-500/80">{(det.confidence * 100).toFixed(0)}% MATCH</p>
                </div>
              </div>
            ))}
            {detections.length === 0 && (
              <div className="p-16 text-center">
                <div className="text-5xl mb-4 opacity-20">📡</div>
                <p className="text-slate-500 font-bold">Awaiting primary detection event...</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-10 rounded-[2.5rem] text-white shadow-2xl shadow-blue-900/40 relative overflow-hidden group">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000" />
            <h3 className="text-3xl font-black mb-3 leading-tight">Initialize Vision Engine</h3>
            <p className="mb-8 opacity-80 font-medium text-lg">Select input source for active plate localization.</p>
            <div className="flex flex-col space-y-3">
              <button 
                onClick={() => onNavigate(ViewMode.LIVE_FEED)}
                className="w-full bg-white text-blue-900 py-4 rounded-2xl font-black hover:bg-blue-50 transition-all flex items-center justify-center space-x-2 active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                <span>LIVE FEED</span>
              </button>
              <button 
                onClick={() => onNavigate(ViewMode.IMAGE_UPLOAD)}
                className="w-full bg-blue-500/20 text-white border border-white/20 py-4 rounded-2xl font-black hover:bg-blue-500/30 transition-all flex items-center justify-center space-x-2 active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                <span>UPLOAD IMAGE</span>
              </button>
            </div>
          </div>
          
          <div className="glass p-8 rounded-[2rem] border-slate-800 group cursor-pointer hover:border-blue-500/30 transition-colors">
            <h3 className="font-black text-white mb-2 flex items-center space-x-2 uppercase text-xs tracking-widest">
              <span>🐍</span>
              <span>Developer Node</span>
            </h3>
            <p className="text-sm text-slate-400 mb-6 font-medium">Access Python implementation guides for YOLOv8 edge deployment.</p>
            <button 
              onClick={() => onNavigate(ViewMode.PYTHON_IMPLEMENTATION)}
              className="w-full bg-slate-800 text-slate-200 px-4 py-4 rounded-2xl font-bold border border-slate-700 group-hover:bg-slate-700 transition-all flex items-center justify-center space-x-2"
            >
              <span>Explore SDK</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
