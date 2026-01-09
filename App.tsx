
import React, { useState, useEffect } from 'react';
import { ViewMode, Detection } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import LiveFeed from './components/LiveFeed';
import ImageUpload from './components/ImageUpload';
import PythonDocs from './components/PythonDocs';
import LogsView from './components/LogsView';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.DASHBOARD);
  const [detections, setDetections] = useState<Detection[]>([]);

  // Load detections from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('anpr_logs');
    if (saved) {
      setDetections(JSON.parse(saved));
    }
  }, []);

  const handleNewDetection = (det: Detection) => {
    const updated = [det, ...detections].slice(0, 100);
    setDetections(updated);
    localStorage.setItem('anpr_logs', JSON.stringify(updated));
  };

  const clearLogs = () => {
    setDetections([]);
    localStorage.removeItem('anpr_logs');
  };

  const renderView = () => {
    switch (currentView) {
      case ViewMode.DASHBOARD:
        return <Dashboard detections={detections} onNavigate={setCurrentView} />;
      case ViewMode.LIVE_FEED:
        return <LiveFeed onDetection={handleNewDetection} />;
      case ViewMode.IMAGE_UPLOAD:
        return <ImageUpload onDetection={handleNewDetection} />;
      case ViewMode.LOGS:
        return <LogsView detections={detections} onClear={clearLogs} />;
      case ViewMode.PYTHON_IMPLEMENTATION:
        return <PythonDocs />;
      default:
        return <Dashboard detections={detections} onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      <Sidebar currentView={currentView} setView={setCurrentView} />
      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
