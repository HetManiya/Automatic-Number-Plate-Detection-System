
import React, { useState } from 'react';
import { PYTHON_GUIDES } from '../constants';

const PythonDocs: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h2 className="text-3xl font-bold text-white">Local Implementation SDK</h2>
        <p className="text-slate-400 mt-2">Technical blueprint for building the Python-based ANPR backend with YOLOv8.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
            <h3 className="font-bold mb-4">System Architecture</h3>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3">
                <div className="mt-1 w-5 h-5 bg-blue-500/20 text-blue-400 rounded flex items-center justify-center text-xs font-bold">1</div>
                <div>
                  <p className="text-sm font-bold text-slate-200">Detection Engine</p>
                  <p className="text-xs text-slate-500">YOLOv8 nano/small for real-time localization.</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <div className="mt-1 w-5 h-5 bg-emerald-500/20 text-emerald-400 rounded flex items-center justify-center text-xs font-bold">2</div>
                <div>
                  <p className="text-sm font-bold text-slate-200">Recognition (OCR)</p>
                  <p className="text-xs text-slate-500">EasyOCR with multi-language English/Latin support.</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <div className="mt-1 w-5 h-5 bg-purple-500/20 text-purple-400 rounded flex items-center justify-center text-xs font-bold">3</div>
                <div>
                  <p className="text-sm font-bold text-slate-200">Data Pipeline</p>
                  <p className="text-xs text-slate-500">Pandas CSV export for timestamped logging.</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
            <h3 className="font-bold mb-2">Metrics Target</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-400 uppercase">Precision</span>
                <span className="text-blue-400">92%</span>
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full">
                <div className="bg-blue-500 h-1 rounded-full w-[92%]"></div>
              </div>
              
              <div className="flex justify-between text-xs font-medium mt-4">
                <span className="text-slate-400 uppercase">Recall</span>
                <span className="text-emerald-400">88%</span>
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full">
                <div className="bg-emerald-500 h-1 rounded-full w-[88%]"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col h-full">
            <div className="flex border-b border-slate-800 bg-slate-900/50">
              {PYTHON_GUIDES.map((guide, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveTab(idx)}
                  className={`px-6 py-4 text-sm font-medium transition-all ${
                    activeTab === idx 
                      ? 'text-blue-400 border-b-2 border-blue-500 bg-blue-500/5' 
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {guide.title}
                </button>
              ))}
            </div>
            <div className="flex-1 p-6 overflow-auto bg-[#0d1117]">
              <pre className="code-font text-sm text-slate-300">
                <code>{PYTHON_GUIDES[activeTab].code.trim()}</code>
              </pre>
            </div>
            <div className="p-4 bg-slate-900 border-t border-slate-800 flex justify-between items-center">
              <span className="text-xs text-slate-500 uppercase font-mono">LANGUAGE: {PYTHON_GUIDES[activeTab].language}</span>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(PYTHON_GUIDES[activeTab].code);
                  alert('Code copied to clipboard!');
                }}
                className="text-xs text-blue-400 font-bold hover:text-blue-300 px-3 py-1 rounded hover:bg-blue-400/10 transition-colors"
              >
                COPY SNIPPET
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <section className="bg-slate-900 p-8 rounded-3xl border border-slate-800">
        <h3 className="text-2xl font-bold mb-4">Deployment Suggestions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h4 className="font-bold text-emerald-400 mb-2">🚀 Streamlit (Internal Prototyping)</h4>
            <p className="text-sm text-slate-400 mb-4">Use Streamlit for quick internal dashboards. Use `st.camera_input` for capturing frames and `st.write` to display the CSV logs in real-time.</p>
            <div className="p-3 bg-slate-800 rounded font-mono text-xs text-slate-300">
              pip install streamlit<br/>
              streamlit run app.py
            </div>
          </div>
          <div>
            <h4 className="font-bold text-blue-400 mb-2">🌐 Flask/FastAPI (Production Edge)</h4>
            <p className="text-sm text-slate-400 mb-4">Wrap the YOLOv8 logic in a FastAPI endpoint. Use WebSockets to stream detection results to a frontend like this React app.</p>
            <div className="p-3 bg-slate-800 rounded font-mono text-xs text-slate-300">
              pip install fastapi uvicorn<br/>
              uvicorn main:app --reload
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PythonDocs;
