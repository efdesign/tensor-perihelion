# Changelog

All notable changes to this project will be documented in this file.

## [1.4.0] - REQ-006 Advanced Lighting & Default Profile Fixes
### Added
- Integrated `RoomEnvironment` simulated HDRI for physically accurate PBR lighting.
- Enabled switching between "Point Light" and "Skylight HDR" illumination in the UI.
- Added dynamic show/hide toggle for a customizable floor plane and global alignment grid.
### Changed
- "Frustum" true off-axis projection mapping is now the default mode.
- "Skylight HDR" and "Generate Floor" are enabled by default for out-of-the-box immersion.
### Fixed
- Addressed a memory-leak where switching sub-objects sequentially failed to remove them from `worldGroup`.

## [1.3.0] - REQ-005 Basic Lighting Controls
### Added
- Real-time environment background and fog color mapping via GUI controls.
- Point Light intensity and color adjustment settings exposed to lil-gui dynamically.

## [1.2.0] - REQ-003 & REQ-004 Transform and Projections
### Added
- Unified `worldGroup` wrapper allowing global translation (X/Y/Z) and rotation of the loaded scenes separately from the optical tracking space.
- New `Projection Mode` switch in the UI. Supports "Parallax" (translational displacement) and "Frustum" (mathematically perfect off-axis frustum skew projection without optical distortion).
- Integrated `MTLLoader` resource path loading fixes for complex geometric imports.
- `Use Materials` toggle switch allowing geometric fallback to base structures.
- Scene Reset Transform UI button to zero-out translation and rotational offsets dynamically.

## [1.1.0] - REQ-002 Scene Loading
### Added
- Dynamic scene loading capability (`.obj`, `.mtl`, `.glb`, `.gltf`) from the `assets/scenes` directory.
- `GET /api/scenes` endpoint to FastAPI backend to detect and stream valid folders automatically.
- Lil-gui dropdown to switch instantly between the default room and custom 3D assets.
- Integrated `GLTFLoader`, `OBJLoader`, and `MTLLoader` for immediate mesh replacement + auto-scaling.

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
