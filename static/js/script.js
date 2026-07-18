
// --- GLOBAL VARIABLES ---
let videoStream = null;
let currentFile = null;
let cameraModal = null;
let liveInterval = null;
let liveActive = false;
let liveBusy = false;
let liveSize = { w: 0, h: 0 };
let overlayAnimId = null;
let overlayState = { current: [], target: [] };
let livePhase = 'idle';
let calibDeadline = 0;
let trackingAnimId = null;
let tracker = { roi: null, base: null, search: 64, lastBoxes: [], w: 0, h: 0, scale: 0.5, frame: 0, vel: { x: 0, y: 0 }, kVel: 0.6, minStep: 0.5, off: { x: 0, y: 0 } };
let redetectTimer = null;
let questionAsked = false;
let lastProblems = {};

// --- 1. NAVIGATION LOGIC ---
function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('section').forEach(sec => {
        sec.classList.add('d-none');
        sec.classList.remove('d-block');
    });

    // Show target page
    const target = document.getElementById(pageId);
    if (target) {
        target.classList.remove('d-none');
        target.classList.add('d-block');
        window.scrollTo(0, 0);
    }
}

// --- 2. FILE HANDLING ---
function handleFileSelect(input) {
    if (input.files && input.files[0]) {
        currentFile = input.files[0];
        // Auto-submit when file is selected
        processAnalysis();
    }
}

// --- 3. CAMERA LOGIC ---
function openCameraModal() {
    const modalEl = document.getElementById('cameraModal');
    if (typeof bootstrap !== 'undefined') {
        cameraModal = new bootstrap.Modal(modalEl);
        cameraModal.show();
        startCamera();
        
        modalEl.addEventListener('hidden.bs.modal', function () {
            stopCamera();
        });
    }
}

async function startCamera() {
    try {
        const video = document.getElementById('videoElement');
        videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = videoStream;
    } catch (err) {
        alert("Cannot access camera: " + err);
    }
}

function stopCamera() {
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
        videoStream = null;
    }
}

function takeSnapshot() {
    const video = document.getElementById('videoElement');
    const canvas = document.getElementById('canvasElement');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    canvas.toBlob(blob => {
        currentFile = blob;
        if (cameraModal) cameraModal.hide();
        stopLiveStream();
        // Auto-submit after capture
        processAnalysis();
    }, 'image/jpeg');
}

// --- 4. ANALYSIS LOGIC ---
async function processAnalysis() {
    if (!currentFile) return;

    // Show Loading
    document.getElementById('loading').style.display = 'flex';

    const formData = new FormData();
    if (currentFile instanceof Blob && !currentFile.name) {
        formData.append('file', currentFile, "snapshot.jpg");
    } else {
        formData.append('file', currentFile);
    }
    // Patient name is taken from login session on the server

    try {
        const response = await fetch('/analyze', { method: 'POST', body: formData });
        const data = await response.json();

        // Hide Loading
        document.getElementById('loading').style.display = 'none';

        if (data.status === 'success') {
            renderResults(data);
            showPage('results-page');
            lastProblems = data.problems || {};
            window.currentRecordId = data.entry_id || null;
            questionAsked = false;
            showQuestionnaire(data);
        } else {
            alert("Analysis Error: " + data.error);
        }
    } catch (error) {
        console.error(error);
        document.getElementById('loading').style.display = 'none';
        alert("Server Connection Failed.");
    }
}

// --- 5. RENDER RESULTS ---
function renderResults(data) {
    // A. Set Image & Date
    const img = document.getElementById('resultImage');
    img.src = data.result_image + "?t=" + new Date().getTime();
    
    const dateEl = document.getElementById('scan-date');
    if(dateEl) dateEl.innerText = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });

    // B. Render Analysis Grid (Progress Bars)
    const grid = document.getElementById('analysis-grid');
    grid.innerHTML = "";

    // Define standard parameters to show (even if 0)
    const standardParams = [
        { key: 'Acne', label: 'Acne', icon: 'fa-dot-circle' },
        { key: 'Blackheads', label: 'Blackheads', icon: 'fa-ellipsis-h' },
        { key: 'Dark-Spots', label: 'Dark Spots', icon: 'fa-adjust' },
        { key: 'Dry', label: 'Dry Skin', icon: 'fa-feather' },
        { key: 'Pores', label: 'Enlarged Pores', icon: 'fa-braille' },
        { key: 'Eyebags', label: 'Eyebags', icon: 'fa-eye' },
        { key: 'Oily', label: 'Oily Skin', icon: 'fa-tint' },
        { key: 'Redness', label: 'Skin Redness', icon: 'fa-fire' },
        { key: 'Whiteheads', label: 'Whiteheads', icon: 'fa-circle' },
        { key: 'Wrinkles', label: 'Wrinkles', icon: 'fa-history' }
    ];

    const detected = data.problems || {};
    const boxes = Array.isArray(data.boxes) ? data.boxes : [];
    let maxCount = 0;
    Object.keys(detected).forEach(k => { maxCount = Math.max(maxCount, detected[k] || 0); });
    const confStats = {};
    const confMin = 0.35;
    boxes.forEach(b => {
        const lbl = String(b[4] || '').toLowerCase();
        const cf = typeof b[5] === 'number' ? b[5] : 0;
        if (cf < confMin) return; // drop low-confidence boxes
        if (!confStats[lbl]) confStats[lbl] = { sum: 0, n: 0 };
        confStats[lbl].sum += cf;
        confStats[lbl].n += 1;
    });
    
    standardParams.forEach(param => {
        let count = 0;
        Object.keys(detected).forEach(k => {
            if (k.toLowerCase().includes(param.key.toLowerCase())) count += detected[k] || 0;
        });

        // Calculate average confidence for this parameter
        let confSum = 0;
        let confN = 0;
        Object.keys(confStats).forEach(lbl => {
            if (lbl.includes(param.key.toLowerCase())) {
                confSum += confStats[lbl].sum;
                confN += confStats[lbl].n;
            }
        });
        const avgConf = confN ? (confSum / confN) : 0; // 0.0 to 1.0
        const avgConfPercent = avgConf * 100; // 0 to 100

        // --- REVISI: Logika Persen Dinamis (0-100) ---
        // Agar tidak terlihat kaku (10, 35, 65, 90), kita gunakan formula kombinasi:
        // Base Score (dari jumlah) + Confidence Score (dari AI)
        
        let level = "Normal";
        let percent = 0;
        let color = "success"; // Green

        if (count === 0) {
            percent = 0; // Benar-benar 0 jika tidak ada deteksi
        } else {
            // Formula: (Count * 12) + (Confidence * 25%)
            // Contoh: 1 deteksi (0.85) -> 12 + 21.25 = 33%
            // Contoh: 3 deteksi (0.85) -> 36 + 21.25 = 57%
            // Contoh: 5 deteksi (0.90) -> 60 + 22.5 = 82%
            let rawScore = (count * 12) + (avgConfPercent * 0.25);
            percent = Math.floor(rawScore);
            
            // Batas minimal 15% jika ada deteksi, agar terlihat di bar
            if (percent < 15) percent = 15;
            // Cap di 99%
            if (percent > 99) percent = 99;
        }

        // Tentukan Level Label (Tetap berbasis jumlah agar medis valid)
        if (count === 0) { level = "Normal"; color = "success"; }
        else if (count <= 2) { level = "Mild"; color = "warning"; }
        else if (count <= 5) { level = "Moderate"; color = "orange"; }
        else { level = "Severe"; color = "danger"; }
        
        // CSS class mapping
        let bgClass = "bg-success";
        if(color === "warning") bgClass = "bg-warning";
        if(color === "orange") bgClass = "bg-warning text-dark"; // Bootstrap doesn't have bg-orange default
        if(color === "danger") bgClass = "bg-danger";

        const html = `
        <div class="col-md-6">
            <div class="card border-0 shadow-sm rounded-4 p-3 h-100">
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <div class="d-flex align-items-center">
                        <i class="fas ${param.icon} text-teal me-2"></i>
                        <span class="fw-bold text-dark">${param.label}</span>
                    </div>
                    <span class="badge ${level === 'Normal' ? 'bg-light text-muted' : 'bg-teal-light text-teal'} rounded-pill" style="font-size: 0.7rem;">
                        ${level}
                    </span>
                </div>
                <div class="d-flex align-items-center">
                    <small class="text-muted me-2">Detection Level</small>
                    <small class="ms-auto fw-bold">${percent}%</small>
                </div>
                <div class="progress-custom mt-2 w-100">
                    <div class="progress-bar-fill ${bgClass}" style="width: ${percent}%"></div>
                </div>
            </div>
        </div>`;
        
        grid.innerHTML += html;
    });

    // C. Render Recommendations (skincare + lifestyle)
    updateRecommendations(data.recommendation);

    if (!liveActive) {
        const pr = document.getElementById('patient-results');
        if (pr) pr.classList.remove('d-none');

        const nameVal = data.patient_name || 'Unknown';
        const nameEl = document.getElementById('patient-name-result');
        if (nameEl) nameEl.textContent = nameVal || 'Unknown';

        const formCol = document.getElementById('form-col');
        if (formCol) formCol.classList.add('d-none');
        const resultsCol = document.getElementById('results-col');
        if (resultsCol) resultsCol.classList.add('mx-auto');
    }
}

// --- 6. HISTORY LOADER ---
async function loadHistory() {
    try {
        const res = await fetch('/history');
        const payload = await res.json();
        const list = document.getElementById('history-list');
        if (!list) return;
        list.innerHTML = '';
        (payload.items || []).forEach(item => {
            const date = new Date(item.timestamp * 1000);
            const dateStr = date.toLocaleString();
            const html = `
            <div class="col-md-4">
                <div class="card border-0 shadow-sm rounded-4 h-100">
                    <div class="p-3 d-flex align-items-center">
                        <div class="rec-icon bg-teal-light text-teal me-3"><i class="fas fa-history"></i></div>
                        <div>
                            <div class="fw-bold">${item.patient_name || 'Unknown'}</div>
                            <div class="small text-muted">${dateStr}</div>
                        </div>
                    </div>
                    <img src="${item.result_image}" class="w-100" style="max-height:220px;object-fit:contain" />
                    <div class="p-3">
                        <a class="btn btn-white w-100" href="/records/${item.id}"><i class="fas fa-chart-bar me-2"></i>Lihat Hasil</a>
                    </div>
                </div>
            </div>`;
            list.innerHTML += html;
        });
        if ((payload.items || []).length === 0) {
            list.innerHTML = '<div class="col-12 text-center text-muted">Belum ada riwayat analisis.</div>';
        }
    } catch (e) {
        const list = document.getElementById('history-list');
        if (list) list.innerHTML = '<div class="col-12 text-center text-danger">Gagal memuat riwayat.</div>';
    }
}

// --- 7. DRAG & DROP UPLOAD ---
function setupDropZone() {
    const dz = document.getElementById('dropZone');
    if (!dz) return;
    const highlight = (on) => {
        dz.classList.toggle('border-primary', on);
        dz.classList.toggle('bg-white', on);
    };
    ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => {
        e.preventDefault();
        e.stopPropagation();
        highlight(true);
    }));
    ['dragleave','dragend'].forEach(ev => dz.addEventListener(ev, e => {
        e.preventDefault();
        e.stopPropagation();
        highlight(false);
    }));
    dz.addEventListener('drop', e => {
        e.preventDefault();
        e.stopPropagation();
        highlight(false);
        const files = e.dataTransfer?.files;
        if (files && files[0]) {
            currentFile = files[0];
            processAnalysis();
        }
    });
    dz.addEventListener('click', () => {
        const fi = document.getElementById('fileInput');
        if (fi) fi.click();
    });
}
function startLiveStream() {
    const modalEl = document.getElementById('cameraModal');
    if (typeof bootstrap !== 'undefined') {
        cameraModal = new bootstrap.Modal(modalEl);
        cameraModal.show();
        startCamera();
        liveActive = true;
        livePhase = 'calibrating';
        calibDeadline = Date.now() + 3000;
        if (liveInterval) clearInterval(liveInterval);
        liveInterval = setInterval(async () => {
            if (!liveActive) return;
            if (liveBusy) return;
            const video = document.getElementById('videoElement');
            if (!video) return;
            const ratio = (video.videoWidth || 640) / (video.videoHeight || 480);
            const targetW = 640;
            const targetH = Math.max(360, Math.round(targetW / (ratio || 1.3333)));
            const tmp = document.createElement('canvas');
            tmp.width = targetW;
            tmp.height = targetH;
            tmp.getContext('2d').drawImage(video, 0, 0, targetW, targetH);
            tmp.toBlob(async blob => {
                if (!blob) return;
                liveSize = { w: targetW, h: targetH };
                await sendLiveFrame(blob);
            }, 'image/jpeg');
        }, 600);
        modalEl.addEventListener('hidden.bs.modal', function () {
            stopLiveStream();
        });
    }
}

function stopLiveStream() {
    liveActive = false;
    if (liveInterval) { clearInterval(liveInterval); liveInterval = null; }
    livePhase = 'idle';
    calibDeadline = 0;
    if (trackingAnimId) { cancelAnimationFrame(trackingAnimId); trackingAnimId = null; }
    stopCamera();
}

async function sendLiveFrame(blob) {
    if (liveBusy) return;
    liveBusy = true;
    try {
        const formData = new FormData();
        formData.append('file', blob, 'live.jpg');
        // Patient name comes from session; no need to send
        formData.append('live', 'true');
        const res = await fetch('/analyze', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.status === 'success') {
            setOverlayTarget(data);
            lastProblems = data.problems || {};
            if (livePhase === 'calibrating') {
                const now = Date.now();
                const hasBoxes = (data.boxes || []).length > 0;
                if (hasBoxes && now >= calibDeadline) {
                    beginTrackingFromDetection(data);
                }
            }
        }
    } catch (e) {
        console.error('live error', e);
    }
    liveBusy = false;
}

function setOverlayTarget(data) {
    const overlay = document.getElementById('overlayCanvas');
    const video = document.getElementById('videoElement');
    if (!overlay || !video) return;
    const w = video.videoWidth || overlay.clientWidth;
    const h = video.videoHeight || overlay.clientHeight;
    overlay.width = w;
    overlay.height = h;
    const sx = liveSize.w ? w / liveSize.w : 1;
    const sy = liveSize.h ? h / liveSize.h : 1;
    const incoming = (data.boxes || []).map(b => ({
        x1: b[0] * sx,
        y1: b[1] * sy,
        x2: b[2] * sx,
        y2: b[3] * sy,
        label: b[4],
        conf: b[5]
    }));
    overlayState.target = incoming;
    if (!overlayState.current.length) overlayState.current = incoming.map(o => ({...o}));
    if (!overlayAnimId) animateOverlay();
}

function beginTrackingFromDetection(data) {
    const video = document.getElementById('videoElement');
    const overlay = document.getElementById('overlayCanvas');
    if (!video || !overlay) return;
    const w = video.videoWidth || overlay.clientWidth;
    const h = video.videoHeight || overlay.clientHeight;
    const boxes = overlayState.current.length ? overlayState.current.map(b => ({...b})) : (data.boxes || []).map(b => ({ x1: b[0], y1: b[1], x2: b[2], y2: b[3], label: b[4], conf: b[5] }));
    if (!boxes.length) return;
    const bx1 = Math.max(0, Math.min(...boxes.map(b => b.x1)));
    const by1 = Math.max(0, Math.min(...boxes.map(b => b.y1)));
    const bx2 = Math.min(w, Math.max(...boxes.map(b => b.x2)));
    const by2 = Math.min(h, Math.max(...boxes.map(b => b.y2)));
    const bw = Math.max(1, Math.floor(bx2 - bx1));
    const bh = Math.max(1, Math.floor(by2 - by1));
    const padX = Math.floor(bw * 0.35);
    const padY = Math.floor(bh * 0.35);
    const rx1 = Math.max(0, bx1 - padX);
    const ry1 = Math.max(0, by1 - padY);
    const rx2 = Math.min(w, bx2 + padX);
    const ry2 = Math.min(h, by2 + padY);
    const roiW = Math.max(1, Math.floor(rx2 - rx1));
    const roiH = Math.max(1, Math.floor(ry2 - ry1));
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    tmp.getContext('2d').drawImage(video, 0, 0, w, h);
    const base = tmp.getContext('2d').getImageData(rx1, ry1, roiW, roiH);
    tracker = { roi: { x: rx1, y: ry1, w: roiW, h: roiH }, base, search: tracker.search, lastBoxes: boxes, w, h, scale: tracker.scale, frame: 0, vel: { x: 0, y: 0 }, kVel: tracker.kVel, minStep: tracker.minStep, off: { x: 0, y: 0 } };
    livePhase = 'tracking';
    if (liveInterval) { clearInterval(liveInterval); liveInterval = null; }
    startTrackingLoop();
    scheduleRedetect();
}

function startTrackingLoop() {
    const step = () => {
        const video = document.getElementById('videoElement');
        const overlay = document.getElementById('overlayCanvas');
        if (!video || !overlay || livePhase !== 'tracking') { trackingAnimId = null; return; }
        const w = tracker.w;
        const h = tracker.h;
        const s = tracker.scale;
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(1, Math.round(w * s));
        tmp.height = Math.max(1, Math.round(h * s));
        tmp.getContext('2d').drawImage(video, 0, 0, tmp.width, tmp.height);
        const ctx = tmp.getContext('2d');
        const r = { x: Math.round(tracker.roi.x * s), y: Math.round(tracker.roi.y * s), w: Math.max(1, Math.round(tracker.roi.w * s)), h: Math.max(1, Math.round(tracker.roi.h * s)) };
        const baseFull = tracker.base;
        const baseSmall = downscaleImageData(baseFull, s);
        let bestScore = Infinity;
        let best = { dx: 0, dy: 0 };
        const rad = Math.round(tracker.search * s);
        const maxX = Math.min(tmp.width - r.w, r.x + rad);
        const maxY = Math.min(tmp.height - r.h, r.y + rad);
        const minX = Math.max(0, r.x - rad);
        const minY = Math.max(0, r.y - rad);
        for (let yy = minY; yy <= maxY; yy += 4) {
            for (let xx = minX; xx <= maxX; xx += 4) {
                const cur = ctx.getImageData(xx, yy, r.w, r.h);
                const ssd = patchDiff(baseSmall, cur);
                if (ssd < bestScore) { bestScore = ssd; best = { dx: xx - r.x, dy: yy - r.y }; }
            }
        }
        const fxMinY = Math.max(minY, r.y + best.dy - 8);
        const fxMaxY = Math.min(maxY, r.y + best.dy + 8);
        const fxMinX = Math.max(minX, r.x + best.dx - 8);
        const fxMaxX = Math.min(maxX, r.x + best.dx + 8);
        for (let yy = fxMinY; yy <= fxMaxY; yy += 1) {
            for (let xx = fxMinX; xx <= fxMaxX; xx += 1) {
                const cur = ctx.getImageData(xx, yy, r.w, r.h);
                const ssd = patchDiff(baseSmall, cur);
                if (ssd < bestScore) { bestScore = ssd; best = { dx: xx - r.x, dy: yy - r.y }; }
            }
        }
        const dx = Math.round(best.dx / s);
        const dy = Math.round(best.dy / s);
        tracker.vel.x = tracker.vel.x * tracker.kVel + dx * (1 - tracker.kVel);
        tracker.vel.y = tracker.vel.y * tracker.kVel + dy * (1 - tracker.kVel);
        const sdx = Math.abs(tracker.vel.x) < tracker.minStep ? 0 : tracker.vel.x;
        const sdy = Math.abs(tracker.vel.y) < tracker.minStep ? 0 : tracker.vel.y;
        tracker.roi.x = Math.max(0, Math.min(w - tracker.roi.w, tracker.roi.x + sdx));
        tracker.roi.y = Math.max(0, Math.min(h - tracker.roi.h, tracker.roi.y + sdy));
        tracker.off.x += sdx;
        tracker.off.y += sdy;
        overlayState.target = tracker.lastBoxes.map(b => ({
            x1: b.x1 + tracker.off.x,
            y1: b.y1 + tracker.off.y,
            x2: b.x2 + tracker.off.x,
            y2: b.y2 + tracker.off.y,
            label: b.label,
            conf: b.conf
        }));
        tracker.frame++;
        if (tracker.frame % 10 === 0) {
            const curFullCanvas = document.createElement('canvas');
            curFullCanvas.width = w;
            curFullCanvas.height = h;
            curFullCanvas.getContext('2d').drawImage(video, 0, 0, w, h);
            tracker.base = curFullCanvas.getContext('2d').getImageData(tracker.roi.x, tracker.roi.y, tracker.roi.w, tracker.roi.h);
        }
        if (!overlayAnimId) animateOverlay();
        trackingAnimId = requestAnimationFrame(step);
    };
    trackingAnimId = requestAnimationFrame(step);
}

function downscaleImageData(imgData, scale) {
    const w = Math.max(1, Math.round(imgData.width * scale));
    const h = Math.max(1, Math.round(imgData.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const srcC = document.createElement('canvas');
    srcC.width = imgData.width;
    srcC.height = imgData.height;
    srcC.getContext('2d').putImageData(imgData, 0, 0);
    ctx.drawImage(srcC, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
}

function patchDiff(a, b) {
    const ad = a.data;
    const bd = b.data;
    let s = 0;
    for (let i = 0; i < ad.length; i += 4) {
        const agray = (ad[i]*0.299 + ad[i+1]*0.587 + ad[i+2]*0.114);
        const bgray = (bd[i]*0.299 + bd[i+1]*0.587 + bd[i+2]*0.114);
        const d = agray - bgray;
        s += Math.abs(d);
    }
    return s;
}

function scheduleRedetect() {
    if (redetectTimer) clearTimeout(redetectTimer);
    const run = () => {
        if (livePhase !== 'tracking') { redetectTimer = null; return; }
        const video = document.getElementById('videoElement');
        if (!video) { redetectTimer = null; return; }
        const targetW = 640;
        const targetH = Math.max(360, Math.round(targetW / (((video.videoWidth||640)/(video.videoHeight||480))||1.3333)));
        const tmp = document.createElement('canvas');
        tmp.width = targetW;
        tmp.height = targetH;
        tmp.getContext('2d').drawImage(video, 0, 0, targetW, targetH);
        tmp.toBlob(async blob => {
            if (!blob) { redetectTimer = setTimeout(run, 5000); return; }
            try {
                liveBusy = true;
                const formData = new FormData();
                formData.append('file', blob, 'live.jpg');
                formData.append('live', 'true');
                const res = await fetch('/analyze', { method: 'POST', body: formData });
                const data = await res.json();
                if (data.status === 'success' && (data.boxes||[]).length) {
                    const overlay = document.getElementById('overlayCanvas');
                    const w = video.videoWidth || overlay.clientWidth;
                    const h = video.videoHeight || overlay.clientHeight;
                    const boxes = (data.boxes||[]).map(b => ({ x1: b[0]*(w/targetW), y1: b[1]*(h/targetH), x2: b[2]*(w/targetW), y2: b[3]*(h/targetH), label: b[4], conf: b[5] }));
                    tracker.lastBoxes = boxes;
                    tracker.off.x = 0;
                    tracker.off.y = 0;
                }
            } catch(e) {
            } finally {
                liveBusy = false;
                redetectTimer = setTimeout(run, 5000);
            }
        }, 'image/jpeg');
    };
    redetectTimer = setTimeout(run, 5000);
}

function animateOverlay() {
    const overlay = document.getElementById('overlayCanvas');
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    const easing = 0.3;
    const target = overlayState.target;
    let current = overlayState.current;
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
    overlayState.current = current;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    current.forEach(b => {
        ctx.strokeStyle = '#00B5AD';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.9;
        ctx.strokeRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1);
        const text = `${b.label} ${(b.conf*100).toFixed(1)}%`;
        ctx.font = '14px sans-serif';
        const tw = ctx.measureText(text).width + 10;
        const th = 20;
        ctx.fillStyle = 'rgba(0,181,173,0.18)';
        ctx.fillRect(b.x1, Math.max(0, b.y1 - th), tw, th);
        ctx.fillStyle = '#003d3a';
        ctx.fillText(text, b.x1 + 5, Math.max(14, b.y1 - 6));
    });
    if (livePhase === 'calibrating') {
        const remain = Math.max(0, Math.ceil((calibDeadline - Date.now())/1000));
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        const w = overlay.width;
        const h = overlay.height;
        ctx.fillRect(0, h - 48, w, 48);
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px sans-serif';
        const msg = `Diam ${remain} detik lalu hasil dikunci`;
        const tw2 = ctx.measureText(msg).width;
        ctx.fillText(msg, (w - tw2)/2, h - 18);
    }
    overlayAnimId = requestAnimationFrame(animateOverlay);
}

function showQuestionnaire(data) {
    const modalEl = document.getElementById('questionModal');
    if (!modalEl) return;
    const m = new bootstrap.Modal(modalEl);
    modalEl.querySelectorAll('button[data-q]').forEach(btn => {
        btn.addEventListener('click', () => {
            const q = btn.getAttribute('data-q');
            const v = btn.getAttribute('data-val');
            btn.closest('.mb-3,.mb-1').querySelectorAll('button[data-q]').forEach(b => b.classList.remove('btn-teal','text-white'));
            btn.classList.add('btn-teal','text-white');
            modalEl.dataset[q] = v;
        });
    });
    const probs = lastProblems || {};
    const hasAcne = !!(probs['Acne'] || probs['Whiteheads'] || probs['Blackheads']);
    const hasOily = !!(probs['Oily-Skin']);
    const hasDry = !!(probs['Dry-Skin']);
    const qVisc = modalEl.querySelector('#q-viscosity');
    const qAcne = modalEl.querySelector('#q-acne');
    const qType = modalEl.querySelector('#q-type');
    if (qVisc) qVisc.style.display = (hasOily || hasAcne || !hasDry) ? 'block' : 'none';
    if (qAcne) qAcne.style.display = hasAcne ? 'block' : 'none';
    if (qType) qType.style.display = (!hasOily && !hasDry) ? 'block' : 'none';
    const qSun = modalEl.querySelector('#q-sun');
    const qSunscreen = modalEl.querySelector('#q-sunscreen');
    const qDiet = modalEl.querySelector('#q-diet');
    const qMakeup = modalEl.querySelector('#q-makeup');
    const qSleep = modalEl.querySelector('#q-sleep');
    const qWater = modalEl.querySelector('#q-water');
    const qExercise = modalEl.querySelector('#q-exercise');
    const qSmoking = modalEl.querySelector('#q-smoking');
    const qAlcohol = modalEl.querySelector('#q-alcohol');
    const qExfol = modalEl.querySelector('#q-exfoliation');
    const qShave = modalEl.querySelector('#q-shaving');
    if (qSun) qSun.style.display = 'block';
    if (qSunscreen) qSunscreen.style.display = 'block';
    if (qDiet) qDiet.style.display = hasAcne ? 'block' : 'none';
    if (qMakeup) qMakeup.style.display = hasAcne ? 'block' : 'none';
    if (qSleep) qSleep.style.display = 'block';
    if (qWater) qWater.style.display = 'block';
    if (qExercise) qExercise.style.display = 'block';
    if (qSmoking) qSmoking.style.display = 'block';
    if (qAlcohol) qAlcohol.style.display = 'block';
    if (qExfol) qExfol.style.display = (hasAcne || !!(probs['Blackheads'] || probs['Whiteheads'])) ? 'block' : 'none';
    if (qShave) qShave.style.display = 'block';
    m.show();
}

async function submitQuestionnaire() {
    const modalEl = document.getElementById('questionModal');
    if (!modalEl) return;
    const answers = {
        viscosity_detail: modalEl.dataset['viscosity_detail'] || 'fluid',
        acne_trigger: modalEl.dataset['acne_trigger'] || 'bacteria',
        skin_type: modalEl.dataset['skin_type'] || 'normal',
        sun_exposure: modalEl.dataset['sun_exposure'] || 'medium',
        sunscreen_reapply: modalEl.dataset['sunscreen_reapply'] || 'sometimes',
        diet_sugar_dairy: modalEl.dataset['diet_sugar_dairy'] || 'medium',
        makeup_frequency: modalEl.dataset['makeup_frequency'] || 'none',
        sleep_quality: modalEl.dataset['sleep_quality'] || 'medium',
        water_intake: modalEl.dataset['water_intake'] || 'medium',
        exercise_level: modalEl.dataset['exercise_level'] || 'medium',
        smoking: modalEl.dataset['smoking'] || 'none',
        alcohol: modalEl.dataset['alcohol'] || 'none',
        exfoliation_freq: modalEl.dataset['exfoliation_freq'] || 'weekly',
        shaving_irritation: modalEl.dataset['shaving_irritation'] || 'none'
    };
    try {
        const res = await fetch('/refine', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ problems: lastProblems || {}, answers, id: window.currentRecordId })
        });
        const payload = await res.json();
        if (payload.status === 'success') {
            updateRecommendations(payload.recommendation);
        }
    } catch(e) {}
    const m = bootstrap.Modal.getInstance(modalEl);
    if (m) m.hide();
    questionAsked = true;
}

function updateRecommendations(rec) {
    const recGrid = document.getElementById('recommendation-grid');
    const lifeGrid = document.getElementById('lifestyle-grid');
    if (recGrid) recGrid.innerHTML = '';
    if (lifeGrid) lifeGrid.innerHTML = '';
    const renderCard = (item, container, isLifestyle) => {
        let icon = "fa-check";
        let colorClass = "bg-light text-dark";
        const type = (item.step || '').toLowerCase();
        if(type.includes("sunscreen")) { icon = "fa-sun"; colorClass = "bg-warning-subtle text-warning"; }
        else if(type.includes("moisturizer")) { icon = "fa-water"; colorClass = "bg-info-subtle text-info"; }
        else if(type.includes("cleanser")) { icon = "fa-soap"; colorClass = "bg-success-subtle text-success"; }
        else if(type.includes("serum") || type.includes("treatment")) { icon = "fa-flask"; colorClass = "bg-danger-subtle text-danger"; }
        else if(type.includes("night")) { icon = "fa-moon"; colorClass = "bg-dark-subtle text-dark"; }
        else if(isLifestyle && type.includes("diet")) { icon = "fa-utensils"; }
        else if(isLifestyle && type.includes("hydration")) { icon = "fa-droplet"; }
        else if(isLifestyle && type.includes("lifestyle")) { icon = "fa-heart-pulse"; }
        else if(isLifestyle && type.includes("reminder")) { icon = "fa-bell"; }
        else if(isLifestyle && type.includes("monitor")) { icon = "fa-stethoscope"; }
        else if(isLifestyle && type.includes("makeup")) { icon = "fa-masks-theater"; }
        else if(isLifestyle && type.includes("post-shave")) { icon = "fa-razor"; }
        const html = `
        <div class="col-md-6">
            <div class="rec-card h-100">
                <div class="rec-icon ${colorClass}">
                    <i class="fas ${icon}"></i>
                </div>
                <div>
                    <h6 class="fw-bold text-teal mb-1">${item.step}</h6>
                    <p class="small text-dark fw-bold mb-1">${item.product}</p>
                    <p class="small text-muted mb-0">${item.note}</p>
                </div>
            </div>
        </div>`;
        container.innerHTML += html;
    };
    (rec?.skincare || []).forEach(item => renderCard(item, recGrid, false));
    (rec?.lifestyle || []).forEach(item => renderCard(item, lifeGrid, true));
}

// Expose functions globally for inline handlers
window.openCameraModal = openCameraModal;
window.startLiveStream = startLiveStream;
window.takeSnapshot = takeSnapshot;
window.processAnalysis = processAnalysis;
window.handleFileSelect = handleFileSelect;
