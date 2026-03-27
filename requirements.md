# Requirements

## REQ-001: Face-Tracking 3D Parallax Viewer (2026-03-27)
**Branch**: main (initial commit)

1. Full-screen JavaScript + Python app
2. Uses MediaPipe to track face position from webcam
3. Three.js room scene with boxes inside
4. Eye-center position controls virtual camera for parallax illusion
5. Controls to adjust virtual camera offset (webcam might not be centered)
6. Eye center + face size (distance estimation) control perspective and camera angle
7. Controls to adjust default values
8. Real-time face tracking via WebSocket
9. Uses .venv for Python environment
10. Runs in browser, no compilation, hot reload
11. Fullscreen enter/exit button
