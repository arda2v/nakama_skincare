"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Face Login State
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [faceStatus, setFaceStatus] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isFaceBusyRef = useRef(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const endpoint = isLogin ? '/login' : '/register';
    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        credentials: 'include'
      });
      const data = await res.json();
      
      if (data.status === 'success') {
        // Usually you'd save token here if using JWT, but we use cookies/sessions via CORS
        router.push('/patient');
      } else {
        setError(data.error || 'Terjadi kesalahan');
      }
    } catch (err) {
      setError('Gagal terhubung ke server');
    }
  };

  // --- Face Login Logic ---
  const startFaceLogin = async () => {
    setShowFaceModal(true);
    setFaceStatus('Membuka kamera...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      timerRef.current = setInterval(captureAndSendFace, 1200);
    } catch (e) {
      setFaceStatus('Gagal mengakses kamera');
    }
  };

  const stopFaceLogin = () => {
    setShowFaceModal(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    isFaceBusyRef.current = false;
  };

  const captureAndSendFace = () => {
    if (isFaceBusyRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return;

    isFaceBusyRef.current = true;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      canvas.toBlob(async (blob) => {
        if (!blob) {
          isFaceBusyRef.current = false;
          return;
        }
        const fd = new FormData();
        fd.append('file', blob, 'login.jpg');
        try {
          const res = await fetch(`${API_URL}/login_face`, {
            method: 'POST',
            body: fd,
            credentials: 'include'
          });
          const payload = await res.json();
          if (payload && payload.status === 'success') {
            stopFaceLogin();
            router.push('/patient');
          } else {
            if (payload && typeof payload.similarity === 'number') {
              setFaceStatus('Similarity: ' + payload.similarity.toFixed(2));
            }
          }
        } catch (e) {
          // ignore error and retry
        }
        isFaceBusyRef.current = false;
      }, 'image/jpeg');
    }
  };

  useEffect(() => {
    return () => {
      stopFaceLogin();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="py-4 border-b bg-white">
        <div className="container mx-auto px-5 text-center">
          <Link href="/" className="font-bold text-xl text-gray-900">Nakama Skin AI</Link>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 w-full max-w-md">
          <h4 className="text-2xl font-bold mb-6 text-center">{isLogin ? 'Masuk' : 'Daftar'}</h4>
          
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-sm text-center">{error}</div>}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[var(--color-teal-primary)]" 
                required 
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[var(--color-teal-primary)]" 
                required 
              />
            </div>
            <button type="submit" className="w-full bg-[var(--color-teal-primary)] text-white py-3 rounded-xl font-bold hover:bg-[var(--color-teal-hover)] transition-colors">
              {isLogin ? 'Login' : 'Daftar Akun'}
            </button>
          </form>

          {isLogin && (
            <>
              <div className="text-center text-gray-400 my-4 text-sm">atau</div>
              <button onClick={startFaceLogin} className="w-full bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors flex justify-center items-center">
                <i className="fas fa-camera mr-2 text-[var(--color-teal-primary)]"></i> Login dengan Wajah
              </button>
            </>
          )}

          <div className="mt-8 text-center text-sm text-gray-500">
            {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
            <button onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-[var(--color-teal-primary)] font-bold">
              {isLogin ? "Daftar di sini" : "Login di sini"}
            </button>
          </div>
        </div>
      </main>

      {/* Face Login Modal */}
      {showFaceModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center">
              <h6 className="font-bold">Login dengan Wajah</h6>
              <button onClick={stopFaceLogin} className="text-gray-400 hover:text-gray-600 text-xl">&times;</button>
            </div>
            <div className="p-4">
              <div className="bg-black rounded-2xl overflow-hidden h-64 relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
              </div>
              <div className="text-center text-sm text-gray-500 mt-3">{faceStatus}</div>
            </div>
            <div className="p-4 bg-gray-50 text-center">
              <button onClick={stopFaceLogin} className="px-6 py-2 bg-gray-200 text-gray-700 rounded-full font-medium hover:bg-gray-300 transition-colors">Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
