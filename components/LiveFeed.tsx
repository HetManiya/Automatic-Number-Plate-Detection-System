
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Detection } from '../types';
import { GeminiService } from '../services/geminiService';

interface LiveFeedProps {
  onDetection: (det: Detection) => void;
}

const LiveFeed: React.FC<LiveFeedProps> = ({ onDetection }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [status, setStatus] = useState<string>('Ready');
  const [lastPlate, setLastPlate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const gemini = new GeminiService();

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: 1280, height: 720 } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCapturing(true);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Could not access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setIsCapturing(false);
  };

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isCapturing) return;

    setStatus('Scanning...');
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const base64Image = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      const result = await gemini.analyzeFrame(base64Image);

      if (result && result.plate !== "NONE" && result.plate !== "ERROR") {
        if (result.plate !== lastPlate) {
          const newDetection: Detection = {
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toISOString(),
            plate: result.plate,
            confidence: result.confidence,
            vehicleType: result.vehicleType,
            location: result.box
          };
          onDetection(newDetection);
          setLastPlate(result.plate);
          setStatus(`Detected: ${result.plate}`);
        } else {
          setStatus('Ready');
        }
      } else {
        setStatus('Scanning...');
      }
    }
  }, [isCapturing, lastPlate, onDetection]);

  useEffect(() => {
    // Fixed: Using 'any' type to avoid 'NodeJS' namespace error in browser environment
    let interval: any;
    if (isCapturing) {
      interval = setInterval(captureAndAnalyze, 4000); // 4s interval to avoid rate limits
    }
    return () => clearInterval(interval);
  }, [isCapturing, captureAndAnalyze]);

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Live Feed Detection</h2>
          <p className="text-slate-400">YOLOv8 & OCR Simulation with Gemini Flash</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${isCapturing ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
            {isCapturing ? 'LIVE' : 'OFFLINE'}
          </span>
          <button 
            onClick={isCapturing ? stopCamera : startCamera}
            className={`px-4 py-2 rounded-lg font-bold transition-all ${isCapturing ? 'bg-slate-800 text-white' : 'bg-blue-600 text-white hover:bg-blue-500'}`}
          >
            {isCapturing ? 'Stop Feed' : 'Start Feed'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/50 text-red-400 rounded-xl">
          {error}
        </div>
      )}

      <div className="relative aspect-video bg-slate-900 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="w-full h-full object-cover"
        />
        
        {/* Detection Overlays would go here */}
        <div className="absolute top-4 left-4 flex space-x-2">
          <div className="px-4 py-2 bg-black/60 backdrop-blur-md rounded-xl text-xs font-mono border border-white/10 text-white">
            <span className="opacity-60">STATUS:</span> <span className="text-emerald-400 font-bold">{status}</span>
          </div>
          {lastPlate && (
             <div className="px-4 py-2 bg-blue-600/90 backdrop-blur-md rounded-xl text-sm font-bold border border-white/10 text-white animate-pulse">
               LAST PLATE: {lastPlate}
             </div>
          )}
        </div>

        {/* Scanning Animation */}
        {isCapturing && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="w-full h-1 bg-blue-500/50 absolute top-0 animate-[scan_3s_ease-in-out_infinite]" />
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
        <h3 className="font-bold text-lg mb-2">Operation Guide</h3>
        <ul className="text-sm text-slate-400 space-y-2 list-disc list-inside">
          <li>Ensure adequate lighting for better recognition.</li>
          <li>Positions vehicles within the center frame for higher confidence.</li>
          <li>System auto-scans every 4 seconds to balance performance.</li>
          <li>Use "Image Scan" for processing existing high-resolution photos.</li>
        </ul>
      </div>

      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; opacity: 0; }
          10%, 90% { opacity: 1; }
          50% { top: 100%; }
        }
      `}</style>
    </div>
  );
};

export default LiveFeed;
