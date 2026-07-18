import os
import cv2
import numpy as np
from flask import Flask, render_template, request, jsonify, redirect, url_for, session
from werkzeug.utils import secure_filename
from ultralytics import YOLO
from utils.expert_system import get_skincare_recommendation
from datetime import datetime
import json

app = Flask(__name__)
app.secret_key = os.environ.get('APP_SECRET_KEY', 'dev_secret_key')

# --- KONFIGURASI ---
UPLOAD_FOLDER = 'static/uploads'
RESULT_FOLDER = 'static/results'
HISTORY_FILE = os.path.join(RESULT_FOLDER, 'history.json')
USERS_FILE = os.path.join('static', 'users.json')
FACES_FILE = os.path.join('static', 'faces.json')
TEAM_IMG_PATH = os.path.join('static', 'img', 'team.jpg')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['RESULT_FOLDER'] = RESULT_FOLDER

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(RESULT_FOLDER, exist_ok=True)
os.makedirs(os.path.join('static', 'img'), exist_ok=True)
if not os.path.exists(HISTORY_FILE):
    with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
        f.write('[]')

# --- LOAD MODEL ---
# Pastikan file best.pt hasil training sudah dicopy ke folder 'models'
model_path = os.path.join(os.getcwd(), 'models', 'best.pt')

try:
    model = YOLO(model_path)
    print("✅ SUKSES: Model AI berhasil dimuat!")
except Exception as e:
    print(f"❌ ERROR: Gagal memuat model. {e}")
    model = YOLO('yolov8n.pt') 

@app.route('/')
def index():
    hero_image_url = '/static/img/team.jpg' if os.path.exists(TEAM_IMG_PATH) else 'https://cdn-icons-png.flaticon.com/512/2002/2002633.png'
    return render_template('index.html', hero_image_url=hero_image_url)

@app.route('/patient')
def patient_page():
    if not session.get('user_id'):
        return redirect(url_for('login'))
    return render_template('patient.html')

# --- AUTH HELPERS ---
def read_users():
    try:
        with open(USERS_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return []

def write_users(users):
    try:
        with open(USERS_FILE, 'w', encoding='utf-8') as f:
            json.dump(users, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = (request.form.get('username') or '').strip().lower()
        password = (request.form.get('password') or '')
        users = read_users()
        user = next((u for u in users if u.get('username') == username and u.get('password') == password), None)
        if user:
            session['user_id'] = username
            session['user_name'] = user.get('name') or username
            return redirect(url_for('patient_page'))
        return render_template('login.html', error='Username atau password salah')
    return render_template('login.html')

@app.route('/register', methods=['POST'])
def register():
    username = (request.form.get('username') or '').strip().lower()
    password = (request.form.get('password') or '')
    if not username or not password:
        return render_template('login.html', error='Isi username dan password')
    users = read_users()
    if any(u.get('username') == username for u in users):
        return render_template('login.html', error='Username sudah terpakai')
    users.append({'username': username, 'name': username, 'password': password})
    write_users(users)
    session['user_id'] = username
    session['user_name'] = username
    return redirect(url_for('patient_page') + '?enroll=1')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

# --- FACE LOGIN HELPERS ---
def _read_faces():
    try:
        with open(FACES_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {}

def _write_faces(data):
    try:
        with open(FACES_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

def _detect_face_embed(img_bgr: np.ndarray):
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape[:2]
    faces_all = []
    # 1) Frontal face
    try:
        frontal = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        faces = frontal.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(64,64))
        faces_all.extend([(x,y,fw,fh) for (x,y,fw,fh) in faces])
    except Exception:
        pass
    # 2) Profile face (left-facing)
    try:
        profile = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_profileface.xml')
        faces_p = profile.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=3, minSize=(64,64))
        faces_all.extend([(x,y,pw,ph) for (x,y,pw,ph) in faces_p])
        # 3) Profile face on flipped image (right-facing)
        gray_flip = cv2.flip(gray, 1)
        faces_pf = profile.detectMultiScale(gray_flip, scaleFactor=1.1, minNeighbors=3, minSize=(64,64))
        for (fx,fy,fw,fh) in faces_pf:
            x = w - (fx + fw)
            faces_all.append((x,fy,fw,fh))
    except Exception:
        pass
    if not faces_all:
        return None
    x,y,ww,hh = sorted(faces_all, key=lambda r: r[2]*r[3], reverse=True)[0]
    x = max(0, x); y = max(0, y)
    ww = min(ww, w - x); hh = min(hh, h - y)
    roi = gray[y:y+hh, x:x+ww]
    if roi.size == 0:
        return None
    roi = cv2.resize(roi, (112,112))
    roi = cv2.equalizeHist(roi)
    hist_int = cv2.calcHist([roi],[0],None,[64],[0,256]).flatten()
    hist_int = hist_int / (np.linalg.norm(hist_int) + 1e-6)
    sobelx = cv2.Sobel(roi, cv2.CV_32F, 1, 0, ksize=3)
    sobely = cv2.Sobel(roi, cv2.CV_32F, 0, 1, ksize=3)
    mag = cv2.magnitude(sobelx, sobely)
    hist_edge = cv2.calcHist([mag.astype(np.uint8)],[0],None,[64],[0,256]).flatten()
    hist_edge = hist_edge / (np.linalg.norm(hist_edge) + 1e-6)
    emb = np.concatenate([hist_int, hist_edge]).astype(float).tolist()
    return emb

def _cosine(a, b):
    a = np.array(a, dtype=float); b = np.array(b, dtype=float)
    num = float(np.dot(a, b))
    den = float(np.linalg.norm(a)*np.linalg.norm(b)) + 1e-6
    return num/den

@app.route('/enroll_face', methods=['POST'])
def enroll_face():
    if not session.get('user_id'):
        return jsonify({'status':'error','error':'Unauthorized'}), 401
    files = request.files.getlist('file')
    if not files or len(files) < 3:
        return jsonify({'status':'error','error':'Need 3 face captures (front/left/right)'}), 400
    embs = []
    for f in files[:3]:
        data = np.frombuffer(f.read(), dtype=np.uint8)
        img = cv2.imdecode(data, cv2.IMREAD_COLOR)
        e = _detect_face_embed(img)
        if e is None:
            return jsonify({'status':'error','error':'Face not found in one of captures'})
        embs.append(np.array(e, dtype=float))
    # Average and normalize
    avg = np.mean(embs, axis=0)
    avg = avg / (np.linalg.norm(avg) + 1e-6)
    emb = avg.tolist()
    faces = _read_faces()
    uid = session.get('user_id')
    faces[uid] = {
        'embedding': emb,
        'model': 'opencv-hist128',
        'created_at': int(__import__('time').time())
    }
    _write_faces(faces)
    return jsonify({'status':'success'})

@app.route('/login_face', methods=['POST'])
def login_face():
    json_mode = (request.args.get('json') == '1')
    file = request.files.get('file')
    if not file:
        if json_mode:
            return jsonify({'status':'error','error':'No file'})
        return render_template('login.html', error='Kamera tidak mengirim foto')
    data = np.frombuffer(file.read(), dtype=np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR)
    emb = _detect_face_embed(img)
    if emb is None:
        if json_mode:
            return jsonify({'status':'error','error':'Face not found'})
        return render_template('login.html', error='Wajah tidak terdeteksi')
    faces = _read_faces()
    best_uid = None; best_sim = 0.0
    for uid, info in faces.items():
        sim = _cosine(emb, info.get('embedding'))
        if sim > best_sim:
            best_sim = sim; best_uid = uid
    if best_uid and best_sim >= 0.85:
        users = read_users()
        user = next((u for u in users if u.get('username') == best_uid), None)
        session['user_id'] = best_uid
        session['user_name'] = (user.get('name') if user else best_uid)
        if json_mode:
            return jsonify({'status':'success','redirect': url_for('patient_page')})
        return redirect(url_for('patient_page'))
    if json_mode:
        return jsonify({'status':'error','error':'Mismatch','similarity': best_sim})
    return render_template('login.html', error=f'Verifikasi wajah gagal (sim={best_sim:.2f})')

@app.route('/history', methods=['GET'])
def get_history():
    if not session.get('user_id'):
        return jsonify({'status': 'error', 'error': 'Unauthorized'}), 401
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            items = json.load(f)
    except Exception:
        items = []
    uid = session.get('user_id')
    items = [it for it in items if it.get('user_id') == uid]
    return jsonify({'status': 'success', 'items': items})

@app.route('/records')
def records_page():
    if not session.get('user_id'):
        return redirect(url_for('login'))
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            items = json.load(f)
    except Exception:
        items = []
    uid = session.get('user_id')
    items = [it for it in items if it.get('user_id') == uid]

    def summarize(item):
        probs = item.get('problems', {})
        if not probs:
            return {'diagnosis': 'Tidak ada', 'status': 'Aman/Sehat'}
        top_key = max(probs, key=lambda k: probs[k])
        top_val = probs[top_key]
        status = 'Aman/Sehat'
        if top_val >= 3 and top_val <= 5:
            status = 'Perawatan'
        elif top_val > 5:
            status = 'Perlu Tindakan'
        return {'diagnosis': top_key, 'status': status}

    rows = []
    for it in items:
        s = summarize(it)
        ts = it.get('timestamp') or 0
        dt = datetime.fromtimestamp(ts).strftime('%Y-%m-%d %H:%M') if ts else '-'
        rows.append({
            'id': it.get('id'),
            'patient_name': it.get('patient_name') or 'Unknown',
            'date': dt,
            'diagnosis': s['diagnosis'],
            'status': s['status'],
            'result_image': it.get('result_image'),
        })

    return render_template('records.html', rows=rows)

@app.route('/records/<int:item_id>')
def record_detail(item_id: int):
    if not session.get('user_id'):
        return redirect(url_for('login'))
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            items = json.load(f)
    except Exception:
        items = []
    uid = session.get('user_id')
    item = next((x for x in items if x.get('id') == item_id and x.get('user_id') == uid), None)
    if not item:
        return redirect(url_for('records_page'))
    # format date
    ts = item.get('timestamp') or 0
    dt = datetime.fromtimestamp(ts).strftime('%Y-%m-%d %H:%M') if ts else '-'
    return render_template('record_detail.html', item=item, date_str=dt)

@app.route('/analyze', methods=['POST'])
def analyze():
    if not session.get('user_id'):
        return jsonify({'error': 'Unauthorized'}), 401
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'})
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'})

    if file:
        try:
            # 1. Simpan File
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)

            # 2. Prediksi AI
            # Conf 0.25 (Standar). Kalau mau lebih ketat ganti 0.40
            results = model.predict(filepath, conf=0.15) 
            result = results[0]

            detected_problems = {}
            class_names = result.names 
            for box in result.boxes:
                cls_id = int(box.cls[0])
                label = class_names[cls_id]
                detected_problems[label] = detected_problems.get(label, 0) + 1

            # 4. Simpan Gambar Hasil
            res_plotted = result.plot()
            result_filename = "detected_" + filename
            result_path = os.path.join(app.config['RESULT_FOLDER'], result_filename)
            cv2.imwrite(result_path, res_plotted)

            # 5. Ambil Rekomendasi (Ini otomatis ambil format baru dari expert_system)
            try:
                answers_raw = request.form.get('answers')
                answers = json.loads(answers_raw) if answers_raw else None
            except Exception:
                answers = None
            recommendation = get_skincare_recommendation(detected_problems, answers)

            # 6. Simpan ke history (kecuali mode live stream)
            import json, time
            patient_name = session.get('user_name') or session.get('user_id') or 'Unknown'
            is_live = str(request.form.get('live') or '').lower() == 'true'
            # ringkasan sederhana
            top_label = None
            top_count = 0
            if detected_problems:
                top_label = max(detected_problems, key=lambda k: detected_problems[k])
                top_count = detected_problems[top_label]
            status = 'Aman/Sehat'
            if top_count >= 3 and top_count <= 5:
                status = 'Perawatan'
            elif top_count > 5:
                status = 'Perlu Tindakan'
            entry = {
                'id': int(time.time()*1000),
                'patient_name': patient_name,
                'timestamp': int(time.time()),
                'original_image': f"/{UPLOAD_FOLDER}/{filename}",
                'result_image': f"/{RESULT_FOLDER}/{result_filename}",
                'problems': detected_problems,
                'recommendation': recommendation,
                'user_id': session.get('user_id'),
                'summary': {
                    'top': top_label,
                    'status': status
                }
            }
            if not is_live:
                try:
                    with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
                        items = json.load(f)
                    items.insert(0, entry)
                    with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
                        json.dump(items, f, ensure_ascii=False, indent=2)
                except Exception as e:
                    print(f"WARN: gagal simpan history: {e}")

            boxes = []
            for box in result.boxes:
                xy = box.xyxy[0].tolist()
                conf = float(box.conf[0])
                cls_id = int(box.cls[0])
                label = class_names[cls_id]
                boxes.append([float(xy[0]), float(xy[1]), float(xy[2]), float(xy[3]), label, conf])

            return jsonify({
                'status': 'success',
                'original_image': f"/{UPLOAD_FOLDER}/{filename}",
                'result_image': f"/{RESULT_FOLDER}/{result_filename}",
                'problems': detected_problems,
                'recommendation': recommendation,
                'patient_name': patient_name,
                'boxes': boxes,
                'entry_id': entry['id'] if not is_live else None
            })
            
        except Exception as e:
            print(f"Error processing: {e}")
            return jsonify({'error': str(e)}), 500

@app.route('/refine', methods=['POST'])
def refine():
    try:
        payload = request.get_json(force=True) or {}
        problems = payload.get('problems') or {}
        answers = payload.get('answers') or {}
        rec = get_skincare_recommendation(problems, answers)
        # Update latest history entry with refined recommendation
        try:
            with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
                items = json.load(f)
        except Exception:
            items = []
        target_id = payload.get('id')
        if items:
            try:
                if target_id:
                    for it in items:
                        if it.get('id') == int(target_id):
                            it['recommendation'] = rec
                            it['answers'] = answers
                            break
                else:
                    items[0]['recommendation'] = rec
                    items[0]['answers'] = answers
                with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
                    json.dump(items, f, ensure_ascii=False, indent=2)
            except Exception:
                pass
        return jsonify({'status': 'success', 'recommendation': rec})
    except Exception as e:
        return jsonify({'status': 'error', 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
