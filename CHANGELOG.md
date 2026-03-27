# Changelog

All notable changes to this project will be documented in this file.

## [1.10.0] - REQ-012 Dimensional Markers & Grid Splitting
### Added
- **HTML UI Overlay Integration**: Injected a persistent cross-layer spanning the 3D viewport dedicated to absolute spatial measurements that trace object positions natively across the camera projection matrices.
- **Dynamic Object Bounds Labels**: The dimensions of any imported scenes (Length, Width, Height bounds formatted in specific local *meters*) correctly populate above the physical object, perpetually scaling interactively as scaling controls are tweaked. 
- **Decoupled Grid/Floor Displays**: Re-routed grid visibility logic. Previously bound heavily to `Show Floor`, `Show Grid` now has dedicated GUI controls, toggling the wireframes independent of shadow-receiving solids organically.

## [1.9.1] - Hotfix
- **Raycaster Desync Fix**: Re-architected the `Raycaster` component during object interactions. It now forces a strict re-synchronization of spatial Matrix calculations before shooting rays (resolving off-axis tracking mismatches). It also implements an invisible O(1) `Box3` fallback intersection explicitly to allow users to reliably click and drag thin geometries, point clouds, or skeletal meshes.

## [1.9.0] - REQ-011 Dynamic Illumination Shadows
### Added
- **Global Shadow Toggle**: Added a master `Enable Shadows` toggle dynamically wired to trigger seamless WebGL material recompilations and selectively drop or render shadow maps instantly.
- **Unified HDR Casting**: Implemented a specialized `DirectionalLight` overlay locked exclusively to `HDR` lighting mode. This ensures scenes lit purely by environmental IBLs map realistic physical cast-shadows onto the floor without compromising the environmental aesthetic.
- **Floor Shadow Resolution**: Re-verified floor meshes (`customFloor`) are hardcoded to intercept `receiveShadow` mappings universally across all imported geometries.

## [1.8.0] - REQ-010 Raycaster Interactivity & Scale Tuning
### Added
- **Visual Selection State**: Embedded a `THREE.BoxHelper` connected to the native raycaster. Clicking a 3D model now draws a dynamic bounding box indicating active selection; clicking anywhere else natively dismisses it. 
- **Click-and-Drag Rotation**: Embedded a `THREE.Raycaster` interaction pipeline natively mapping mouse clicks against loaded 3D meshes, allowing direct Y-Axis rotation mapping when users drag across imported assets physically while selected.
- **Fractional Scale Precision**: Dropped internal and user-facing coordinate boundaries for Model Size and Base Distance thresholds, unlocking true microscopic positioning (down to 1cm scales `0.01`).
- **Refined Defaults**: Server and Frontend now default to booting up the `Face Mesh` subsystem off-the-bat, prioritizing stability and jitter-free anchoring over raw setup speed. The Origin Marker helper is similarly set to hide by default.

## [1.7.0] - REQ-009 Absolute Local Asset Loading
### Added
- **Native File Picking**: Introduced "Open Local Model" in `lil-gui` to natively invoke OS-level file dialogs (`tkinter`) directly from the browser allowing selection of arbitrary models anywhere on disk.
- **Dynamic File Serving**: The backend dynamically maps and serves arbitrary root directories to `Three.js` (via `/api/local_file/{path}`), granting WebGL loaders instant access to heavy off-disk assets without duplicating files.
- **Copy Toggle**: Optional UI toggle `Copy Picked to Assets` allows users to permanently persist selected scenes, safely cloning core 3D files (`.obj, .mtl, .gltf, .glb, .bin, .jpg, .png`) into `/assets/scenes/`.
- **Directory Mass-Indexing**: Overhauled internal scene discovery logic; folders containing multiple valid 3D models now successfully expose every enclosed model sequentially into the UI instead of arbitrarily isolating one.

## [1.6.0] - REQ-008 MediaPipe Face Mesh, Clamping, and Seamless Floor
### Added
- **Face Mesh Integration**: Upgraded Python backend to support `mediapipe.solutions.face_mesh` for 468-landmark precision tracking (using the irises for exact eye-center tracking and inter-ocular distance for depth), dramatically improving sub-pixel jitter.
- **Tracker Toggle**: Added an API endpoint `/api/tracker` and a realtime UI dropdown to switch between "Face Detector" (6 keypoints) and "Face Mesh" (468 keypoints) dynamically without restarting the server. Both output identical JSON.
- **Value Clamping**: Introduced safety bounds for the tracked camera positions to prevent extreme fly-offs on noisy detections. Bounds natively controllable via the `Tracking` GUI.
- **Smoothing default**: Altered optimal default tracking EMA/lerp smoothing to exactly 0.2.
- **Ground Color Controls**: Added a dedicated "Ground Color" picker to adjust the floor shader base dynamically (default `0x8a8f99`).
- **Seamless Match Button**: Added a `Match Env Color` trigger to instantly sync the floor color to the background environment to assist in seamless space rendering while fully respecting light-cast object shadows on the floor.

## [1.5.0] - REQ-007 Physical Reality Anchoring
### Added
- Implemented real-world physical metric units (cm/m) across the Frustum projection logic, effectively eliminating all edge-stretching and rectilinear distortion.
- Replaced arbitrary Frustum controls with `Monitor Width (cm)` and `Viewer Distance (cm)` which automatically anchor the virtual window to the physical one.
- Built a dynamic `applyModelSize` auto-scaling module. It automatically scales imports (like a house or a shoe) to exact metric equivalents. 
- Created an `Auto-Fit Camera` mechanic that ensures loaded items perfectly fill exactly 50% of the screen by adjusting the `Camera Center Y` and base distances dynamically.
- Empty scene is now the start default to prevent abrupt pop-in prior to selection.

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

## References / Documentation

### Inspiration & Research
- [icurtis1/off-axis-sneaker](https://github.com/icurtis1/off-axis-sneaker) - Web-based off-axis parallax viewer using MediaPipe Face Mesh + Three.js (React/TypeScript)
- [ethanproia/perspective-tracking](https://github.com/ethanproia/perspective-tracking) - Unity HDRP true off-axis frustum projection using Kinect V2 depth sensing
- Johnny Chung Lee, "Head Tracking for Desktop VR Displays using the Wii Remote" (2007) - [Project Page](http://johnnylee.net/projects/wii/) - The foundational research for head-coupled perspective / "window into a world" illusion
