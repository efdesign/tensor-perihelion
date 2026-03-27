"""Face-tracking 3D parallax viewer -- FastAPI backend with direct webcam capture."""
import os
import cv2
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import json
import asyncio
import threading
import time
import logging
import base64

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("tracker")

app = FastAPI()

# ---------------------------------------------------------------------------
# MediaPipe face detector
# ---------------------------------------------------------------------------
MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "blaze_face_short_range.tflite")

base_options = mp_python.BaseOptions(model_asset_path=MODEL_PATH)
options = vision.FaceDetectorOptions(
    base_options=base_options,
    min_detection_confidence=0.4,
)
detector = vision.FaceDetector.create_from_options(options)

from mediapipe.tasks.python.vision import FaceLandmarker, FaceLandmarkerOptions
from mediapipe.tasks.python.core.base_options import BaseOptions as MPTBaseOptions

# ---------------------------------------------------------------------------
# MediaPipe Face Mesh (468+ landmarks, Tasks API)
# ---------------------------------------------------------------------------
mesh_model_path = os.path.join(os.path.dirname(__file__), "models", "face_landmarker.task")
mesh_base_options = MPTBaseOptions(model_asset_path=mesh_model_path)
mesh_options = FaceLandmarkerOptions(
    base_options=mesh_base_options,
    num_faces=1,
    min_face_detection_confidence=0.4,
    min_face_presence_confidence=0.4,
    min_tracking_confidence=0.4,
)
face_landmarker = FaceLandmarker.create_from_options(mesh_options)

# Landmark indices for eye tracking
LEFT_IRIS = [473, 474, 475, 476, 477]
RIGHT_IRIS = [468, 469, 470, 471, 472]
LEFT_EYE_OUTER = 263
RIGHT_EYE_OUTER = 33

# ---------------------------------------------------------------------------
# Shared state from capture thread
# ---------------------------------------------------------------------------
_lock = threading.Lock()
_latest: dict = {"detected": False, "frame": 0}
_latest_preview: bytes = b""  # JPEG bytes of annotated frame
_cam_active = False
_tracker_mode = "detector"  # "detector" or "mesh"

PREVIEW_W, PREVIEW_H = 320, 240
KP_COLORS = [
    (244, 114, 182),  # right eye  - pink
    (244, 114, 182),  # left eye   - pink
    (251, 191, 36),   # nose       - amber
    (52, 211, 153),   # mouth      - emerald
    (167, 139, 250),  # right ear  - violet
    (167, 139, 250),  # left ear   - violet
]
KP_LABELS = ["R.Eye", "L.Eye", "Nose", "Mouth", "R.Ear", "L.Ear"]


def _capture_loop():
    """Background thread: captures webcam, runs detection, stores results."""
    global _latest, _latest_preview, _cam_active

    # Try multiple backends on Windows (DSHOW is fastest, MSMF is fallback)
    cap = None
    for backend_name, backend in [("DSHOW", cv2.CAP_DSHOW), ("MSMF", cv2.CAP_MSMF), ("ANY", cv2.CAP_ANY)]:
        log.info("Trying webcam with backend: %s", backend_name)
        cap = cv2.VideoCapture(0, backend)
        if cap.isOpened():
            log.info("Webcam opened with backend: %s", backend_name)
            break
        cap.release()
        cap = None

    if cap is None:
        log.error("Could not open webcam with any backend")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    _cam_active = True
    log.info("Webcam resolution: %.0fx%.0f",
             cap.get(cv2.CAP_PROP_FRAME_WIDTH),
             cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    frame_n = 0
    while _cam_active:
        ret, frame = cap.read()
        if not ret:
            time.sleep(0.01)
            continue

        frame_n += 1
        h, w = frame.shape[:2]

        # Mirror horizontally for natural feel
        frame = cv2.flip(frame, 1)

        # Run face detection based on active tracker mode
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        if _tracker_mode == "mesh":
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            mesh_results = face_landmarker.detect(mp_image)

            if mesh_results.face_landmarks:
                landmarks = mesh_results.face_landmarks[0]

                # Iris center (average of iris landmarks)
                l_iris_x = sum(landmarks[i].x for i in LEFT_IRIS) / len(LEFT_IRIS)
                l_iris_y = sum(landmarks[i].y for i in LEFT_IRIS) / len(LEFT_IRIS)
                r_iris_x = sum(landmarks[i].x for i in RIGHT_IRIS) / len(RIGHT_IRIS)
                r_iris_y = sum(landmarks[i].y for i in RIGHT_IRIS) / len(RIGHT_IRIS)

                eye_cx = (l_iris_x + r_iris_x) / 2
                eye_cy = (l_iris_y + r_iris_y) / 2

                # Inter-ocular distance as depth proxy
                lo = landmarks[LEFT_EYE_OUTER]
                ro = landmarks[RIGHT_EYE_OUTER]
                iod = ((lo.x - ro.x) ** 2 + (lo.y - ro.y) ** 2) ** 0.5

                data = {
                    "detected": True,
                    "x": round(eye_cx, 4),
                    "y": round(eye_cy, 4),
                    "z": round(iod, 4),
                    "bb": [0, 0, 0, 0],
                    "kps": [[round(l_iris_x, 4), round(l_iris_y, 4)],
                            [round(r_iris_x, 4), round(r_iris_y, 4)]],
                    "score": 0.99,
                    "frame": frame_n,
                    "tracker": "mesh",
                }

                # Draw annotations
                preview = cv2.resize(frame, (PREVIEW_W, PREVIEW_H))
                for idx in LEFT_IRIS + RIGHT_IRIS:
                    px = int(landmarks[idx].x * PREVIEW_W)
                    py = int(landmarks[idx].y * PREVIEW_H)
                    cv2.circle(preview, (px, py), 2, (56, 189, 248), -1)
                ecx = int(eye_cx * PREVIEW_W)
                ecy = int(eye_cy * PREVIEW_H)
                cv2.drawMarker(preview, (ecx, ecy), (94, 234, 212),
                               cv2.MARKER_CROSS, 16, 2)
                cv2.putText(preview, "MESH", (PREVIEW_W - 55, 18),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.45, (56, 189, 248), 1)
            else:
                data = {"detected": False, "frame": frame_n, "res": [w, h], "tracker": "mesh"}
                preview = cv2.resize(frame, (PREVIEW_W, PREVIEW_H))
                cv2.putText(preview, "No face (mesh)", (10, 25),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (248, 113, 113), 2)
        else:
            # Face Detector mode (original logic)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            result = detector.detect(mp_image)

            if result.detections:
                det = result.detections[0]
                kps = det.keypoints
                right_eye, left_eye = kps[0], kps[1]
                eye_cx = (left_eye.x + right_eye.x) / 2
                eye_cy = (left_eye.y + right_eye.y) / 2
                bb = det.bounding_box
                face_w = bb.width / w
                face_h = bb.height / h
                kp_list = [[round(k.x, 4), round(k.y, 4)] for k in kps]

                data = {
                    "detected": True,
                    "x": round(eye_cx, 4),
                    "y": round(eye_cy, 4),
                    "z": round(face_w, 4),
                    "bb": [round(bb.origin_x / w, 4), round(bb.origin_y / h, 4),
                           round(face_w, 4), round(face_h, 4)],
                    "kps": kp_list,
                    "score": round(det.categories[0].score, 3),
                    "frame": frame_n,
                    "tracker": "detector",
                }

                # Draw annotations on preview
                preview = cv2.resize(frame, (PREVIEW_W, PREVIEW_H))
                sx, sy = PREVIEW_W / w, PREVIEW_H / h
                bx = int(bb.origin_x * sx)
                by = int(bb.origin_y * sy)
                bw = int(bb.width * sx)
                bh = int(bb.height * sy)
                cv2.rectangle(preview, (bx, by), (bx + bw, by + bh), (248, 189, 56), 2)
                cv2.putText(preview, f"{det.categories[0].score:.0%}",
                            (bx, by - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (248, 189, 56), 1)

                for i, kp in enumerate(kps):
                    px = int(kp.x * PREVIEW_W)
                    py = int(kp.y * PREVIEW_H)
                    cv2.circle(preview, (px, py), 4, KP_COLORS[i], -1)

                ecx = int(eye_cx * PREVIEW_W)
                ecy = int(eye_cy * PREVIEW_H)
                cv2.drawMarker(preview, (ecx, ecy), (94, 234, 212),
                               cv2.MARKER_CROSS, 16, 2)
            else:
                data = {"detected": False, "frame": frame_n, "res": [w, h], "tracker": "detector"}
                preview = cv2.resize(frame, (PREVIEW_W, PREVIEW_H))
                cv2.putText(preview, "No face", (10, 25),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (248, 113, 113), 2)

        # Encode preview
        _, jpg = cv2.imencode(".jpg", preview, [cv2.IMWRITE_JPEG_QUALITY, 70])

        with _lock:
            _latest = data
            _latest_preview = jpg.tobytes()

        if frame_n % 60 == 0:
            log.info("Frame %d: detected=%s", frame_n, data["detected"])

    cap.release()
    log.info("Webcam released")


# Start capture thread on app startup
@app.on_event("startup")
async def startup():
    t = threading.Thread(target=_capture_loop, daemon=True)
    t.start()
    log.info("Capture thread started")


@app.on_event("shutdown")
async def shutdown():
    global _cam_active
    _cam_active = False


# ---------------------------------------------------------------------------
# WebSocket endpoint -- streams tracking data + preview at ~30fps
# ---------------------------------------------------------------------------
@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await ws.accept()
    log.info("WebSocket connected")
    try:
        while True:
            with _lock:
                data = _latest.copy()
                preview_bytes = _latest_preview

            # Send tracking JSON
            await ws.send_text(json.dumps(data))

            # Send preview frame as base64 data URL in a second text message
            if preview_bytes:
                b64 = base64.b64encode(preview_bytes).decode("ascii")
                await ws.send_text(json.dumps({"_preview": f"data:image/jpeg;base64,{b64}"}))

            await asyncio.sleep(1 / 30)  # ~30fps
    except WebSocketDisconnect:
        log.info("WebSocket disconnected")
    except Exception as e:
        log.error("WebSocket error: %s", e)


# ---------------------------------------------------------------------------
# Static file serving
# ---------------------------------------------------------------------------
app.mount("/static", StaticFiles(directory="static"), name="static")

if not os.path.exists("assets"):
    os.makedirs("assets")
app.mount("/assets", StaticFiles(directory="assets"), name="assets")


@app.get("/api/scenes")
def get_scenes():
    scenes_dir = os.path.join("assets", "scenes")
    if not os.path.exists(scenes_dir):
        return []
    scenes = []
    for d in os.listdir(scenes_dir):
        path = os.path.join(scenes_dir, d)
        if os.path.isdir(path):
            files = os.listdir(path)
            for f in files:
                if f.lower().endswith(('.gltf', '.glb', '.obj')):
                    mtl_file = next((m for m in files if m.lower().endswith('.mtl')), None)
                    scenes.append({
                        "id": f"{d}/{f}",
                        "model": f,
                        "mtl": mtl_file,
                        "folder": d,
                        "basePath": f"/assets/scenes/{d}/"
                    })
    return scenes


@app.get("/api/pick_file")
def pick_file():
    import tkinter as tk
    from tkinter import filedialog
    root = tk.Tk()
    root.attributes('-topmost', True)
    root.withdraw()
    path = filedialog.askopenfilename(
        title="Select 3D Model",
        filetypes=[("3D Models", "*.obj;*.gltf;*.glb"), ("All Files", "*.*")]
    )
    root.destroy()
    if not path:
        return {"error": "No file selected"}
    
    # Normalize slashes
    path = path.replace("\\", "/")
    folder = os.path.dirname(path)
    filename = os.path.basename(path)
    
    mtl_file = None
    if path.lower().endswith('.obj'):
        for f in os.listdir(folder):
            if f.lower().endswith('.mtl'):
                mtl_file = f
                break
                
    return {"path": path, "folder": folder, "filename": filename, "mtl": mtl_file}


from pydantic import BaseModel
class ImportReq(BaseModel):
    path: str

@app.post("/api/import_scene")
def import_scene(req: ImportReq):
    import shutil
    if not os.path.exists(req.path):
        return {"error": "File not found"}
        
    src_folder = os.path.dirname(req.path)
    folder_name = os.path.basename(src_folder)
    dest_dir = os.path.join("assets", "scenes", folder_name)
    if not os.path.exists(dest_dir):
        os.makedirs(dest_dir)
        
    safe_exts = {'.obj', '.mtl', '.gltf', '.glb', '.bin', '.png', '.jpg', '.jpeg'}
    for f in os.listdir(src_folder):
        ext = os.path.splitext(f)[1].lower()
        if ext in safe_exts:
            src_file = os.path.join(src_folder, f)
            if os.path.isfile(src_file):
                shutil.copy2(src_file, dest_dir)
                
    new_id = f"{folder_name}/{os.path.basename(req.path)}"
    return {"success": True, "scene_id": new_id}


@app.get("/api/local_file/{full_path:path}")
def serve_local_file(full_path: str):
    # Handle if FastAPI missed the C: slash prefix or if there's arbitrary URL paths
    if not os.path.exists(full_path):
        alt_path = "/" + full_path
        if os.path.exists(alt_path):
            full_path = alt_path
            
    if os.path.exists(full_path):
        return FileResponse(full_path)
    return {"error": f"File not found: {full_path}"}


@app.get("/api/tracker")
def get_tracker():
    return {"mode": _tracker_mode}


from fastapi import Request as FastAPIRequest

@app.post("/api/tracker")
async def set_tracker_mode(request: FastAPIRequest):
    global _tracker_mode
    body = await request.json()
    mode = body.get("mode", "detector")
    if mode in ("detector", "mesh"):
        _tracker_mode = mode
        log.info("Tracker mode switched to: %s", mode)
        return {"mode": _tracker_mode}
    return {"error": "Invalid mode. Use 'detector' or 'mesh'."}


@app.get("/")
async def index():
    return FileResponse("static/index.html")

