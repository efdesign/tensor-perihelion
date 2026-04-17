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

## REQ-002: Scene Loading (2026-03-27)
**Branch**: REQ-002-scene-loading

1. Add scene loading capability from a folder
2. GUI control to load obj or glb scenes replacing the default room
3. Dropdown to select folder from assets/scenes pattern
4. Use Three.js loaders (GLTFLoader, OBJLoader, MTLLoader)

## REQ-003: Camera and Frustum Projections (2026-03-27)
**Branch**: REQ-003-camera-and-frustum

1. Add controls to rotate the scene itself (starting rotation of objects)
2. Add a switch to toggle between 'parallax' and 'off-axis/frustum' calculations
3. Show a set of dynamic GUI controls depending on the active projection switch

## REQ-004: Polishing Scene Controls & Materials (2026-03-27)
1. Add controls to set X, Y, Z translation of the entire scene independently
2. Fix material texture pathing for `MTLLoader`
3. Add `Use Materials` switch to toggle raw base material
4. Provide a `Reset Transform` function for rapid repositioning

## REQ-005: Lighting Controls (2026-03-27)
**Branch**: REQ-005-lighting

1. Add environment color control (affects scene background and fog)
2. Add main light color control
## REQ-006: Advanced Lighting & HDR (2026-03-27)
**Branch**: REQ-006-advanced-lighting

1. Support dropdown toggle between "Point Light" setup and "Skylight HDR" (environment logic).
2. Generate synthetic HDR RoomEnvironment for physically accurate PBR lighting.
3. Automatically show/hide relevant light settings in GUI depending on the light type selected.

## REQ-007: Physical Reality Anchoring & Scaling (2026-03-27)
**Branch**: main

1. Calculate and apply model scale using exact real-world dimensions (e.g., 0.1m default).
2. Connect mathematical tracking frustum seamlessly to physical monitor dimensions (cm) and viewer distance.
3. Replace arbitrary UI sliders with millimeter-precise reality parameters (e.g., 55.5cm width).
4. Auto-fit camera logic dynamically to encapsulate loaded models natively within a 50% vertical envelope.
5. Set the default initial scene load state to an empty room to prevent arbitrary scaling popping.

## REQ-008: Tracking Gaps & Aesthetics (2026-03-27)
1. Value clamping to prevent extreme camera positions when face detection is noisy.
2. Upgrade from MediaPipe Face Detector (6 keypoints) to Face Mesh (468 landmarks) for sub-pixel eye tracking precision. Make trackers interchangeable via GUI dropdown API.
3. Default smoothing value set to `0.2` for balanced fluidity.
4. Add manual user-controlled Ground Color.
5. Add a button to sync/link Ground Color with Environment Color for a "seamless background" approach while retaining object shadow-casting properties.

## REQ-009: Local External Asset Loading (2026-03-27)
1. Provide a native "Open Local Model" button in the GUI interacting with standard OS file dialogs (via `tkinter` on the Python backend) to select `.obj`, `.glb`, or `.gltf` anywhere on disk.
2. By default, mount and parse selected external directories dynamically (`/api/local_file/`) so large external multi-texture models load instantly without copying.
3. Implement a `Copy Picked to Assets` toggle ensuring users can selectively persist external models and their relative generic textures (`.mtl, .png, .jpg`) directly into `assets/scenes/` folders.
4. Update `GET /api/scenes` endpoint and UI dropdown to natively expose all valid 3D models embedded within directories instead of enforcing a 1-file-per-folder limit.

## REQ-010: Model Interactivity & Scale Limits (2026-03-27)
1. Uncap spatial scalar restrictions to support microscopic (0.01) scene mapping, reducing arbitrary lower limits in user-facing controls (`Base Distance`, `Model Size`).
2. Map physical Mouse events into a direct `Raycaster` injection intersecting specifically against loaded 3D models.
3. Automatically render a `THREE.BoxHelper` enclosing the 3D model when clicked, creating a tangible 'selected' state. Remove it when clicking empty space.
4. Change default startup configurations to hide the Origin Marker and boot directly into `Face Mesh` tracking by default.

## REQ-011: Dynamic Illumination Shadows (2026-03-27)
1. Guarantee universal shadow casting explicitly from all loaded Models down onto the physical floor planes.
2. Provide a top-level GUI toggle (`Enable Shadows`) enabling users to kill or initialize shadows physically.
3. Resolve limitations with HDR Global Illumination mapping by inserting a synchronized overhead pseudo-sun `DirectionalLight` to accurately cast shadows on behalf of the environment without washing out reflections.

## REQ-012: Grid Disentanglement & Spatial Measurement Markers (2026-03-27)
1. Disentangle the "Show Floor" parameter to explicitly manage only Floor Meshes. Introduce "Show Grid" dedicated exclusively to grid plane overlays.
2. Introduce lightweight, persistent HTML/CSS markers hovering within the 3D space indicating physical reference constraints natively inside the canvas bounds.
3. Pin a static `1m` debug marker natively attached to the primary corner cell of the generic grid environment.
4. Auto-calculate the universal `[Width x Height x Depth]` bounding scales explicitly in physical meters (accounting for Model Size scaling) perpetually floating above imported models. 

## REQ-013: Project Documentation (2026-04-17)
**Branch**: REQ-013-readme

1. Create a `README.md` in the root directory.
2. Include project name, clear scope, and startup instructions.
3. Add a placeholder image link pointing to `assets/preview.png` for GitHub presentation.
4. Include specific download links and setup instructions for necessary MediaPipe models.
5. Clarify that 3D models are excluded from the repo and should be placed in `assets/scenes/`.
6. Add a minimal **Usage** section explaining model selection and the "Reset Neutral" function.

## References
- [icurtis1/off-axis-sneaker](https://github.com/icurtis1/off-axis-sneaker) - Web-based off-axis parallax viewer (React/TypeScript/Three.js)
- [ethanproia/perspective-tracking](https://github.com/ethanproia/perspective-tracking) - Unity HDRP true off-axis frustum projection (Kinect V2)
- Johnny Chung Lee, "Head Tracking for Desktop VR Displays using the Wii Remote" (2007) - [Project Page](http://johnnylee.net/projects/wii/)
