# Tensor Perihelion

![Tensor Perihelion Preview](assets/preview.png)

Tensor Perihelion is a high-performance **3D Parallax Viewer** that transforms your monitor into a virtual "window-into-a-world." By leveraging real-time face tracking via the Python backend, the application dynamically updates a Three.js virtual camera to match your physical eye position, creating a stunning depth-accurate illusion.


https://github.com/user-attachments/assets/740bafca-e4ed-44d5-9063-d18d0ccaabee

## Quick Start

1. **Install Dependencies**
   Ensure you have Python 3.12+ installed.






   ```powershell
   python -m venv .venv
   .\.venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **3D Models Assets**
   3D models (.glb, .gltf, .obj) are **not** stored in the git repository to keep it lightweight. 
   - Place your models in `assets/scenes/` (each model in its own subdirectory is recommended).
   - The application will automatically detect these models and list them in the UI dropdown.

3. **Models Setup (MediaPipe)**
   The application requires two MediaPipe models for face and eye tracking. Download them and place them in the `models/` directory:
   - [face_landmarker.task](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) (Primary tracking)
   - [blaze_face_short_range.tflite](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite) (Fallback detector)

## Usage

- **Select a Model**: Use the **Select Scene** dropdown in the "Scene" control panel to load a 3D model.
- **Reset Tracking**: Press the **Reset Neutral** button in the "Tracking" panel while looking directly at the center of your screen to calibrate your neutral face position.
- **Controls**: Use the **lil-gui** panel (top-right) to adjust lighting, scale, and physical monitor dimensions.

4. **Run the Server**
   Double-click `start_server.bat` or run:
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn server:app --host 0.0.0.0 --port 12260
   ```

5. **Open the App**
   Navigate to `http://localhost:12260` in any modern web browser.

## Project Scope

- **Real-time Face Tracking**: Hybrid architecture using FastAPI and MediaPipe (Face Mesh/Detector) for sub-pixel eye tracking at 30+ FPS.
- **Physical Reality Anchoring**: Precise calibration using monitor dimensions (cm) to ensure the 3D perspective matches real-world geometry.
- **Advanced 3D Rendering**: Built with Three.js, supporting PBR materials, HDR environment lighting, and dynamic shadows.
- **Local Asset Management**: Native OS file dialog integration to load and persist `.obj`, `.glb`, and `.gltf` models directly from your disk.
- **Frustum Correction**: Implementation of off-axis frustum projection for an authentic holographic effect.

## Tech Stack

- **Backend**: Python, FastAPI, OpenCV, MediaPipe
- **Frontend**: Three.js, JavaScript (ES6+), CSS3
- **Communication**: WebSockets for low-latency coordinate streaming

---

*Note: For detailed progression of features and technical requirements, refer to [requirements.md](requirements.md) and [CHANGELOG.md](CHANGELOG.md).*
