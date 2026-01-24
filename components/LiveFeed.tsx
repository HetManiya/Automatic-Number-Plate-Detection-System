
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Detection, SystemStatus, Notification } from '../types';
import { GeminiService } from '../services/geminiService';

interface LiveFeedProps {
  onDetection: (det: Detection) => void;
  onStatusChange: (status: SystemStatus) => void;
  onNotify: (message: string, type: Notification['type']) => string;
}

interface FocusCapabilities {
  autoSupported: boolean;
  manualSupported: boolean;
  min: number;
  max: number;
  step: number;
}

const LiveFeed: React.FC<LiveFeedProps> = ({ onDetection, onStatusChange, onNotify }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const prevPixelsRef = useRef<Uint8ClampedArray | null>(null);
  
  const recentlyLoggedPlates = useRef<Map<string, number>>(new Map());

  const [isCapturing, setIsCapturing] = useState(false);
  const [statusText, setStatusText] = useState<string>('Ready');
  const [motionDetected, setMotionDetected] = useState<boolean>(false);
  const [activeDetections, setActiveDetections] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const [focusCaps, setFocusCaps] = useState<FocusCapabilities>({
    autoSupported: false,
    manualSupported: false,
    min: 0,
    max: 0,
    step: 0
  });
  const [focusDistance, setFocusDistance] = useState<number>(0);

  const [ocrResult, setOcrResult] = useState<string | null>(null);
  const [manualAnprResults, setManualAnprResults] = useState<any[]>([]);
  const [isManualProcessing, setIsManualProcessing] = useState(false);

  const gemini = new GeminiService();

  const MOTION_SENSITIVITY = 15; 
  const MOTION_THRESHOLD = 0.05; 
  const DOWNSAMPLE_SIZE = 64;   

  const startCamera = async () => {
    try {
      const constraints: MediaStreamConstraints = { 
        video: { 
          facingMode: 'environment', 
          width: { ideal: 1920 }, 
          height: { ideal: 1080 },
          frameRate: { ideal: 60 } 
        } 
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) videoRef.current.srcObject = stream;
      
      const track = stream.getVideoTracks()[0];
      trackRef.current = track;

      const settings = track.getSettings();
      const capabilities = (track as any).getCapabilities?.() || {};

      const hasAuto = capabilities.focusMode?.includes('continuous') || capabilities.focusMode?.includes('single-shot');
      const hasManual = capabilities.focusMode?.includes('manual') && capabilities.focusDistance;
      
      setFocusCaps({
        autoSupported: hasAuto,
        manualSupported: hasManual,
        min: capabilities.focusDistance?.min || 0,
        max: capabilities.focusDistance?.max || 0,
        step: capabilities.focusDistance?.step || 0.1
      });

      if (hasManual) {
        setFocusDistance((settings as any).focusDistance || capabilities.focusDistance.min);
      }

      setIsCapturing(true);
      onStatusChange(SystemStatus.SCANNING);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Camera access failed. Ensure permissions are granted.');
      onStatusChange(SystemStatus.ERROR);
    }
  };

  const stopCamera = () => {
    if (trackRef.current) trackRef.current.stop();
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsCapturing(false);
    onStatusChange(SystemStatus.IDLE);
    prevPixelsRef.current = null;
    setActiveDetections([]);
  };

  const handleManualFocusChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setFocusDistance(val);
    if (trackRef.current) {
      try {
        await (trackRef.current as any).applyConstraints({
          advanced: [{ focusMode: 'manual', focusDistance: val }]
        });
      } catch (err) {
        console.warn(err);
      }
    }
  };

  const triggerAutofocus = async () => {
    if (!trackRef.current) return;
    try {
      const capabilities = (trackRef.current as any).getCapabilities?.() || {};
      const mode = capabilities.focusMode?.includes('continuous') ? 'continuous' : 'single-shot';
      await (trackRef.current as any).applyConstraints({ advanced: [{ focusMode: mode }] });
      setStatusText('Recalibrating Focus...');
      setTimeout(() => setStatusText(isCapturing ? 'Active Scanning' : 'Ready'), 1500);
    } catch (err) {
      console.warn(err);
    }
  };

  const detectMotion = (ctx: CanvasRenderingContext2D, width: number, height: number): boolean => {
    const imageData = ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    if (!prevPixelsRef.current) {
      prevPixelsRef.current = new Uint8ClampedArray(pixels);
      return true;
    }
    let changedPixels = 0;
    const totalPixels = width * height;
    const prevPixels = prevPixelsRef.current;
    for (let i = 0; i < pixels.length; i += 4) {
      const diff = Math.abs(pixels[i] - prevPixels[i]);
      if (diff > MOTION_SENSITIVITY) changedPixels++;
    }
    prevPixelsRef.current = new Uint8ClampedArray(pixels);
    return (changedPixels / totalPixels) > MOTION_THRESHOLD;
  };

  const handleCaptureImage = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const base64Image = dataUrl.split(',')[1];
      
      onNotify('Snapshot captured for deep inspection...', 'progress');
      setIsManualProcessing(true);
      setOcrResult(null);
      setManualAnprResults([]);

      try {
        const [ocrText, anprData] = await Promise.all([
          gemini.performGeneralOCR(base64Image),
          gemini.analyzeFrame(base64Image)
        ]);

        setOcrResult(ocrText);
        setManualAnprResults(anprData.detections || []);

        (anprData.detections || []).forEach((d: any) => {
          onDetection({
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toISOString(),
            plate: d.plate,
            confidence: d.confidence,
            vehicleType: d.vehicleType,
            imageUrl: dataUrl,
            location: d.box
          });
        });
      } catch (err) {
        onNotify('Deep analysis failed.', 'error');
      } finally {
        setIsManualProcessing(false);
      }
    }
  };

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isCapturing) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (context) {
      canvas.width = DOWNSAMPLE_SIZE;
      canvas.height = DOWNSAMPLE_SIZE;
      context.drawImage(video, 0, 0, DOWNSAMPLE_SIZE, DOWNSAMPLE_SIZE);
      
      const hasMotion = detectMotion(context, DOWNSAMPLE_SIZE, DOWNSAMPLE_SIZE);
      setMotionDetected(hasMotion);

      if (!hasMotion) {
        setStatusText('Waiting for Motion');
        return;
      }

      onStatusChange(SystemStatus.SCANNING);
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64Image = dataUrl.split(',')[1];
      
      setStatusText('Processing Vision...');
      onStatusChange(SystemStatus.PROCESSING);
      
      try {
        const result = await gemini.analyzeFrame(base64Image);
        const detections = result.detections || [];
        const now = Date.now();
        const currentPlates: string[] = [];

        detections.forEach((d: any) => {
          if (d.plate && d.plate !== "NONE") {
            currentPlates.push(d.plate);
            const lastSeen = recentlyLoggedPlates.current.get(d.plate);
            if (!lastSeen || (now - lastSeen > 15000)) {
              onDetection({
                id: Math.random().toString(36).substr(2, 9),
                timestamp: new Date().toISOString(),
                plate: d.plate,
                confidence: d.confidence,
                vehicleType: d.vehicleType,
                location: d.box,
                imageUrl: dataUrl
              });
              recentlyLoggedPlates.current.set(d.plate, now);
            }
          }
        });

        setActiveDetections(currentPlates);
        setStatusText(currentPlates.length > 0 ? `${currentPlates.length} Plates Active` : 'Scanning Feed');
        onStatusChange(SystemStatus.SCANNING);
      } catch (err) {
        onStatusChange(SystemStatus.ERROR);
      }
    }
  }, [isCapturing, onDetection, onStatusChange, onNotify]);

  useEffect(() => {
    let interval: any;
    if (isCapturing) interval = setInterval(captureAndAnalyze, 2000); 
    return () => clearInterval(interval);
  }, [isCapturing, captureAndAnalyze]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter">Vision Stream</h2>
          <p className="text-slate-500 font-bold uppercase text-xs tracking-widest mt-1">Real-time Multi-Object Extraction</p>
        </div>
        <div className="flex items-center space-x-3 flex-wrap gap-y-3">
          {isCapturing && (
            <button
              onClick={handleCaptureImage}
              disabled={isManualProcessing}
              className={`glass px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center space-x-2 ${isManualProcessing ? 'opacity-50' : 'hover:bg-white/10 text-white'}`}
            >
              <span>{isManualProcessing ? '...' : '📸 Deep Scan'}</span>
            </button>
          )}
          {isCapturing && focusCaps.autoSupported && (
            <button
              onClick={triggerAutofocus}
              className="glass px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-300 hover:text-white hover:bg-white/10 transition-all flex items-center space-x-2"
            >
              <span>🎯 Autofocus</span>
            </button>
          )}
          <button 
            onClick={isCapturing ? stopCamera : startCamera}
            className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all ${isCapturing ? 'bg-red-500 text-white' : 'bg-blue-600 text-white shadow-blue-900/40 hover:bg-blue-500'}`}
          >
            {isCapturing ? 'Terminate' : 'Initialize Feed'}
          </button>
        </div>
      </div>

      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-tr from-blue-600 to-emerald-500 rounded-[2.5rem] blur opacity-10 group-hover:opacity-20 transition duration-1000"></div>
        <div className="relative aspect-video bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-800 shadow-2xl">
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          
          {/* Scanning HUD */}
          {isCapturing && <div className="animate-scan-line" />}
          
          <div className="absolute inset-0 pointer-events-none p-8 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <div className="px-4 py-2 bg-black/80 backdrop-blur-xl rounded-xl border border-white/10 text-white flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${isCapturing ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{statusText}</span>
                  </div>
                  <div className={`px-4 py-2 bg-black/80 backdrop-blur-xl rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest transition-colors ${motionDetected ? 'text-blue-400' : 'text-slate-500'}`}>
                    {motionDetected ? 'Motion High' : 'Stationary'}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Vision Node 08-A</p>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{new Date().toLocaleTimeString()}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 max-w-lg">
              {activeDetections.map((plate, idx) => (
                 <div key={idx} className="px-5 py-3 bg-blue-600/90 backdrop-blur-xl rounded-2xl text-xl font-mono font-black border border-white/20 text-white animate-in zoom-in-90 shadow-2xl shadow-blue-500/20">
                   {plate}
                 </div>
              ))}
            </div>
          </div>

          {/* HUD Corner Elements */}
          <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-white/20 m-4 rounded-tl-xl" />
          <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-white/20 m-4 rounded-tr-xl" />
          <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-white/20 m-4 rounded-bl-xl" />
          <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-white/20 m-4 rounded-br-xl" />
        </div>
      </div>

      {isCapturing && focusCaps.manualSupported && (
        <div className="glass p-6 rounded-3xl flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex items-center space-x-3 min-w-[180px]">
            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Lens Distance</span>
            <span className="text-blue-400 font-mono text-lg font-black">{focusDistance.toFixed(2)}</span>
          </div>
          <input 
            type="range" min={focusCaps.min} max={focusCaps.max} step={focusCaps.step}
            value={focusDistance} onChange={handleManualFocusChange}
            className="flex-1 h-2 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
        </div>
      )}

      {/* Manual Multi-Scan Overlay */}
      {(ocrResult || manualAnprResults.length > 0 || isManualProcessing) && (
        <div className="glass rounded-[2.5rem] shadow-2xl animate-in fade-in zoom-in-95 duration-500 overflow-hidden border-blue-500/30">
          <div className="bg-white/5 px-8 py-6 flex justify-between items-center border-b border-white/5">
            <h3 className="font-black text-xl flex items-center space-x-3 text-blue-400">
              <span className="text-2xl">⚡</span>
              <span className="uppercase tracking-tighter">Deep Forensic Scan</span>
            </h3>
            <button 
              onClick={() => { setOcrResult(null); setManualAnprResults([]); }}
              className="text-slate-500 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div className="p-8 space-y-8">
            {isManualProcessing ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-6">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin shadow-lg"></div>
                <div className="text-center">
                  <p className="font-black text-white text-xl uppercase tracking-widest">Crunching Metadata...</p>
                  <p className="text-slate-500 font-medium">Extracting alphanumeric signatures from scene</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Contextual Scene Text</h4>
                  <div className="bg-black/40 p-6 rounded-3xl border border-white/5 h-[200px] overflow-y-auto shadow-inner">
                    <pre className="text-sm font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {ocrResult || "No contextual text extracted."}
                    </pre>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Plates ({manualAnprResults.length})</h4>
                  <div className="bg-black/40 p-4 rounded-3xl border border-white/5 h-[200px] overflow-y-auto shadow-inner space-y-3">
                    {manualAnprResults.length > 0 ? (
                      manualAnprResults.map((res, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-slate-800 hover:border-blue-500/40 transition-all group">
                           <div>
                             <p className="text-blue-400 font-mono font-black text-2xl group-hover:scale-105 transition-transform origin-left">{res.plate}</p>
                             <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{res.vehicleType || 'Unknown Object'}</p>
                           </div>
                           <div className="text-right">
                             <p className="text-emerald-400 font-black text-lg">{(res.confidence * 100).toFixed(0)}%</p>
                             <span className="text-[8px] font-bold text-slate-600 uppercase">Match Prob</span>
                           </div>
                        </div>
                      ))
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-slate-600">
                        <p className="text-sm font-bold">Zero plates localized.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />

      <div className="glass p-10 rounded-[2.5rem] border-slate-800">
        <h3 className="font-black text-2xl mb-6 text-white tracking-tighter uppercase">Intelligence Protocol</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-4">
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-400 font-black border border-blue-500/20">01</div>
              <div>
                <p className="text-white font-bold">Parallel Acquisition</p>
                <p className="text-sm text-slate-400 leading-relaxed">System concurrently tracks and logs all identified alphanumeric signatures in the field of view.</p>
              </div>
            </div>
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-400 font-black border border-emerald-500/20">02</div>
              <div>
                <p className="text-white font-bold">Persistence Filter</p>
                <p className="text-sm text-slate-400 leading-relaxed">Stationary targets are sampled periodically but re-logged only every 15 seconds to minimize redundancy.</p>
              </div>
            </div>
          </div>
          <div className="space-y-4 text-slate-400 text-sm leading-relaxed">
            <p>For high-precision forensic needs, use <b>Deep Scan</b> to capture a high-resolution frame. This engages dual models for both OCR and localized ANPR analysis.</p>
            <p className="p-4 bg-slate-950/50 rounded-2xl border border-white/5 italic">"Automated vision provides the context, human intelligence provides the action."</p>
          </div>
        </div>
      </div>

      <style>{`
        ::-webkit-slider-runnable-track {
          cursor: pointer;
        }
        ::-webkit-slider-thumb {
          width: 20px;
          height: 20px;
          margin-top: -6px;
        }
      `}</style>
    </div>
  );
};

export default LiveFeed;
