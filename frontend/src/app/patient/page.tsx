"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import LiveCamera from '@/components/LiveCamera';
import QuestionnaireModal from '@/components/QuestionnaireModal';

export default function PatientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{user_id: string, user_name: string} | null>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  
  // Modals
  const [showCamera, setShowCamera] = useState<{show: boolean, mode: 'live'|'manual'}>({show: false, mode: 'live'});
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [entryId, setEntryId] = useState<string | null>(null);

  // Drag Drop
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetch(`${API_URL}/me`, {credentials: 'include'})
      .then(res => res.json())
      .then(data => {
        if(data.status === 'success') {
          setUser({user_id: data.user_id, user_name: data.user_name});
        } else {
          router.push('/login');
        }
      })
      .catch(() => router.push('/login'));
  }, [router]);

  const handleLogout = async () => {
    await fetch(`${API_URL}/logout`, {credentials: 'include', method: 'POST'});
    router.push('/login');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    
    try {
      const res = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        body: fd,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResult(data);
        setEntryId(data.entry_id || null);
        setTimeout(() => setShowQuestionnaire(true), 1500);
      } else {
        alert("Error: " + data.error);
      }
    } catch (err) {
      alert("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  const handleAutoCapture = async (f: File, boxes: any) => {
    setShowCamera({show: false, mode: 'live'});
    processFile(f);
    if (boxes) {
      setTimeout(() => {
        document.getElementById('btn-analyze')?.click();
      }, 500);
    }
  };

  const submitRefine = async (answers: Record<string, string>) => {
    setShowQuestionnaire(false);
    try {
      const res = await fetch(`${API_URL}/refine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          problems: result?.problems || {}, 
          answers, 
          id: entryId 
        }),
        credentials: 'include'
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResult((prev: any) => ({ ...prev, recommendation: data.recommendation }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Helper for Severity Calculation
  const getSeverity = (count: number) => {
    if (!count || count === 0) return { percent: 0, label: 'Normal', color: 'bg-gray-200', text: 'text-gray-500' };
    const pct = Math.min(95, 15 + (count * 15));
    if (count <= 2) return { percent: pct, label: 'Mild', color: 'bg-yellow-400', text: 'text-yellow-700' };
    if (count <= 5) return { percent: pct, label: 'Moderate', color: 'bg-orange-500', text: 'text-orange-700' };
    return { percent: pct, label: 'Severe', color: 'bg-red-500', text: 'text-red-700' };
  };

  if (!user) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mb-4"></div>
      <p className="text-gray-400 font-medium text-sm">Verifying session...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col font-sans text-gray-800">
      <nav className="py-3 bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="container mx-auto px-6 flex justify-between items-center">
          <Link href="/" className="font-semibold text-lg text-gray-900 flex items-center gap-2 tracking-tight">
            <div className="w-6 h-6 bg-teal-50 text-teal-600 rounded-md flex items-center justify-center text-xs">
              <i className="fas fa-microscope"></i>
            </div>
            Nakama Skin AI
          </Link>
          <div className="flex items-center gap-6">
            <span className="text-gray-500 text-sm hidden sm:block">Patient: <span className="font-medium text-gray-900">{user.user_name}</span></span>
            <button onClick={handleLogout} className="text-sm font-medium text-gray-500 hover:text-red-600 transition-colors">Logout</button>
          </div>
        </div>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-8">
        <div className="max-w-6xl mx-auto">
          {!result ? (
            <div className="animate-in fade-in duration-500">
              <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dermatology Scan</h1>
                <p className="text-sm text-gray-500 mt-1">Select an input method to initiate AI analysis</p>
              </div>

              <div className="grid md:grid-cols-3 gap-5 max-w-4xl">
                {/* Clean Professional Cards */}
                <div 
                  className={`bg-white border rounded-xl p-6 flex flex-col items-start justify-between h-40 transition-all cursor-pointer group hover:shadow-sm hover:border-teal-200 ${
                    isDragging ? 'border-teal-400 bg-teal-50/30' : 'border-gray-200'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-10 h-10 bg-gray-50 group-hover:bg-teal-50 text-gray-600 group-hover:text-teal-600 rounded-lg flex items-center justify-center text-lg mb-4 transition-colors">
                    <i className="fas fa-file-upload"></i>
                  </div>
                  <div>
                    <h5 className="font-semibold text-sm text-gray-900">Upload Image</h5>
                    <p className="text-gray-400 text-xs mt-1">Select or drag from device</p>
                  </div>
                  <input type="file" hidden accept="image/*" ref={fileInputRef} onChange={handleFileChange} />
                </div>

                <div 
                  className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col items-start justify-between h-40 transition-all cursor-pointer group hover:shadow-sm hover:border-teal-200"
                  onClick={() => setShowCamera({show: true, mode: 'manual'})}
                >
                  <div className="w-10 h-10 bg-gray-50 group-hover:bg-teal-50 text-gray-600 group-hover:text-teal-600 rounded-lg flex items-center justify-center text-lg mb-4 transition-colors">
                    <i className="fas fa-camera"></i>
                  </div>
                  <div>
                    <h5 className="font-semibold text-sm text-gray-900">Capture Photo</h5>
                    <p className="text-gray-400 text-xs mt-1">Use device webcam</p>
                  </div>
                </div>

                <div 
                  className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col items-start justify-between h-40 transition-all cursor-pointer group hover:shadow-sm hover:border-teal-200"
                  onClick={() => setShowCamera({show: true, mode: 'live'})}
                >
                  <div className="w-10 h-10 bg-gray-50 group-hover:bg-teal-50 text-gray-600 group-hover:text-teal-600 rounded-lg flex items-center justify-center text-lg mb-4 transition-colors">
                    <i className="fas fa-video"></i>
                  </div>
                  <div>
                    <h5 className="font-semibold text-sm text-gray-900">Live Assessment</h5>
                    <p className="text-gray-400 text-xs mt-1">Real-time object tracking</p>
                  </div>
                </div>
              </div>

              {preview && (
                <div className="mt-8 bg-white p-6 rounded-xl border border-gray-200 max-w-4xl animate-in fade-in duration-300">
                  <div className="flex flex-col sm:flex-row gap-6 items-start">
                    <div className="w-full sm:w-64 shrink-0">
                      <div className="aspect-[3/4] rounded-lg overflow-hidden bg-gray-100 border border-gray-200 relative group">
                        <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                        <button onClick={() => {setPreview(''); setFile(null);}} className="absolute top-2 right-2 w-7 h-7 bg-white/80 hover:bg-white text-gray-600 rounded-md flex items-center justify-center backdrop-blur-sm shadow-sm transition-all">
                          <i className="fas fa-times text-xs"></i>
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-center pt-2">
                      <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider mb-3 w-max">Image Selected</div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">Ready for Diagnostics</h4>
                      <p className="text-sm text-gray-500 mb-6 leading-relaxed">The image will be processed securely using Nakama Skin AI architecture to detect dermatological anomalies.</p>
                      
                      <button 
                        id="btn-analyze"
                        onClick={handleAnalyze} 
                        disabled={loading}
                        className="px-6 py-2.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50 flex justify-center items-center w-max"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                            Processing...
                          </>
                        ) : (
                          <>Run Diagnostics</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Report Header */}
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 tracking-tight">Clinical Report</h2>
                  <div className="text-xs text-gray-400 mt-1">Ref ID: {entryId || 'TMP-' + Date.now().toString().slice(-6)} &bull; {new Date().toLocaleDateString()}</div>
                </div>
                <button onClick={() => {setResult(null); setFile(null); setPreview('');}} className="px-4 py-2 bg-white border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
                  New Scan
                </button>
              </div>

              <div className="grid lg:grid-cols-12 gap-8">
                {/* Left Column: Image */}
                <div className="lg:col-span-4">
                  <div className="bg-white rounded-xl border border-gray-200 p-2 shadow-sm">
                    <div className="aspect-[3/4] bg-gray-900 rounded-lg overflow-hidden relative">
                      <img src={`${API_URL}${result.result_image}`} alt="Result" className="w-full h-full object-cover opacity-95" />
                    </div>
                  </div>
                </div>

                {/* Right Column: Analytics & Rx */}
                <div className="lg:col-span-8 space-y-6">
                  {/* Conditions Analysis */}
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                      <h4 className="text-sm font-semibold text-gray-800"><i className="fas fa-chart-bar text-teal-600 mr-2"></i> Detected Conditions</h4>
                    </div>
                    <div className="p-6">
                      {(!result.problems || Object.keys(result.problems).length === 0) ? (
                        <div className="text-center py-6">
                          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center text-xl mx-auto mb-3"><i className="fas fa-check"></i></div>
                          <span className="font-semibold text-gray-900 text-sm">Healthy Skin Profile</span>
                          <p className="text-xs text-gray-500 mt-1">No significant dermatological anomalies detected.</p>
                        </div>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
                          {Object.entries(result.problems).map(([key, val]: any) => {
                            const sev = getSeverity(val);
                            return (
                              <div key={key}>
                                <div className="flex justify-between items-end mb-1.5">
                                  <span className="font-medium text-sm text-gray-800 capitalize tracking-tight">{key.replace('-', ' ')}</span>
                                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-opacity-10 ${sev.color.replace('bg-', 'bg-').replace('500', '100')} ${sev.text}`}>
                                    {sev.label}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${sev.color} transition-all duration-1000`} style={{ width: `${sev.percent}%` }}></div>
                                </div>
                                <div className="text-[10px] text-gray-400 mt-1 text-right">{val} occurrences</div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Skincare Rx */}
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                      <h4 className="text-sm font-semibold text-gray-800"><i className="fas fa-prescription-bottle-alt text-teal-600 mr-2"></i> Regimen Plan</h4>
                      <button onClick={() => setShowQuestionnaire(true)} className="text-xs text-teal-600 font-medium hover:text-teal-700">Refine Profile &rarr;</button>
                    </div>
                    <div className="p-0">
                      {result.recommendation?.skincare && result.recommendation.skincare.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                          {result.recommendation.skincare.map((step: any, idx: number) => (
                            <div key={idx} className="p-4 px-6 flex items-start group">
                              <div className="w-6 h-6 bg-gray-100 text-gray-500 rounded text-xs font-bold flex items-center justify-center mr-4 mt-0.5">
                                {idx + 1}
                              </div>
                              <div>
                                <div className="font-semibold text-sm text-gray-900">{step.step}</div>
                                <div className="text-teal-600 font-medium text-xs mb-1.5">{step.product}</div>
                                <div className="text-gray-500 text-xs leading-relaxed">{step.note}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-xs text-gray-500">No specific regimen required.</div>
                      )}
                    </div>
                  </div>
                  
                  {/* Lifestyle */}
                  {result.recommendation?.lifestyle && result.recommendation.lifestyle.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                      <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                        <h4 className="text-sm font-semibold text-gray-800"><i className="fas fa-leaf text-teal-600 mr-2"></i> Lifestyle Adjustments</h4>
                      </div>
                      <div className="p-6">
                        <ul className="space-y-4">
                          {result.recommendation.lifestyle.map((item: any, idx: number) => (
                            <li key={idx} className="flex items-start">
                               <div className="w-5 h-5 bg-gray-50 border border-gray-200 text-teal-600 rounded flex items-center justify-center shrink-0 mr-3 mt-0.5">
                                  <i className="fas fa-check text-[10px]"></i>
                               </div>
                               <div>
                                 <div className="font-medium text-sm text-gray-800">{item.step}</div>
                                 <div className="text-gray-500 text-xs mt-0.5">{item.note}</div>
                               </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Overlays */}
      {showCamera.show && (
        <LiveCamera 
          mode={showCamera.mode}
          apiUrl={API_URL} 
          onStop={() => setShowCamera({show: false, mode: 'live'})} 
          onAutoCapture={handleAutoCapture} 
        />
      )}

      {showQuestionnaire && (
        <QuestionnaireModal 
          problems={result?.problems || {}} 
          onClose={() => setShowQuestionnaire(false)} 
          onSubmit={submitRefine} 
        />
      )}
    </div>
  );
}
