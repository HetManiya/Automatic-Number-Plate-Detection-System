
import React from 'react';
import { Detection } from '../types';

interface LogsViewProps {
  detections: Detection[];
  onClear: () => void;
}

const LogsView: React.FC<LogsViewProps> = ({ detections, onClear }) => {
  const downloadCSV = () => {
    const headers = ["Timestamp", "Plate", "Confidence", "VehicleType"];
    const rows = detections.map(d => [
      d.timestamp,
      d.plate,
      d.confidence.toFixed(4),
      d.vehicleType || "Unknown"
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `anpr_logs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadImage = (dataUrl: string, plate: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `plate_${plate}_${new Date().getTime()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Detection Logs</h2>
          <p className="text-slate-400">Historical archive of all recognized vehicle plates.</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={downloadCSV}
            disabled={detections.length === 0}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <span>📥 Export CSV</span>
          </button>
          <button 
            onClick={onClear}
            disabled={detections.length === 0}
            className="px-6 py-2 bg-slate-800 hover:bg-red-500/20 hover:text-red-400 text-slate-400 rounded-xl font-bold transition-all border border-slate-700 disabled:opacity-50"
          >
            Clear Data
          </button>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-800/50 border-b border-slate-800">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Timestamp</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Plate Number</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Confidence</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Category</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {detections.map((det) => (
                <tr key={det.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="text-sm text-slate-300">
                      {new Date(det.timestamp).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {new Date(det.timestamp).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xl font-mono text-blue-400 font-bold bg-blue-500/5 px-3 py-1 rounded-lg border border-blue-500/10">
                      {det.plate}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500" 
                          style={{ width: `${det.confidence * 100}%` }}
                        />
                      </div>
                      <span className="text-sm text-emerald-400 font-bold">
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 capitalize text-slate-400 text-sm font-medium">
                    {det.vehicleType || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      {det.imageUrl && (
                        <button
                          onClick={() => downloadImage(det.imageUrl!, det.plate)}
                          className="p-2 bg-slate-800 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-slate-700"
                          title="Download Captured Frame"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </button>
                      )}
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        VERIFIED
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
              {detections.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center">
                    <div className="text-6xl mb-4 opacity-20">🗂️</div>
                    <p className="text-slate-500 font-medium">No detection history available in the local database.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LogsView;
