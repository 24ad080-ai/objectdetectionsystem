# VisionAI — YOLOv8 Object Detection Web App

A full-stack object detection application built with Flask + YOLOv8.  
Supports image upload, live webcam detection, and video file processing.

---

## Project Structure

```
project/
├── app.py                  ← Flask backend (all routes + detection logic)
├── requirements.txt        ← Python dependencies
├── README.md               ← This file
├── detection_history.json  ← Auto-created; stores last 50 sessions
├── static/
│   ├── css/style.css       ← Dark industrial UI styles
│   ├── js/script.js        ← Frontend logic (tabs, webcam, upload)
│   ├── uploads/            ← Incoming uploads (auto-created)
│   └── outputs/            ← Processed results (auto-created)
└── templates/
    └── index.html          ← Single-page app HTML
```

---

## Prerequisites

- **Python 3.9 or higher**
- **pip** (comes with Python)
- A webcam (optional, for live detection)

---

## Setup Instructions

### 1. Create and activate a virtual environment (recommended)

**Windows:**
```
python -m venv venv
venv\Scripts\activate
```

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

> **Note on PyTorch:** The above installs the CPU version of PyTorch.
> For GPU (NVIDIA CUDA) support, visit https://pytorch.org and install
> the appropriate torch+torchvision for your CUDA version first.

### 3. Run the application

```bash
python app.py
```

You should see:
```
==================================================
  YOLOv8 Object Detection App
  Open http://127.0.0.1:5000 in your browser
==================================================
```

### 4. Open in browser

Navigate to: **http://127.0.0.1:5000**

---

## Features

| Feature | Description |
|---|---|
| **Image Detection** | Upload PNG/JPG/WEBP; get annotated image + downloadable result |
| **Webcam Detection** | Real-time bounding boxes via browser webcam API |
| **Video Detection** | Upload MP4/AVI/MOV; receive fully annotated output video |
| **Model Selector** | Switch between YOLOv8n (nano), YOLOv8s (small), YOLOv8m (medium) |
| **Confidence Slider** | Adjust detection threshold from 1%–99% |
| **Detection History** | Persistent JSON log of last 50 sessions |
| **Download Results** | One-click download of annotated images and videos |

---

## Dataset

This app uses pre-trained YOLOv8 models from Ultralytics. The default weights (`yolov8n`, `yolov8s`, `yolov8m`) are trained on the Microsoft COCO dataset, which includes 80 common object classes such as person, car, dog, bicycle, and more.

> Note: The project does not include the COCO dataset files locally. It uses pre-trained weights and performs inference on uploaded images, videos, or webcam frames.

## Models

YOLOv8 weights are downloaded automatically on first use from Ultralytics:

| Model | Size | Speed | Accuracy |
|---|---|---|---|
| yolov8n | ~6 MB | Fastest | Good |
| yolov8s | ~22 MB | Fast | Better |
| yolov8m | ~52 MB | Medium | Best |

---

## Troubleshooting

**`ModuleNotFoundError: No module named 'ultralytics'`**  
→ Run `pip install -r requirements.txt` inside your activated virtual environment.

**Webcam not working**  
→ Browser requires HTTPS or localhost for camera access. Make sure you're on `http://127.0.0.1:5000` (not a remote IP).

**Video download doesn't play**  
→ The output is MP4 encoded with `mp4v`. If your player can't open it, use VLC or re-encode with ffmpeg.

**Slow detection on video**  
→ Use `yolov8n` (nano) for fastest processing. GPU support significantly improves speed.

---

## Running in VS Code

1. Open the `project/` folder in VS Code: `File → Open Folder`
2. Open a terminal: `` Ctrl+` ``
3. Follow the setup steps above
4. The Flask debug server auto-reloads on code changes

---

## License

MIT — free to use and modify.
