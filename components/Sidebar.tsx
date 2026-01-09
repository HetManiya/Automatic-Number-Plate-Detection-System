
import React from 'react';
import { ViewMode } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  setView: (view: ViewMode) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: ViewMode.DASHBOARD, label: 'Overview', icon: '📊' },
    { id: ViewMode.LIVE_FEED, label: 'Live Camera', icon: '📹' },
    { id: ViewMode.IMAGE_UPLOAD, label: 'Image Scan', icon: '📁' },
    { id: ViewMode.LOGS, label: 'Detection Logs', icon: '📜' },
    { id: ViewMode.PYTHON_IMPLEMENTATION, label: 'Python SDK', icon: '🐍' },
  ];

  return (
    <aside className="w-20 md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
      <div className="p-6">
        <h1 className="hidden md:block text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
          VisionPlate
        </h1>
        <div className="md:hidden text-center text-2xl">🛡️</div>
      </div>

      <nav className="flex-1 mt-6">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`w-full flex items-center p-4 transition-colors ${
              currentView === item.id
                ? 'bg-blue-600/10 text-blue-400 border-r-4 border-blue-500'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="hidden md:block ml-4 font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="hidden md:flex items-center space-x-2 p-3 bg-slate-800 rounded-lg">
          <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs text-slate-400 font-medium">SYSTEM STATUS: READY</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
