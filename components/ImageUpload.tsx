
import React, { useState, useRef, useEffect } from 'react';
import { Detection, SystemStatus, Notification } from '../types';
import { GeminiService } from '../services/geminiService';

interface ImageUploadProps {
  onDetection: (det: Detection) => void;
  onStatusChange: (status: SystemStatus) => void;
  onNotify: (message: string, type: Notification['type']) => string;
}

const ImageUpload: React.FC<ImageUploadProps> = ({ onDetection, onStatusChange, onNotify }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const gemini = new GeminiService();

  useEffect(() => {
    return () => onStatusChange(SystemStatus.IDLE);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 10MB limit check (10 * 1024 * 1024 bytes)
      const MAX_FILE_SIZE = 10 * 1024 * 1024;
      
      if (file.size > MAX_FILE_SIZE) {
        onNotify(`File is too large (${(file.size / (1024 * 1024)).toFixed(2)}MB). Maximum size allowed is 10MB.`, 'error');
        if (fileInputRef.current) {
          fileInputRef.current.value = ''; // Reset input so user can try again
        }
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setResult(null);
        onStatusChange(SystemStatus.IDLE);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!selectedImage) return;
    
    setAnalyzing(true);
    onStatusChange(SystemStatus.PROCESSING);
    onNotify('Initiating Vision Engine for high-precision scan...', 'progress');
    
    try {
      const base64 = selectedImage.split(',')[1];
      const data = await gemini.analyzeFrame(base64);
      
      const firstDetection = data.detections && data.detections.length > 0 ? data.detections[0] : null;
      
      setResult(firstDetection || { plate: "NONE", confidence: 0, vehicleType: "Unknown" });
      setAnalyzing(false);
      onStatusChange(SystemStatus.IDLE);

      if (firstDetection && firstDetection.plate && firstDetection.plate !== "NONE") {
        onDetection({
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date().toISOString(),
          plate: firstDetection.plate,
          confidence: firstDetection.confidence,
          vehicleType: firstDetection.vehicleType,
          imageUrl: selectedImage,
          location: firstDetection.box
        });
      } else {
        onNotify('No license plate detected in image.', 'info');
      }
    } catch (err) {
      console.error(err);
      setAnalyzing(false);
      onStatusChange(SystemStatus.ERROR);
      onNotify('Processing failed. Please try again.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-bold text-white">Manual Image Scan</h2>
        <p className="text-slate-400 mt-2">Upload vehicle photos for high-precision plate recognition.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`aspect-square rounded-3xl border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden relative ${
              selectedImage ? 'border-blue-500/50' : 'border-slate-800 hover:border-slate-600 hover:bg-slate-900/50'
            }`}
          >
            {selectedImage ? (
              <>
                <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <span className="text-white font-bold">Change Image</span>
                </div>
              </>
            ) : (
              <div className="text-center p-8">
                <div className="text-5xl mb-4">📸</div>
                <p className="text-slate-300 font-bold">Drop image or click to upload</p>
                <p className="text-slate-500 text-sm mt-2">Supports JPG, PNG (Max 10MB)</p>
              </div>
            )}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              className="hidden" 
              accept="image/*" 
            />
          </div>
          
          <button 
            disabled={!selectedImage || analyzing}
            onClick={processImage}
            className={`w-full py-4 rounded-2xl font-bold text-lg transition-all ${
              !selectedImage || analyzing 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20'
            }`}
          >
            {analyzing ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-3 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing AI Engine...
              </span>
            ) : 'Analyze Vehicle Plate'}
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800 h-full flex flex-col">
            <h3 className="text-xl font-bold mb-6">Extraction Results</h3>
            
            {result ? (
              <div className="space-y-6 flex-1">
                <div className="p-6 bg-slate-800/50 rounded-2xl border border-slate-700">
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mb-2">Detected Plate Number</p>
                  <p className="text-5xl font-mono text-blue-400 font-bold break-all">
                    {result.plate !== "NONE" ? result.plate : "No Plate Found"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
                    <p className="text-slate-500 text-xs font-bold mb-1">Confidence Score</p>
                    <p className="text-2xl font-bold text-emerald-400">{(result.confidence * 100).toFixed(1)}%</p>
                  </div>
                  <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
                    <p className="text-slate-500 text-xs font-bold mb-1">Vehicle Category</p>
                    <p className="text-2xl font-bold text-white capitalize">{result.vehicleType || "Unclassified"}</p>
                  </div>
                </div>

                <div className="mt-auto pt-6 border-t border-slate-800">
                  <div className="flex items-center space-x-2 text-slate-400 text-sm">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                    <span>Processed via Gemini 3 Flash Engine</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-600 text-center">
                <div className="text-6xl mb-4">🔍</div>
                <p>Upload an image and run analysis to see detailed metadata</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageUpload;
