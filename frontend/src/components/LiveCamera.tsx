"use client";

import { useEffect, useRef, useState } from 'react';

interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  conf: number;
}

interface Props {
  mode: 'live' | 'manual';
  onStop: () => void;
  onAutoCapture: (file: File, boxes: any) => void;
  apiUrl: string;
}

export default function LiveCamera({ mode, onStop, onAutoCapture, apiUrl }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [status, setStatus] = useState('Initializing...');
  const [countdown, setCountdown] = useState<number | null>(null);

  const busyRef = useRef(false);
  const activeRef = useRef(true);
  const boxesRef = useRef<Box[]>([]); // Target boxes from API
  const currentBoxesRef = useRef<Box[]>([]); // Interpolated boxes for drawing
  const animFrameRef = useRef<number | null>(null);
  
  // Start Camera
  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    
    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        if (mode === 'live') {
          setStatus('Calibrating... Please stay still.');
          intervalId = setInterval(pollFrame, 600);
          animateOverlay();
        } else {
          setStatus('Ready to capture.');
        }
      } catch (err) {
        setStatus('Camera access denied or unavailable.');
      }
    };
    
    initCamera();

    return () => {
      activeRef.current = false;
      if (intervalId) clearInterval(intervalId);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const pollFrame = async () => {
    if (busyRef.current || !activeRef.current) return;
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    busyRef.current = true;
    const targetW = 640;
    const ratio = video.videoWidth / video.videoHeight;
    const targetH = Math.max(360, Math.round(targetW / ratio));

    const tmp = document.createElement('canvas');
    tmp.width = targetW;
    tmp.height = targetH;
    tmp.getContext('2d')?.drawImage(video, 0, 0, targetW, targetH);

    tmp.toBlob(async (blob) => {
      if (!blob) {
        busyRef.current = false;
        return;
      }
      const fd = new FormData();
      fd.append('file', blob, 'live.jpg');
      fd.append('live', 'true');
      
      try {
        const res = await fetch(`${apiUrl}/analyze`, { method: 'POST', body: fd, credentials: 'include' });
        const data = await res.json();
        if (data.status === 'success' && activeRef.current) {
          // Update target boxes
          const scaleX = video.videoWidth / targetW;
          const scaleY = video.videoHeight / targetH;
          
          boxesRef.current = (data.boxes || []).map((b: any) => ({
            x1: b[0] * scaleX,
            y1: b[1] * scaleY,
            x2: b[2] * scaleX,
            y2: b[3] * scaleY,
            label: b[4],
            conf: b[5]
          }));
          
          setStatus(`Detected ${boxesRef.current.length} conditions.`);
          
          // Auto capture logic if conditions detected
          if (boxesRef.current.length > 0) {
            captureFullRes(data.boxes);
          }
        }
      } catch (e) {
        console.error(e);
      }
      busyRef.current = false;
    }, 'image/jpeg');
  };

  const captureFullRes = (rawBoxes: any) => {
    // Prevent multiple captures
    if (!activeRef.current) return;
    activeRef.current = false;
    
    setCountdown(3);
    let counter = 3;
    const i = setInterval(() => {
      counter--;
      setCountdown(counter);
      if (counter <= 0) {
        clearInterval(i);
        const video = videoRef.current;
        if (video) {
          const c = document.createElement('canvas');
          c.width = video.videoWidth;
          c.height = video.videoHeight;
          c.getContext('2d')?.drawImage(video, 0, 0);
          c.toBlob((b) => {
            if (b) {
              onAutoCapture(new File([b], 'snapshot.jpg', { type: 'image/jpeg' }), rawBoxes);
            }
          }, 'image/jpeg');
        }
      }
    }, 1000);
  };

  const manualCapture = () => {
    const video = videoRef.current;
    if (video) {
      const c = document.createElement('canvas');
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      c.getContext('2d')?.drawImage(video, 0, 0);
      c.toBlob((b) => {
        if (b) {
          onAutoCapture(new File([b], 'snapshot.jpg', { type: 'image/jpeg' }), null);
        }
      }, 'image/jpeg');
    }
  };

  const animateOverlay = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || !activeRef.current) return;

    // Match canvas size to video size
    if (canvas.width !== video.clientWidth) {
      canvas.width = video.clientWidth;
      canvas.height = video.clientHeight;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Easing interpolation
    const easing = 0.3;
    const target = boxesRef.current;
    let current = currentBoxesRef.current;
    
    if (current.length !== target.length) {
      current = target.map(o => ({...o}));
    }

    current = current.map((c, i) => {
      const t = target[i] || c;
      return {
        x1: c.x1 + (t.x1 - c.x1) * easing,
        y1: c.y1 + (t.y1 - c.y1) * easing,
        x2: c.x2 + (t.x2 - c.x2) * easing,
        y2: c.y2 + (t.y2 - c.y2) * easing,
        label: t.label,
        conf: t.conf
      };
    });
    currentBoxesRef.current = current;

    // Drawing
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scaleX = canvas.width / video.videoWidth;
    const scaleY = canvas.height / video.videoHeight;

    current.forEach(b => {
      const rx1 = b.x1 * scaleX;
      const ry1 = b.y1 * scaleY;
      const rw = (b.x2 - b.x1) * scaleX;
      const rh = (b.y2 - b.y1) * scaleY;

      ctx.strokeStyle = '#00B5AD'; // Teal
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      
      // Draw rounded rect
      ctx.beginPath();
      ctx.roundRect(rx1, ry1, rw, rh, 8);
      ctx.stroke();

      // Label background
      const text = `${b.label} ${(b.conf*100).toFixed(0)}%`;
      ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(text).width + 16;
      const th = 24;
      
      ctx.fillStyle = '#00B5AD';
      ctx.beginPath();
      ctx.roundRect(rx1, Math.max(0, ry1 - th - 4), tw, th, 6);
      ctx.fill();

      // Label text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, rx1 + 8, Math.max(16, ry1 - 10));
    });

    animFrameRef.current = requestAnimationFrame(animateOverlay);
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <div className="p-4 bg-gradient-to-b from-black/80 to-transparent absolute top-0 w-full z-10 flex justify-between items-center text-white">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mr-3"></div>
          <span className="font-medium text-sm tracking-wide uppercase">{status}</span>
        </div>
        <button onClick={onStop} className="w-10 h-10 bg-white/20 hover:bg-white/40 backdrop-blur-md rounded-full flex items-center justify-center transition-colors">
          <i className="fas fa-times"></i>
        </button>
      </div>

      <div className="flex-1 relative bg-gray-900 overflow-hidden">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="w-full h-full object-cover transform -scale-x-100" 
        />
        {/* We flip the canvas X to match the video mirror effect visually if needed, but YOLO coordinates expect unflipped. 
            Actually, the video CSS scale-x-100 mirrors visually, we need to mirror the canvas too so boxes align. */}
        <canvas 
          ref={canvasRef} 
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none" 
        />
        
        {mode === 'live' && (
          <div className="absolute inset-0 pointer-events-none border-[6px] border-white/10 m-4 rounded-3xl">
            <div className="w-full h-[2px] bg-[var(--color-teal-primary)] shadow-[0_0_15px_#00B5AD] absolute top-1/2 animate-scan"></div>
          </div>
        )}

        {countdown !== null && mode === 'live' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20">
            <div className="text-white text-center animate-in zoom-in duration-300">
              <div className="text-8xl font-black mb-4 drop-shadow-2xl">{countdown === 0 ? '📸' : countdown}</div>
              <p className="text-xl font-medium">Hold still! Processing full scan...</p>
            </div>
          </div>
        )}

        {mode === 'manual' && (
          <div className="absolute bottom-10 inset-x-0 flex justify-center z-30">
            <button 
              onClick={manualCapture}
              className="w-20 h-20 bg-white rounded-full border-4 border-gray-300 flex items-center justify-center hover:bg-gray-100 hover:scale-105 active:scale-95 transition-all shadow-xl"
            >
              <div className="w-16 h-16 bg-[var(--color-teal-primary)] rounded-full border-2 border-white"></div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
