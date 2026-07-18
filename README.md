# Nakama Skin AI

A web-based dermatology and skincare recommendation platform.

## Prerequisites

Make sure you have Python 3.8 or newer installed on your system.

## Setup Instructions

1. Clone the repository to your local machine:
   ```bash
   git clone <your-repository-url>
   cd nakama_skincare
   ```

2. (Optional but recommended) Create and activate a virtual environment:
   For Windows:
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```
   For macOS/Linux:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the Application

1. Start the Flask server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```

## Notes

- The AI models (e.g., `yolov8n.pt`) will be downloaded automatically by the Ultralytics library upon first run if they are not already present.
- Uploaded images and prediction results are saved locally in the `static/uploads/` and `static/results/` directories.
