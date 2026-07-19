# Nakama Skin AI

A professional, AI-powered dermatology and skincare recommendation platform. 

Nakama Skin AI provides real-time facial skin condition analysis (detecting acne, enlarged pores, etc.) using a **YOLO computer vision model**. It is built on a modern **Full-Stack architecture** combining a highly clinical **Next.js** frontend with a robust **Python Flask** backend.

## Architecture
- **Frontend**: Next.js (React), Tailwind CSS, Vanilla JS Canvas for Live Object Tracking.
- **Backend**: Python Flask, Ultralytics YOLOv8.

## Prerequisites
- **Node.js** (v18 or newer)
- **Python** (3.8 or newer)

## Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/arda2v/nakama_skincare.git
cd nakama_skincare
```

### 2. Backend Setup (Flask & AI)
1. Navigate to the root directory and create a virtual environment (optional but recommended):
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the Flask REST API server:
   ```bash
   python app.py
   ```
   *The backend will run on `http://127.0.0.1:5000`.*

### 3. Frontend Setup (Next.js)
1. Open a new terminal window/tab.
2. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
3. Install Node dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open your web browser and navigate to:
   **[http://localhost:3000](http://localhost:3000)**

## Features
- **Live Assessment**: Real-time webcam tracking that draws bounding boxes around detected skin anomalies.
- **Image Upload**: Drag-and-drop interface for high-resolution static photo analysis.
- **Medical-Grade Dashboard**: A sleek, clinical UI presenting severity levels via progress bars and customized skincare prescriptions.
- **Lifestyle Questionnaire**: Dynamic refinement of recommendations based on user habits (diet, sleep, etc.).

## Notes
- The AI models (e.g., YOLO weights) will be downloaded or loaded automatically from the `models/` directory upon first run.
- Uploaded images and prediction results are saved locally in the `static/uploads/` and `static/results/` directories (ignored in version control).
