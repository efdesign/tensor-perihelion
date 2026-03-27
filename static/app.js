import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// ---------------------------------------------------------------------------
// Config (exposed to lil-gui)
// ---------------------------------------------------------------------------
const cfg = {
  scene:        "default",
  projMode:     "frustum",

  lightType:    "hdr",
  envColor:     0x0e1117,
  lightColor:   0xffeedd,
  lightInt:     40,
  hdrInt:       1,

  sceneRotX:    0,
  sceneRotY:    0,
  sceneRotZ:    0,
  scenePosX:    0,
  scenePosY:    0,
  scenePosZ:    0,

  offsetX:      0,
  offsetY:      0,
  sensX:        6,
  sensY:        4,
  sensZ:        3,
  smoothing:    0.12,
  baseDist:     5,

  frustumScreenWidth: 10,
  frustumScreenHeight: 6,

  showPip:      true,
  showJson:     true,
  useMaterials: true,
  showFloor:    true,
  resetNeutral() { neutralX = lastRawX; neutralY = lastRawY; neutralZ = lastRawZ; },
  resetSceneTransform() { 
    cfg.sceneRotX = 0; cfg.sceneRotY = 0; cfg.sceneRotZ = 0; 
    cfg.scenePosX = 0; cfg.scenePosY = 0; cfg.scenePosZ = 0; 
  },
};

// ---------------------------------------------------------------------------
// DOM refs
// ---------------------------------------------------------------------------
const canvas      = document.getElementById("scene");
const btnFs       = document.getElementById("btn-fs");
const statusEl    = document.getElementById("status");
const pipDiv      = document.getElementById("pip");
const pipImg      = document.getElementById("pip-img");
const trackJson   = document.getElementById("track-json");

// ---------------------------------------------------------------------------
// Three.js scene
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene  = new THREE.Scene();
scene.background = new THREE.Color(cfg.envColor);
scene.fog = new THREE.FogExp2(cfg.envColor, 0.04);

// HDR Environment Generator
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const hdrEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.5, cfg.baseDist);

// --- Room ---
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const defaultSceneGroup = new THREE.Group();
worldGroup.add(defaultSceneGroup);

const customFloorMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.9, metalness: 0.05 });
const customFloor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), customFloorMat);
customFloor.rotation.x = -Math.PI / 2;
customFloor.receiveShadow = true;
customFloor.visible = cfg.showFloor;
worldGroup.add(customFloor);

const customGrid = new THREE.GridHelper(50, 50, 0x222633, 0x181b24);
customGrid.position.y = 0.005;
customGrid.visible = cfg.showFloor;
worldGroup.add(customGrid);

const roomW = 10, roomH = 6, roomD = 12;
const wallMat  = new THREE.MeshStandardMaterial({ color: 0x1a1d25, roughness: 0.85, metalness: 0.1 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.9, metalness: 0.05 });

const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
defaultSceneGroup.add(floor);

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), wallMat);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = roomH;
defaultSceneGroup.add(ceiling);

const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
backWall.position.set(0, roomH / 2, -roomD / 2);
backWall.receiveShadow = true;
defaultSceneGroup.add(backWall);

const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
leftWall.rotation.y = Math.PI / 2;
leftWall.position.set(-roomW / 2, roomH / 2, 0);
leftWall.receiveShadow = true;
defaultSceneGroup.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
rightWall.rotation.y = -Math.PI / 2;
rightWall.position.set(roomW / 2, roomH / 2, 0);
rightWall.receiveShadow = true;
defaultSceneGroup.add(rightWall);

// --- Boxes ---
const boxColors = [0x38bdf8, 0xa78bfa, 0xf472b6, 0x34d399, 0xfbbf24];
const boxes = [
  { s: [1.2, 1.2, 1.2], p: [-2.5, 0.6, -3] },
  { s: [0.8, 2.0, 0.8], p: [ 2.0, 1.0, -4] },
  { s: [1.5, 0.6, 1.5], p: [ 0.0, 0.3, -2] },
  { s: [0.6, 0.6, 0.6], p: [-1.0, 0.3,  1] },
  { s: [1.0, 1.5, 1.0], p: [ 3.0, 0.75,-1] },
];
boxes.forEach((b, i) => {
  const mat = new THREE.MeshStandardMaterial({
    color: boxColors[i % boxColors.length],
    roughness: 0.35,
    metalness: 0.3,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...b.s), mat);
  mesh.position.set(...b.p);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  defaultSceneGroup.add(mesh);
});

const grid = new THREE.GridHelper(roomW, 20, 0x222633, 0x181b24);
grid.position.y = 0.005;
defaultSceneGroup.add(grid);

// --- Lights ---
scene.add(new THREE.AmbientLight(0x8899bb, 0.4));

const pointLight = new THREE.PointLight(cfg.lightColor, cfg.lightInt, 20);
pointLight.position.set(0, roomH - 0.5, -1);
pointLight.castShadow = true;
pointLight.shadow.mapSize.set(1024, 1024);
scene.add(pointLight);

const spotLight = new THREE.SpotLight(0x38bdf8, 15, 18, Math.PI / 6, 0.5);
spotLight.position.set(-3, roomH - 0.3, 2);
spotLight.target.position.set(0, 0, -2);
spotLight.castShadow = true;
scene.add(spotLight);
scene.add(spotLight.target);

// ---------------------------------------------------------------------------
// Camera tracking state
// ---------------------------------------------------------------------------
let lastRawX = 0.5, lastRawY = 0.5, lastRawZ = 0.2;
let neutralX = 0.5, neutralY = 0.5, neutralZ = 0.2;
let camX = 0, camY = 1.5, camZ = cfg.baseDist;
let faceDetected = false;
let lastTrackData = null;
let wsFramesReceived = 0;

// ---------------------------------------------------------------------------
// WebSocket -- receive tracking data + preview from server
// ---------------------------------------------------------------------------
let ws = null;

function connectWs() {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  ws = new WebSocket(`${proto}//${location.host}/ws`);

  ws.onopen = () => {
    statusEl.textContent = "Connected";
    statusEl.className = "ok";
    console.log("[WS] connected");
  };

  ws.onmessage = (ev) => {
    try {
      const d = JSON.parse(ev.data);

      // Preview frame message
      if (d._preview) {
        pipImg.src = d._preview;
        return;
      }

      // Tracking data message
      wsFramesReceived++;
      lastTrackData = d;
      faceDetected = d.detected;
      if (d.detected) {
        lastRawX = d.x;
        lastRawY = d.y;
        lastRawZ = d.z;
        statusEl.textContent = `Tracking (${(d.score * 100).toFixed(0)}%) #${d.frame}`;
        statusEl.className = "ok";
      } else {
        statusEl.textContent = `No face #${d.frame || "?"}`;
        statusEl.className = "err";
      }
    } catch (e) {
      console.error("[WS] parse error:", e);
    }
  };

  ws.onclose = () => {
    statusEl.textContent = "Disconnected - retrying...";
    statusEl.className = "err";
    setTimeout(connectWs, 2000);
  };

  ws.onerror = () => ws.close();
}

// ---------------------------------------------------------------------------
// JSON tracking data display
// ---------------------------------------------------------------------------
function updateJsonDisplay() {
  if (!cfg.showJson) { trackJson.style.display = "none"; return; }
  trackJson.style.display = "block";

  const info = {
    ws: ws ? ["CONNECTING","OPEN","CLOSING","CLOSED"][ws.readyState] : "NULL",
    recv: wsFramesReceived,
    face: faceDetected,
    raw: { x: lastRawX.toFixed(3), y: lastRawY.toFixed(3), z: lastRawZ.toFixed(3) },
    camera: { x: camX.toFixed(2), y: camY.toFixed(2), z: camZ.toFixed(2) },
    mode: cfg.projMode,
  };
  if (lastTrackData && lastTrackData.detected) {
    info.score = lastTrackData.score;
    info.frame = lastTrackData.frame;
  }
  trackJson.textContent = JSON.stringify(info, null, 1);
}

// ---------------------------------------------------------------------------
// PiP visibility
// ---------------------------------------------------------------------------
function updatePipVisibility() {
  pipDiv.style.display = cfg.showPip ? "block" : "none";
}

// ---------------------------------------------------------------------------
// Fullscreen
// ---------------------------------------------------------------------------
btnFs.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen();
  }
});

// ---------------------------------------------------------------------------
// Resize handler
// ---------------------------------------------------------------------------
function onResize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", onResize);
onResize();

// ---------------------------------------------------------------------------
// lil-gui & Scene Loading
// ---------------------------------------------------------------------------
const gui = new lil.GUI({ title: "Controls" });

let currentLoadedScene = null;
let scenesList = [];
let sceneController = null;

const projController = gui.add(cfg, "projMode", ["parallax", "frustum"]).name("Projection Mode");

const fScene = gui.addFolder("Scene");
sceneController = fScene.add(cfg, "scene", ["default"]).name("Select Scene").onChange(val => {
  loadScene(val);
});
fScene.add(cfg, "useMaterials").name("Use Materials").onChange(() => {
  if(cfg.scene !== "default") loadScene(cfg.scene);
});
fScene.add(cfg, "showFloor").name("Generate Floor").onChange(val => {
  customFloor.visible = val;
  customGrid.visible = val;
});
fScene.add(cfg, "scenePosX", -20, 20, 0.1).name("Position X").listen();
fScene.add(cfg, "scenePosY", -20, 20, 0.1).name("Position Y").listen();
fScene.add(cfg, "scenePosZ", -20, 20, 0.1).name("Position Z").listen();
fScene.add(cfg, "sceneRotX", -Math.PI, Math.PI, 0.01).name("Rotate X").listen();
fScene.add(cfg, "sceneRotY", -Math.PI, Math.PI, 0.01).name("Rotate Y").listen();
fScene.add(cfg, "sceneRotZ", -Math.PI, Math.PI, 0.01).name("Rotate Z").listen();
fScene.add(cfg, "resetSceneTransform").name("Reset Transform");

const fLight = gui.addFolder("Lighting");
fLight.addColor(cfg, "envColor").name("Env Color").onChange(val => {
  scene.background.set(val);
  scene.fog.color.set(val);
});

fLight.add(cfg, "lightType", ["point", "hdr"]).name("Light Setup").onChange(val => updateLightType(val));

const cPointColor = fLight.addColor(cfg, "lightColor").name("Point Color").onChange(val => {
  pointLight.color.set(val);
});
const cPointInt = fLight.add(cfg, "lightInt", 0, 150, 1).name("Point Intensity").onChange(val => {
  pointLight.intensity = val;
});

const cHdrInt = fLight.add(cfg, "hdrInt", 0, 5, 0.1).name("HDR Intensity").onChange(val => {
  scene.environmentIntensity = val;
});

function updateLightType(val) {
  if (val === "point") {
    cPointColor.show();
    cPointInt.show();
    cHdrInt.hide();
    scene.environment = null;
    pointLight.visible = true;
    spotLight.visible = true;
  } else {
    cPointColor.hide();
    cPointInt.hide();
    cHdrInt.show();
    scene.environment = hdrEnv;
    scene.environmentIntensity = cfg.hdrInt;
    pointLight.visible = false;
    spotLight.visible = false;
  }
}
updateLightType(cfg.lightType);

async function fetchScenes() {
  try {
    const res = await fetch("/api/scenes");
    scenesList = await res.json();
    const options = ["default", ...scenesList.map(s => s.id)];
    sceneController = sceneController.options(options);
  } catch(e) {
    console.warn("Failed to fetch scenes", e);
  }
}

function loadScene(sceneId) {
  const isDefault = sceneId === "default";
  defaultSceneGroup.visible = isDefault;

  if (currentLoadedScene) {
    worldGroup.remove(currentLoadedScene);
    currentLoadedScene.traverse(child => {
      if (child.isMesh) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      }
    });
    currentLoadedScene = null;
  }

  if (isDefault) return;

  const sceneData = scenesList.find(s => s.id === sceneId);
  if (!sceneData) return;

  statusEl.textContent = `Loading ${sceneId}...`;
  statusEl.className = "ok";

  const basePath = `/assets/scenes/${sceneData.id}/`;
  const isObj = sceneData.model.endsWith('.obj');
  const isGlb = sceneData.model.endsWith('.glb') || sceneData.model.endsWith('.gltf');

  if (isObj) {
    if (sceneData.mtl && cfg.useMaterials) {
      const mtlLoader = new MTLLoader();
      mtlLoader.setPath(basePath);
      mtlLoader.setResourcePath(basePath);
      mtlLoader.load(sceneData.mtl, (materials) => {
        materials.preload();
        const objLoader = new OBJLoader();
        objLoader.setMaterials(materials);
        objLoader.setPath(basePath);
        objLoader.load(sceneData.model, (object) => {
          setupLoadedScene(object);
        });
      });
    } else {
      const objLoader = new OBJLoader();
      objLoader.setPath(basePath);
      objLoader.load(sceneData.model, (object) => {
        // Apply default material if material switch is off or no mtl exists
        const defaultMat = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.6, metalness: 0.1 });
        object.traverse(child => {
          if (child.isMesh) child.material = defaultMat;
        });
        setupLoadedScene(object);
      });
    }
  } else if (isGlb) {
    const gltfLoader = new GLTFLoader();
    gltfLoader.setPath(basePath);
    gltfLoader.load(sceneData.model, (gltf) => {
      const object = gltf.scene;
      if (!cfg.useMaterials) {
        const defaultMat = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 0.6, metalness: 0.1 });
        object.traverse(child => {
          if (child.isMesh) child.material = defaultMat;
        });
      }
      setupLoadedScene(object);
    });
  }
}

function setupLoadedScene(object) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  
  const maxDim = Math.max(size.x, size.y, size.z);
  const targetSize = 10;
  const scale = targetSize / maxDim;
  
  object.scale.set(scale, scale, scale);
  object.position.x = -center.x * scale;
  object.position.y = -center.y * scale + (size.y * scale) / 2;
  object.position.z = -center.z * scale - roomD / 4;

  object.traverse(child => {
    if(child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  worldGroup.add(object);
  currentLoadedScene = object;
  statusEl.textContent = `Loaded ${cfg.scene}`;
}

const fTracking = gui.addFolder("Tracking");
fTracking.add(cfg, "offsetX", -0.5, 0.5, 0.01).name("Offset X");
fTracking.add(cfg, "offsetY", -0.5, 0.5, 0.01).name("Offset Y");
fTracking.add(cfg, "smoothing", 0.02, 0.5, 0.01).name("Smoothing");
fTracking.add(cfg, "resetNeutral").name("Reset Neutral");

const fParallax = gui.addFolder("Parallax Settings");
fParallax.add(cfg, "sensX", 0.5, 15, 0.5).name("Sens X");
fParallax.add(cfg, "sensY", 0.5, 15, 0.5).name("Sens Y");
fParallax.add(cfg, "sensZ", 0.5, 10, 0.5).name("Sens Z");
fParallax.add(cfg, "baseDist", 2, 15, 0.5).name("Base Distance");

const fFrustum = gui.addFolder("Frustum Settings");
fFrustum.add(cfg, "frustumScreenWidth", 1, 30, 0.5).name("Screen Width");
fFrustum.add(cfg, "frustumScreenHeight", 1, 30, 0.5).name("Screen Height");
fFrustum.hide();

projController.onChange(val => {
  if (val === "parallax") {
    fParallax.show();
    fFrustum.hide();
    camera.projectionMatrix.makePerspective(50, innerWidth / innerHeight, 0.1, 100);
  } else {
    fParallax.hide();
    fFrustum.show();
  }
});

const fDebug = gui.addFolder("Debug");
fDebug.add(cfg, "showPip").name("Show PiP").onChange(updatePipVisibility);
fDebug.add(cfg, "showJson").name("Show JSON");

// ---------------------------------------------------------------------------
// Render loop
// ---------------------------------------------------------------------------
const lookTarget = new THREE.Vector3(0, roomH / 2 - 0.5, -roomD / 4);

function animate() {
  requestAnimationFrame(animate);

  // Apply world transformation
  worldGroup.position.set(cfg.scenePosX, cfg.scenePosY, cfg.scenePosZ);
  worldGroup.rotation.set(cfg.sceneRotX, cfg.sceneRotY, cfg.sceneRotZ);

  // Map face position to camera
  if (faceDetected) {
    const dx = (lastRawX - neutralX + cfg.offsetX);
    const dy = (lastRawY - neutralY + cfg.offsetY);
    const faceRatio = Math.max(lastRawZ, 0.05);

    if (cfg.projMode === "parallax") {
      const targetX = dx * cfg.sensX;
      const targetY = 1.5 - dy * cfg.sensY;
      const targetZ = cfg.baseDist * (neutralZ / faceRatio);

      camX += (targetX - camX) * cfg.smoothing;
      camY += (targetY - camY) * cfg.smoothing;
      camZ += (targetZ - camZ) * cfg.smoothing;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(lookTarget);
    } else {
      // Frustum Off-Axis Projection logic
      const targetX = dx * cfg.frustumScreenWidth; 
      const targetY = 1.5 - dy * cfg.frustumScreenHeight;
      const targetZ = cfg.baseDist * (neutralZ / faceRatio);

      camX += (targetX - camX) * cfg.smoothing;
      camY += (targetY - camY) * cfg.smoothing;
      camZ += (targetZ - camZ) * cfg.smoothing;

      camera.position.set(camX, camY, camZ);
      camera.rotation.set(0, 0, 0); // Straight gaze down the Z-axis

      const halfW = cfg.frustumScreenWidth / 2;
      const halfH = cfg.frustumScreenHeight / 2;
      const near = camera.near;
      const far = camera.far;
      const scale = near / Math.max(camZ, 0.1); 

      const left   = (-halfW - camX) * scale;
      const right  = ( halfW - camX) * scale;
      const bottom = (1.5 - halfH - camY) * scale;
      const top    = (1.5 + halfH - camY) * scale;

      camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far);
    }
  }

  updateJsonDisplay();
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
fetchScenes();
connectWs();
animate();
