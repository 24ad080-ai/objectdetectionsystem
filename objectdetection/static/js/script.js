/**
 * VisionAI — script.js
 * Handles: tab navigation, image upload/detection,
 *          webcam live detection, video upload, history
 */

'use strict';

// ─── Tab Navigation ────────────────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === name);
  });
  const target = document.getElementById(`tab-${name}`);
  if (target) target.classList.add('active');
  if (name === 'history') loadHistory();
}

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    switchTab(link.dataset.tab);
  });
});

// Mobile nav toggle
document.querySelector('.nav-toggle')?.addEventListener('click', () => {
  document.querySelector('.nav-links').classList.toggle('open');
});

// ─── Utility Helpers ───────────────────────────────────────────────────────
function showEl(id)  { document.getElementById(id)?.classList.remove('hidden'); }
function hideEl(id)  { document.getElementById(id)?.classList.add('hidden'); }
function setError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = `⚠ ${msg}`;
  el.classList.remove('hidden');
}
function clearError(id) {
  const el = document.getElementById(id);
  if (el) { el.textContent = ''; el.classList.add('hidden'); }
}

// ─── Image Detection ───────────────────────────────────────────────────────
let currentImageFile = null;

function setupImageDrop() {
  const zone = document.getElementById('img-drop-zone');
  const input = document.getElementById('img-file-input');

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  });
  input.addEventListener('change', () => {
    if (input.files[0]) handleImageFile(input.files[0]);
  });
}

function handleImageFile(file) {
  // Validate type client-side
  if (!file.type.startsWith('image/')) {
    setError('img-error', 'Please upload a valid image file (PNG, JPG, WEBP…)');
    return;
  }
  clearError('img-error');
  currentImageFile = file;

  // Show original preview
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('img-original').src = e.target.result;
    document.getElementById('img-result').src = '';
    showEl('img-preview-wrap');
    showEl('img-actions');
    hideEl('img-detections');
  };
  reader.readAsDataURL(file);
}

async function runImageDetection() {
  if (!currentImageFile) {
    setError('img-error', 'Please select an image first.');
    return;
  }
  clearError('img-error');
  showEl('img-loading');
  hideEl('img-detections');

  const model = document.getElementById('img-model').value;
  const confidence = document.getElementById('img-confidence').value / 100;

  const formData = new FormData();
  formData.append('file', currentImageFile);
  formData.append('model', model);
  formData.append('confidence', confidence);

  try {
    const res = await fetch('/upload', { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok || data.error) {
      throw new Error(data.error || 'Server error');
    }

    // Show annotated image
    document.getElementById('img-result').src = data.image;

    // Build detection chips
    const list = document.getElementById('img-detections');
    list.innerHTML = '';
    if (data.detections && data.detections.length > 0) {
      data.detections.forEach(d => {
        const chip = document.createElement('span');
        chip.className = 'det-chip';
        chip.textContent = `${d.label} ${(d.confidence * 100).toFixed(0)}%`;
        list.appendChild(chip);
      });
    } else {
      list.innerHTML = '<span style="color:var(--text-dim);font-family:var(--font-mono);font-size:.8rem">No objects detected above threshold.</span>';
    }
    showEl('img-detections');

    // Set download link
    const dlBtn = document.getElementById('img-download-btn');
    dlBtn.href = `/download/${data.output_file}`;
    dlBtn.download = data.output_file;

  } catch (err) {
    setError('img-error', err.message || 'Detection failed. Is the Flask server running?');
  } finally {
    hideEl('img-loading');
  }
}

setupImageDrop();

// ─── Webcam Detection ──────────────────────────────────────────────────────
let webcamStream = null;
let webcamTimer  = null;
let wcFrameCount = 0;
let wcLastTime   = performance.now();

async function startWebcam() {
  clearError('wc-error');
  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    const video = document.getElementById('wc-raw');
    video.srcObject = webcamStream;
    await video.play();

    hideEl('wc-idle');
    hideEl('wc-start-btn');
    showEl('wc-stop-btn');
    wcFrameCount = 0;
    document.getElementById('wc-frame-count').textContent = 0;
    document.getElementById('wc-obj-count').textContent = 0;

    const fpsCap = parseInt(document.getElementById('wc-fps').value) || 10;
    const interval = Math.round(1000 / fpsCap);
    webcamTimer = setInterval(sendWebcamFrame, interval);
  } catch (err) {
    setError('wc-error', `Camera access denied or unavailable: ${err.message}`);
  }
}

function stopWebcam() {
  if (webcamTimer) { clearInterval(webcamTimer); webcamTimer = null; }
  if (webcamStream) { webcamStream.getTracks().forEach(t => t.stop()); webcamStream = null; }
  showEl('wc-idle');
  showEl('wc-start-btn');
  hideEl('wc-stop-btn');
  document.getElementById('wc-fps-badge').textContent = '— fps';
}

async function sendWebcamFrame() {
  const video  = document.getElementById('wc-raw');
  const canvas = document.getElementById('wc-canvas');
  if (!video.videoWidth) return;

  // Capture frame
  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);
  const frameData = canvas.toDataURL('image/jpeg', 0.75);

  const model      = document.getElementById('wc-model').value;
  const confidence = document.getElementById('wc-confidence').value / 100;

  try {
    const res = await fetch('/webcam_frame', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ frame: frameData, model, confidence })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    // Draw annotated frame back onto canvas
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = data.frame;

    // Update stats
    wcFrameCount++;
    document.getElementById('wc-frame-count').textContent = wcFrameCount;
    document.getElementById('wc-obj-count').textContent   = data.object_count || 0;

    // FPS calculation
    const now = performance.now();
    const fps = Math.round(1000 / (now - wcLastTime));
    wcLastTime = now;
    document.getElementById('wc-fps-badge').textContent = `${fps} fps`;

    // Live detection list
    const liveList = document.getElementById('wc-live-list');
    liveList.innerHTML = '';
    if (data.detections && data.detections.length > 0) {
      data.detections.slice(0, 12).forEach(d => {
        const row = document.createElement('div');
        row.className = 'live-det-row';
        row.innerHTML = `<span class="ld-label">${d.label}</span><span class="ld-conf">${(d.confidence * 100).toFixed(0)}%</span>`;
        liveList.appendChild(row);
      });
    } else {
      liveList.innerHTML = '<div style="color:var(--text-dimmer);padding:.5rem 0">No objects detected</div>';
    }
  } catch (err) {
    // Silently ignore transient frame errors; show persistent ones
    console.warn('[Webcam frame error]', err.message);
  }
}

// ─── Video Detection ───────────────────────────────────────────────────────
let currentVideoFile = null;

function setupVideoDrop() {
  const zone  = document.getElementById('vid-drop-zone');
  const input = document.getElementById('vid-file-input');

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleVideoFile(file);
  });
  input.addEventListener('change', () => {
    if (input.files[0]) handleVideoFile(input.files[0]);
  });
}

function handleVideoFile(file) {
  if (!file.type.startsWith('video/')) {
    setError('vid-error', 'Please upload a valid video file (MP4, AVI, MOV…)');
    return;
  }
  clearError('vid-error');
  currentVideoFile = file;
  // Show filename in zone
  document.querySelector('#vid-drop-zone .upload-label').textContent = `✔ ${file.name}`;
  showEl('vid-actions');
  hideEl('vid-result');
}

async function runVideoDetection() {
  if (!currentVideoFile) {
    setError('vid-error', 'Please select a video file first.');
    return;
  }
  clearError('vid-error');
  showEl('vid-loading');
  hideEl('vid-result');

  const model      = document.getElementById('vid-model').value;
  const confidence = document.getElementById('vid-confidence').value / 100;

  const formData = new FormData();
  formData.append('file', currentVideoFile);
  formData.append('model', model);
  formData.append('confidence', confidence);

  // Animate loading message
  const msgs = ['Processing frames…', 'Running detections…', 'Encoding output…', 'Almost done…'];
  let mi = 0;
  const msgTimer = setInterval(() => {
    document.getElementById('vid-loading-msg').textContent = msgs[mi % msgs.length];
    mi++;
  }, 2500);

  try {
    const res  = await fetch('/upload_video', { method: 'POST', body: formData });
    const data = await res.json();
    clearInterval(msgTimer);

    if (!res.ok || data.error) throw new Error(data.error || 'Server error');

    // Summary
    const summary = document.getElementById('vid-summary');
    summary.innerHTML = `
      <div class="vid-stat"><strong>${data.frames_processed}</strong> frames</div>
      <div class="vid-stat"><strong>${data.total_detections}</strong> detections</div>
      <div class="vid-stat"><strong>${(data.unique_objects || []).length}</strong> unique classes</div>
      <div class="vid-stat" style="flex:1"><strong>Classes:</strong> ${(data.unique_objects || []).join(', ') || 'none'}</div>
    `;
    const dlBtn = document.getElementById('vid-download-btn');
    dlBtn.href     = `/download/${data.output_file}`;
    dlBtn.download = data.output_file;
    showEl('vid-result');
  } catch (err) {
    clearInterval(msgTimer);
    setError('vid-error', err.message || 'Video processing failed.');
  } finally {
    hideEl('vid-loading');
  }
}

setupVideoDrop();

// ─── Detection History ─────────────────────────────────────────────────────
async function loadHistory() {
  const container = document.getElementById('history-list');
  container.innerHTML = '<p class="empty-state">Loading…</p>';
  try {
    const res  = await fetch('/history');
    const data = await res.json();

    if (!data.length) {
      container.innerHTML = '<p class="empty-state">No history yet. Run a detection first!</p>';
      return;
    }

    container.innerHTML = '';
    data.forEach(entry => {
      const card = document.createElement('div');
      card.className = 'history-card';
      const time = new Date(entry.timestamp).toLocaleString();

      let detail = '';
      if (entry.type === 'image') {
        detail = `<strong>${entry.object_count}</strong> objects · Model: <span>${entry.model}</span> · Conf: <span>${(entry.confidence_threshold * 100).toFixed(0)}%</span>`;
      } else {
        detail = `<strong>${entry.total_detections}</strong> detections · <strong>${entry.frames_processed}</strong> frames · Model: <span>${entry.model}</span>`;
      }

      const objects = (entry.objects || entry.unique_objects || []);
      const tags = objects.slice(0, 8).map(o => `<span class="hc-tag">${o}</span>`).join('');

      card.innerHTML = `
        <span class="hc-type ${entry.type}">${entry.type}</span>
        <span class="hc-time">${time}</span>
        <div class="hc-info">${detail}</div>
        <div class="hc-objects">${tags}</div>
      `;
      container.appendChild(card);
    });
  } catch {
    container.innerHTML = '<p class="empty-state">Could not load history.</p>';
  }
}

async function clearHistory() {
  if (!confirm('Clear all detection history?')) return;
  await fetch('/clear_history', { method: 'POST' });
  loadHistory();
}
