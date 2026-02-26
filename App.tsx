
import React, { useState, useEffect, useCallback } from 'react';
import { ViewMode, Detection, SystemStatus, Notification } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import LiveFeed from './components/LiveFeed';
import ImageUpload from './components/ImageUpload';
import PythonDocs from './components/PythonDocs';
import LogsView from './components/LogsView';
import Toast from './components/Toast';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [status, setStatus] = useState<SystemStatus>(SystemStatus.IDLE);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Load detections from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('anpr_logs');
      if (saved) {
        setDetections(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to parse logs from localStorage', e);
      localStorage.removeItem('anpr_logs');
    }
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const addNotification = useCallback((message: string, type: Notification['type'] = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    const newNotif = { id, message, type };
    setNotifications(prev => [...prev, newNotif]);
    
    const timeout = type === 'progress' ? 8000 : 4000;
    setTimeout(() => {
      removeNotification(id);
    }, timeout);

    return id;
  }, [removeNotification]);

  const handleNewDetection = (det: Detection) => {
    const updated = [det, ...detections].slice(0, 100);
    setDetections(updated);
    localStorage.setItem('anpr_logs', JSON.stringify(updated));
    addNotification(`Plate ${det.plate} captured.`, 'success');
  };

  const clearLogs = () => {
    if (window.confirm('Are you sure you want to clear all detection logs?')) {
      setDetections([]);
      localStorage.removeItem('anpr_logs');
      addNotification('Logs cleared.', 'info');
    }
  };

  const renderView = () => {
    switch (currentView) {
      case ViewMode.DASHBOARD:
        return <Dashboard detections={detections} onNavigate={setCurrentView} />;
      case ViewMode.LIVE_FEED:
        return (
          <LiveFeed 
            onDetection={handleNewDetection} 
            onStatusChange={setStatus} 
            onNotify={addNotification}
          />
        );
      case ViewMode.IMAGE_UPLOAD:
        return (
          <ImageUpload 
            onDetection={handleNewDetection} 
            onStatusChange={setStatus} 
            onNotify={addNotification}
          />
        );
      case ViewMode.LOGS:
        return <LogsView detections={detections} onClear={clearLogs} />;
      case ViewMode.PYTHON_IMPLEMENTATION:
        return <PythonDocs />;
      default:
        return <Dashboard detections={detections} onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden font-sans">
      <Sidebar 
        currentView={currentView} 
        setView={(v) => { setCurrentView(v); setIsSidebarOpen(false); }} 
        systemStatus={status} 
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header with Three Line Menu Icon */}
        <header className="lg:hidden h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md flex items-center justify-between px-6 z-40">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">🛡️</span>
            <span className="font-bold text-lg tracking-tight">VisionPlate</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-slate-400 hover:text-white transition-colors"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-10 relative">
          <div className="max-w-7xl mx-auto pb-20">
            {renderView()}
          </div>
        </main>
      </div>

      {/* Global Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none items-end">
        {notifications.map(notif => (
          <Toast 
            key={notif.id} 
            message={notif.message} 
            type={notif.type} 
            onClose={() => removeNotification(notif.id)}
          />
        ))}
      </div>
    </div>
  );
};

export default App;
