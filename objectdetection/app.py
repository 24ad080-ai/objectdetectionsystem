"""
YOLOv8 Object Detection Web Application
Flask Backend - app.py
"""

import os
import io
import cv2
import time
import json
import base64
import datetime
import numpy as np
from flask import Flask, render_template, request, jsonify, Response, send_from_directory
from werkzeug.utils import secure_filename
from ultralytics import YOLO

# ─── App Configuration ────────────────────────────────────────────────────────
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50 MB max upload
app.config['UPLOAD_FOLDER'] = os.path.join('static', 'uploads')
app.config['OUTPUT_FOLDER'] = os.path.join('static', 'outputs')

# Ensure directories exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

# Allowed file types
ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}
ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm'}

# ─── Model Management ─────────────────────────────────────────────────────────
# Cache loaded models to avoid reloading on every request
model_cache = {}

def get_model(model_name='yolov8n'):
    """Load and cache a YOLO model by name."""
    if model_name not in model_cache:
        print(f"[INFO] Loading model: {model_name}.pt ...")
        model_cache[model_name] = YOLO(f'{model_name}.pt')
        print(f"[INFO] Model {model_name} loaded successfully.")
    return model_cache[model_name]

# Pre-load default model at startup
try:
    get_model('yolov8n')
    print("[INFO] Default model (yolov8n) ready.")
except Exception as e:
    print(f"[WARNING] Could not pre-load model: {e}")

# ─── Detection History ────────────────────────────────────────────────────────
HISTORY_FILE = 'detection_history.json'

def load_history():
    """Load detection history from JSON file."""
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'r') as f:
            return json.load(f)
    return []

def save_history(entry):
    """Append a detection record to history."""
    history = load_history()
    history.insert(0, entry)  # newest first
    history = history[:50]    # keep last 50 entries
    with open(HISTORY_FILE, 'w') as f:
        json.dump(history, f, indent=2)

# ─── Utility Functions ────────────────────────────────────────────────────────
def allowed_file(filename, allowed_set):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_set

def draw_detections(frame, results, conf_threshold=0.25):
    """
    Draw bounding boxes, labels, and confidence scores on a frame.
    Returns annotated frame and list of detected objects.
    """
    detections = []
    # Define a color palette (BGR)
    colors = [
        (0, 255, 128), (0, 200, 255), (255, 100, 0), (200, 0, 255),
        (255, 200, 0), (0, 100, 255), (150, 255, 0), (255, 0, 150)
    ]

    for result in results:
        boxes = result.boxes
        if boxes is None:
            continue
        for box in boxes:
            conf = float(box.conf[0])
            if conf < conf_threshold:
                continue

            cls_id = int(box.cls[0])
            label = result.names[cls_id]
            x1, y1, x2, y2 = map(int, box.xyxy[0])

            # Pick color deterministically by class
            color = colors[cls_id % len(colors)]

            # Draw filled rectangle for label background
            label_text = f"{label} {conf:.0%}"
            font = cv2.FONT_HERSHEY_DUPLEX
            font_scale = 0.55
            thickness = 1
            (tw, th), baseline = cv2.getTextSize(label_text, font, font_scale, thickness)
            cv2.rectangle(frame, (x1, y1 - th - baseline - 6), (x1 + tw + 6, y1), color, -1)

            # Draw bounding box
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)

            # Draw label text
            cv2.putText(frame, label_text, (x1 + 3, y1 - baseline - 2),
                        font, font_scale, (0, 0, 0), thickness, cv2.LINE_AA)

            detections.append({'label': label, 'confidence': round(conf, 3),
                                'bbox': [x1, y1, x2, y2]})
    return frame, detections

# ─── Global Webcam State ──────────────────────────────────────────────────────
webcam_active = False
webcam_model_name = 'yolov8n'
webcam_conf_threshold = 0.25

# ─── Routes ───────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    """Serve the main HTML page."""
    return render_template('index.html')

@app.route('/history')
def get_history():
    """Return detection history as JSON."""
    return jsonify(load_history())

@app.route('/clear_history', methods=['POST'])
def clear_history():
    """Clear all detection history."""
    if os.path.exists(HISTORY_FILE):
        os.remove(HISTORY_FILE)
    return jsonify({'status': 'ok'})

@app.route('/upload', methods=['POST'])
def upload_image():
    """
    Handle image upload:
    - Validate file
    - Run YOLO detection
    - Return annotated image as base64 + detection data
    """
    if 'file' not in request.files:
        return jsonify({'error': 'No file part in request'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename, ALLOWED_IMAGE_EXTENSIONS):
        return jsonify({'error': f'Invalid file type. Allowed: {", ".join(ALLOWED_IMAGE_EXTENSIONS)}'}), 400

    # Read parameters
    model_name = request.form.get('model', 'yolov8n')
    try:
        conf_threshold = float(request.form.get('confidence', 0.25))
        conf_threshold = max(0.01, min(0.99, conf_threshold))
    except ValueError:
        conf_threshold = 0.25

    try:
        # Read image from upload
        file_bytes = np.frombuffer(file.read(), np.uint8)
        frame = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        if frame is None:
            return jsonify({'error': 'Could not decode image. Ensure it is a valid image file.'}), 400

        # Run detection
        model = get_model(model_name)
        results = model(frame, verbose=False)

        # Annotate frame
        annotated, detections = draw_detections(frame.copy(), results, conf_threshold)

        # Save output image
        timestamp = int(time.time())
        out_filename = f'detected_{timestamp}.jpg'
        out_path = os.path.join(app.config['OUTPUT_FOLDER'], out_filename)
        cv2.imwrite(out_path, annotated)

        # Encode annotated image to base64 for inline display
        _, buffer = cv2.imencode('.jpg', annotated, [cv2.IMWRITE_JPEG_QUALITY, 90])
        img_b64 = base64.b64encode(buffer).decode('utf-8')

        # Save to history
        save_history({
            'type': 'image',
            'timestamp': datetime.datetime.now().isoformat(),
            'model': model_name,
            'confidence_threshold': conf_threshold,
            'object_count': len(detections),
            'objects': [d['label'] for d in detections],
            'output_file': out_filename
        })

        return jsonify({
            'status': 'success',
            'image': f'data:image/jpeg;base64,{img_b64}',
            'detections': detections,
            'object_count': len(detections),
            'output_file': out_filename
        })

    except Exception as e:
        return jsonify({'error': f'Detection failed: {str(e)}'}), 500


@app.route('/upload_video', methods=['POST'])
def upload_video():
    """
    Handle video upload:
    - Process frame-by-frame
    - Save annotated video
    - Return download link + summary
    """
    if 'file' not in request.files:
        return jsonify({'error': 'No file part in request'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename, ALLOWED_VIDEO_EXTENSIONS):
        return jsonify({'error': f'Invalid file type. Allowed: {", ".join(ALLOWED_VIDEO_EXTENSIONS)}'}), 400

    model_name = request.form.get('model', 'yolov8n')
    try:
        conf_threshold = float(request.form.get('confidence', 0.25))
        conf_threshold = max(0.01, min(0.99, conf_threshold))
    except ValueError:
        conf_threshold = 0.25

    try:
        # Save uploaded video temporarily
        filename = secure_filename(file.filename)
        timestamp = int(time.time())
        in_path = os.path.join(app.config['UPLOAD_FOLDER'], f'video_{timestamp}_{filename}')
        file.save(in_path)

        # Open video
        cap = cv2.VideoCapture(in_path)
        if not cap.isOpened():
            return jsonify({'error': 'Could not open video file'}), 400

        fps = cap.get(cv2.CAP_PROP_FPS) or 25
        width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

        out_filename = f'detected_video_{timestamp}.mp4'
        out_path = os.path.join(app.config['OUTPUT_FOLDER'], out_filename)
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        writer = cv2.VideoWriter(out_path, fourcc, fps, (width, height))

        model = get_model(model_name)
        all_detections = []
        frame_count = 0

        while True:
            ret, frame = cap.read()
            if not ret:
                break
            results = model(frame, verbose=False)
            annotated, detections = draw_detections(frame, results, conf_threshold)
            writer.write(annotated)
            all_detections.extend(detections)
            frame_count += 1

        cap.release()
        writer.release()

        # Gather unique labels
        unique_labels = list({d['label'] for d in all_detections})

        save_history({
            'type': 'video',
            'timestamp': datetime.datetime.now().isoformat(),
            'model': model_name,
            'confidence_threshold': conf_threshold,
            'frames_processed': frame_count,
            'total_detections': len(all_detections),
            'unique_objects': unique_labels,
            'output_file': out_filename
        })

        return jsonify({
            'status': 'success',
            'output_file': out_filename,
            'frames_processed': frame_count,
            'total_detections': len(all_detections),
            'unique_objects': unique_labels
        })

    except Exception as e:
        return jsonify({'error': f'Video processing failed: {str(e)}'}), 500


@app.route('/webcam_frame', methods=['POST'])
def webcam_frame():
    """
    Process a single webcam frame sent as base64 from the browser.
    Returns annotated frame + detections.
    """
    data = request.get_json()
    if not data or 'frame' not in data:
        return jsonify({'error': 'No frame data'}), 400

    model_name = data.get('model', 'yolov8n')
    try:
        conf_threshold = float(data.get('confidence', 0.25))
    except (ValueError, TypeError):
        conf_threshold = 0.25

    try:
        # Decode base64 image
        img_data = data['frame'].split(',')[1] if ',' in data['frame'] else data['frame']
        img_bytes = base64.b64decode(img_data)
        np_arr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if frame is None:
            return jsonify({'error': 'Could not decode frame'}), 400

        model = get_model(model_name)
        results = model(frame, verbose=False)
        annotated, detections = draw_detections(frame, results, conf_threshold)

        # Encode back to base64
        _, buffer = cv2.imencode('.jpg', annotated, [cv2.IMWRITE_JPEG_QUALITY, 80])
        img_b64 = base64.b64encode(buffer).decode('utf-8')

        return jsonify({
            'status': 'success',
            'frame': f'data:image/jpeg;base64,{img_b64}',
            'detections': detections,
            'object_count': len(detections)
        })

    except Exception as e:
        return jsonify({'error': f'Frame processing failed: {str(e)}'}), 500


@app.route('/download/<filename>')
def download_file(filename):
    """Serve a processed output file for download."""
    safe_name = secure_filename(filename)
    return send_from_directory(app.config['OUTPUT_FOLDER'], safe_name, as_attachment=True)


# ─── Main ─────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    print("\n" + "="*50)
    print("  YOLOv8 Object Detection App")
    print("  Open http://127.0.0.1:5000 in your browser")
    print("="*50 + "\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
