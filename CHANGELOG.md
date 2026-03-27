# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-03-27

### Added
- Full-screen Three.js 3D room scene with 5 colored boxes, grid floor, ceiling, and walls
- Server-side webcam capture via OpenCV (DirectShow backend on Windows, with MSMF fallback)
- Real-time face detection using MediaPipe Face Detector (blaze_face_short_range model)
- WebSocket streaming of tracking data (eye center, face size, bounding box, keypoints, confidence) and annotated preview frames at 30fps
- Parallax camera control: head position maps to virtual camera X/Y/Z with lerp smoothing
- PiP (picture-in-picture) overlay showing annotated camera feed with bounding box, keypoints, and eye center crosshair
- Live JSON tracking data display panel
- lil-gui controls panel with adjustable offset X/Y, sensitivity X/Y/Z, smoothing, base distance, and neutral position reset
- Fullscreen enter/exit toggle button
- Dark theme with glassmorphism UI elements
- Hot reload support via uvicorn --reload (both Python and static files)
- Python virtual environment (.venv) with all dependencies in requirements.txt

### Technical Details
- Backend: FastAPI + uvicorn + MediaPipe Tasks API + OpenCV
- Frontend: vanilla HTML/JS/CSS + Three.js r170 + lil-gui (CDN, no build step)
- Communication: WebSocket (server pushes tracking JSON + base64 JPEG preview)
- Camera captured server-side to avoid browser permission issues and black-frame bugs
