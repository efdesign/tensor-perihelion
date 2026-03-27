import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// ---------------------------------------------------------------------------
// Config (exposed to lil-gui)
// ---------------------------------------------------------------------------
const cfg = {
  scene:        "none",
  projMode:     "frustum",

  lightType:    "hdr",
  enableShadows: true,
  envColor:     0x8a8f99,
  groundColor:  0x8a8f99,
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
  offsetZ:      0,
  modelSizeMeters: 0.1,
  autoFitCamera: true,
  cameraCenterY: 2.5,
  sensX:        6,
  sensY:        4,
  sensZ:        3,
  smoothing:    0.2,
  baseDist:     5,

  monitorWidthCm:     55.5,
  viewerDistCm:       50,
  frustumScreenWidth: 0.60,
  frustumScreenHeight:0.33,

  showPip:      true,
  showJson:     true,
  useMaterials: true,
  showFloor:    true,
  showGrid:     true,
  showMarker:   false,
  showFog:      true,
  trackerMode:  "mesh",
  enableClamp:  true,
  clampMinX:    -5,
  clampMaxX:     5,
  clampMinY:    -3,
  clampMaxY:     6,
  clampMinZ:     0.5,
  clampMaxZ:    30,
  matchEnvBg() {
    cfg.groundColor = cfg.envColor;
    if (window.groundColorCtrl) window.groundColorCtrl.updateDisplay();
    if (window.updateGroundColor) window.updateGroundColor();
  },
  copyToAssets: false,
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
scene.fog = new THREE.FogExp2(cfg.envColor, cfg.showFog ? 0.04 : 0);

// HDR Environment Generator
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const hdrEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.5, cfg.baseDist);

// --- Room ---
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const defaultSceneGroup = new THREE.Group();
scene.add(defaultSceneGroup);

const customFloorMat = new THREE.MeshStandardMaterial({ color: 0x8a8f99, roughness: 0.9, metalness: 0.05 });
const customFloor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), customFloorMat);
customFloor.rotation.x = -Math.PI / 2;
customFloor.receiveShadow = true;
customFloor.visible = cfg.showFloor;
scene.add(customFloor);

const customGrid = new THREE.GridHelper(50, 50, 0x222633, 0x181b24);
customGrid.position.y = 0.005;
customGrid.visible = cfg.showFloor;
scene.add(customGrid);

// --- Origin Marker ---
const originMarkerGroup = new THREE.Group();
const markerSphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true })
);
originMarkerGroup.add(markerSphere);
originMarkerGroup.add(new THREE.AxesHelper(2));
originMarkerGroup.visible = cfg.showMarker;
scene.add(originMarkerGroup);

const roomW = 10, roomH = 6, roomD = 12;
const wallMat  = new THREE.MeshStandardMaterial({ color: 0x1a1d25, roughness: 0.85, metalness: 0.1 });
const floorMat = new THREE.MeshStandardMaterial({ color: 0x8a8f99, roughness: 0.9, metalness: 0.05 });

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

const hdrShadowLight = new THREE.DirectionalLight(0xffffff, 1.0);
hdrShadowLight.position.set(0, 10, 0);
hdrShadowLight.target.position.set(0, 0, 0);
hdrShadowLight.castShadow = true;
hdrShadowLight.shadow.mapSize.set(2048, 2048);
hdrShadowLight.shadow.bias = -0.0005;
hdrShadowLight.shadow.camera.near = 0.1;
hdrShadowLight.shadow.camera.far = 30;
const d = 10;
hdrShadowLight.shadow.camera.left = -d;
hdrShadowLight.shadow.camera.right = d;
hdrShadowLight.shadow.camera.top = d;
hdrShadowLight.shadow.camera.bottom = -d;
scene.add(hdrShadowLight);
scene.add(hdrShadowLight.target);

// ------------- MEASUREMENT LABELS -------------
const labelsContainer = document.createElement('div');
labelsContainer.style.position = 'absolute';
labelsContainer.style.top = '0';
labelsContainer.style.left = '0';
labelsContainer.style.width = '100%';
labelsContainer.style.height = '100%';
labelsContainer.style.pointerEvents = 'none';
labelsContainer.style.overflow = 'hidden';
labelsContainer.style.zIndex = '100'; // above canvas
document.body.appendChild(labelsContainer);

window.gridLabel = document.createElement('div');
gridLabel.style.position = 'absolute';
gridLabel.style.background = 'rgba(0,0,0,0.6)';
gridLabel.style.color = '#fff';
gridLabel.style.padding = '2px 4px';
gridLabel.style.fontSize = '10px';
gridLabel.style.borderRadius = '2px';
gridLabel.style.border = '1px solid rgba(255,255,255,0.2)';
gridLabel.style.transform = 'translate(-50%, -50%)';
gridLabel.innerText = '1m';
gridLabel.style.display = 'none';
labelsContainer.appendChild(gridLabel);

window.objLabel = document.createElement('div');
objLabel.style.position = 'absolute';
objLabel.style.background = 'rgba(56,189,248,0.85)';
objLabel.style.color = '#fff';
objLabel.style.padding = '2px 6px';
objLabel.style.fontSize = '11px';
objLabel.style.fontWeight = 'bold';
objLabel.style.borderRadius = '3px';
objLabel.style.pointerEvents = 'none';
objLabel.style.transform = 'translate(-50%, -100%)';
objLabel.style.marginTop = '-8px';
objLabel.style.display = 'none';
objLabel.style.whiteSpace = 'nowrap';
labelsContainer.appendChild(objLabel);

function toScreenPosition(vector3, camera) {
    const v = vector3.clone();
    v.project(camera);
    const x = (v.x * .5 + .5) * innerWidth;
    const y = (v.y * -.5 + .5) * innerHeight;
    return { x, y, z: v.z };
}

// ---------------------------------------------------------------------------
// Camera tracking state
// ---------------------------------------------------------------------------
let lastRawX = 0.5, lastRawY = 0.5, lastRawZ = 0.2;
let neutralX = 0.5, neutralY = 0.5, neutralZ = 0.2;
let camX = 0, camY = 1.5, camZ = cfg.baseDist;
let faceDetected = false;
let lastTrackData = null;
let wsFramesReceived = 0;
let pendingNeutralReset = true;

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

        if (pendingNeutralReset) {
          cfg.resetNeutral();
          pendingNeutralReset = false;
        }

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
  const aspect = innerWidth / innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();

  const widthM = cfg.monitorWidthCm / 100;
  cfg.frustumScreenWidth = widthM;
  cfg.frustumScreenHeight = widthM / aspect;
}
window.addEventListener("resize", onResize);
onResize();

// ---------------------------------------------------------------------------
// lil-gui & Scene Loading
// ---------------------------------------------------------------------------
const gui = new lil.GUI({ title: "Controls" });

let baseDistCtrl = null;
let monitorWidthCtrl = null;
let viewerDistCtrl = null;
let cameraCenterYCtrl = null;

function applyModelSize() {
  if (!currentLoadedScene) return;

  const object = currentLoadedScene;
  const maxDim = object.userData.originalMaxDim || 10;
  const size = object.userData.size;
  const center = object.userData.center;
  
  const scale = cfg.modelSizeMeters / maxDim;
  
  object.scale.set(scale, scale, scale);
  object.position.x = -center.x * scale;
  object.position.y = -center.y * scale + (size.y * scale) / 2;
  object.position.z = -center.z * scale;

  if (cfg.autoFitCamera) {
    const idealDist = cfg.modelSizeMeters * 2.5; 
    cfg.baseDist = idealDist;
    cfg.cameraCenterY = cfg.modelSizeMeters / 2;
    // We intentionally don't auto-fit Frustum settings because them being strictly tied to the physical monitor is the only way to avoid stretching.
    
    if (baseDistCtrl) baseDistCtrl.updateDisplay();
    if (cameraCenterYCtrl) cameraCenterYCtrl.updateDisplay();
  }
}

function addReset(controller, resetValueOrFn) {
  const btn = document.createElement('button');
  btn.innerHTML = '↺';
  btn.title = 'Reset to default';
  btn.style.marginLeft = '2px';
  btn.style.padding = '0';
  btn.style.width = '14px';
  btn.style.cursor = 'pointer';
  btn.style.background = 'transparent';
  btn.style.border = 'none';
  btn.style.color = '#888';
  btn.style.fontSize = '11px';
  btn.style.display = 'flex';
  btn.style.alignItems = 'center';
  btn.style.justifyContent = 'center';
  btn.onmouseover = () => btn.style.color = '#fff';
  btn.onmouseout = () => btn.style.color = '#888';
  btn.onclick = () => {
    if (typeof resetValueOrFn === 'function') resetValueOrFn();
    else controller.setValue(resetValueOrFn);
  };
  
  const nameEl = controller.domElement.querySelector('.name');
  if (nameEl) {
    const text = nameEl.textContent;
    if (/\bX\b/.test(text) || text.includes('X (deg)')) nameEl.style.color = '#ff6b6b';
    if (/\bY\b/.test(text) || text.includes('Y (deg)')) nameEl.style.color = '#51cf66';
    if (/\bZ\b/.test(text) || text.includes('Z (deg)')) nameEl.style.color = '#339af0';
  }

  const widget = controller.domElement.querySelector('.widget');
  if (widget) {
    widget.appendChild(btn);
  } else {
    controller.domElement.appendChild(btn);
  }
  return controller;
}

let currentLoadedScene = null;
let scenesList = [];
let sceneController = null;

const projController = gui.add(cfg, "projMode", ["parallax", "frustum"]).name("Projection Mode");

const fScene = gui.addFolder("Scene");
sceneController = fScene.add(cfg, "scene", ["none", "default"]).name("Select Scene").onChange(val => {
  loadScene(val);
});
fScene.add(cfg, "copyToAssets").name("Copy Picked to Assets");
fScene.add({ openLocal: async () => {
  try {
    statusEl.textContent = "Waiting for file dialog...";
    const res = await fetch("/api/pick_file");
    const data = await res.json();
    if (data.error) {
      statusEl.textContent = data.error;
      return;
    }
    
    if (cfg.copyToAssets) {
      statusEl.textContent = "Copying files...";
      const importRes = await fetch("/api/import_scene", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: data.path })
      });
      const importData = await importRes.json();
      if (importData.success) {
        await fetchScenes();
        sceneController = sceneController.options(["none", "default", ...scenesList.map(s => s.id)]);
        sceneController.setValue(importData.scene_id);
      }
    } else {
      const fakeId = "local:" + data.filename;
      let safeFolder = data.folder.replace(/\\/g, '/');
      const tempEntry = {
        id: fakeId, model: data.filename, mtl: data.mtl, folder: data.folder, basePath: `/api/local_file/${safeFolder}/`
      };
      
      let existingIdx = scenesList.findIndex(s => s.id === fakeId);
      if (existingIdx >= 0) scenesList[existingIdx] = tempEntry;
      else scenesList.push(tempEntry);
      
      const opts = ["none", "default", ...scenesList.map(s => s.id)];
      sceneController = sceneController.options(opts);
      sceneController.setValue(fakeId);
    }
  } catch(e) {
    statusEl.textContent = "Local load failed";
    console.error(e);
  }
}}, "openLocal").name("Open Local Model");

fScene.add(cfg, "useMaterials").name("Use Materials").onChange(() => {
  if (cfg.scene !== "default" && cfg.scene !== "none") loadScene(cfg.scene);
});
fScene.add(cfg, "showFloor").name("Show Floor").onChange(val => {
  customFloor.visible = val;
});
fScene.add(cfg, "showGrid").name("Show Grid").onChange(val => {
  customGrid.visible = val;
  grid.visible = val;
  if (!val) {
    if (window.gridLabel) window.gridLabel.style.display = 'none';
    if (window.objLabel) window.objLabel.style.display = 'none';
  }
});
fScene.add(cfg, "showMarker").name("Show Origin Marker").onChange(val => {
  originMarkerGroup.visible = val;
});
fScene.add(cfg, "showFog").name("Show Fog").onChange(val => {
  scene.fog.density = val ? 0.04 : 0;
});
fScene.add(cfg, "modelSizeMeters", 0.01, 100, 0.01).name("Model Size (m)").onChange(applyModelSize);
fScene.add(cfg, "autoFitCamera").name("Auto-Fit Camera").onChange(val => { if(val) applyModelSize(); });
cameraCenterYCtrl = addReset(fScene.add(cfg, "cameraCenterY", -10, 20, 0.1).name("Camera Center Y"), 1.0);
addReset(fScene.add(cfg, "scenePosX", -20, 20, 0.1).name("Position X").listen(), 0);
addReset(fScene.add(cfg, "scenePosY", -20, 20, 0.1).name("Position Y").listen(), 0);
addReset(fScene.add(cfg, "scenePosZ", -20, 20, 0.1).name("Position Z").listen(), 0);
addReset(fScene.add(cfg, "sceneRotX", -180, 180, 1).name("Rotate X (deg)").listen(), 0);
addReset(fScene.add(cfg, "sceneRotY", -180, 180, 1).name("Rotate Y (deg)").listen(), 0);
addReset(fScene.add(cfg, "sceneRotZ", -180, 180, 1).name("Rotate Z (deg)").listen(), 0);

const fLight = gui.addFolder("Lighting");
fLight.addColor(cfg, "envColor").name("Env Color").onChange(val => {
  scene.background.set(val);
  scene.fog.color.set(val);
});

window.groundColorCtrl = fLight.addColor(cfg, "groundColor").name("Ground Color").onChange(val => {
  if (window.updateGroundColor) window.updateGroundColor();
});
fLight.add(cfg, "matchEnvBg").name("Match Env Color");

window.updateGroundColor = function() {
  customFloorMat.color.setHex(cfg.groundColor);
  floorMat.color.setHex(cfg.groundColor);
};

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

fLight.add(cfg, "enableShadows").name("Enable Shadows").onChange(updateShadows);

function updateShadows() {
  const s = cfg.enableShadows;
  renderer.shadowMap.enabled = s;
  pointLight.castShadow = s;
  spotLight.castShadow = s;
  hdrShadowLight.castShadow = s;
  
  scene.traverse(child => {
    if (child.isMesh && child.material) {
      child.material.needsUpdate = true;
    }
  });
}

function updateLightType(val) {
  if (val === "point") {
    cPointColor.show();
    cPointInt.show();
    cHdrInt.hide();
    scene.environment = null;
    pointLight.visible = true;
    spotLight.visible = true;
    hdrShadowLight.visible = false;
  } else {
    cPointColor.hide();
    cPointInt.hide();
    cHdrInt.show();
    scene.environment = hdrEnv;
    scene.environmentIntensity = cfg.hdrInt;
    pointLight.visible = false;
    spotLight.visible = false;
    hdrShadowLight.visible = true;
  }
  updateShadows();
}
updateLightType(cfg.lightType);

async function fetchScenes() {
  try {
    const res = await fetch("/api/scenes");
    scenesList = await res.json();
    const options = ["none", "default", ...scenesList.map(s => s.id)];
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

  if (sceneId === "none" || isDefault) {
    pendingNeutralReset = true;
    return;
  }

  const sceneData = scenesList.find(s => s.id === sceneId);
  if (!sceneData) return;

  statusEl.textContent = `Loading ${sceneData.model}...`;
  statusEl.className = "ok";

  const basePath = sceneData.basePath;
  const isObj = sceneData.model.toLowerCase().endsWith('.obj');
  const isGlb = sceneData.model.toLowerCase().endsWith('.glb') || sceneData.model.toLowerCase().endsWith('.gltf');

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
  object.userData.size = box.getSize(new THREE.Vector3());
  object.userData.center = box.getCenter(new THREE.Vector3());
  object.userData.originalMaxDim = Math.max(object.userData.size.x, object.userData.size.y, object.userData.size.z);

  object.traverse(child => {
    if(child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  worldGroup.add(object);
  currentLoadedScene = object;
  statusEl.textContent = `Loaded ${cfg.scene}`;
  
  applyModelSize();
  
  // Schedule a neutral pose reset as soon as tracking mapping resumes
  pendingNeutralReset = true;
}

const fTracking = gui.addFolder("Tracking");
addReset(fTracking.add(cfg, "offsetX", -0.5, 0.5, 0.01).name("Offset X"), 0);
addReset(fTracking.add(cfg, "offsetY", -0.5, 0.5, 0.01).name("Offset Y"), 0);
addReset(fTracking.add(cfg, "offsetZ", -0.5, 0.5, 0.01).name("Offset Z"), 0);
addReset(fTracking.add(cfg, "smoothing", 0.02, 0.5, 0.01).name("Smoothing"), 0.2);
fTracking.add(cfg, "resetNeutral").name("Reset Neutral");

const fClamping = gui.addFolder("Value Clamping");
fClamping.add(cfg, "enableClamp").name("Enable Clamping");
addReset(fClamping.add(cfg, "clampMinX", -20, 0, 0.1).name("Min X"), -5);
addReset(fClamping.add(cfg, "clampMaxX", 0, 20, 0.1).name("Max X"), 5);
addReset(fClamping.add(cfg, "clampMinY", -10, 0, 0.1).name("Min Y"), -3);
addReset(fClamping.add(cfg, "clampMaxY", 0, 20, 0.1).name("Max Y"), 6);
addReset(fClamping.add(cfg, "clampMinZ", 0.1, 5, 0.1).name("Min Z"), 0.5);
addReset(fClamping.add(cfg, "clampMaxZ", 5, 100, 0.5).name("Max Z"), 30);

const fParallax = gui.addFolder("Parallax Settings");
addReset(fParallax.add(cfg, "sensX", 0.5, 15, 0.5).name("Sens X"), 6);
addReset(fParallax.add(cfg, "sensY", 0.5, 15, 0.5).name("Sens Y"), 4);
addReset(fParallax.add(cfg, "sensZ", 0.5, 10, 0.5).name("Sens Z"), 3);
baseDistCtrl = addReset(fParallax.add(cfg, "baseDist", 0.01, 50, 0.01).name("Base Distance"), 5);

const fFrustum = gui.addFolder("Frustum Physical Setup");
monitorWidthCtrl = addReset(fFrustum.add(cfg, "monitorWidthCm", 10, 200, 0.1).name("Monitor Width (cm)").onChange(onResize), 55.5);
viewerDistCtrl = addReset(fFrustum.add(cfg, "viewerDistCm", 10, 200, 0.1).name("Viewer Dist (cm)"), 50);

fFrustum.add({ globalReset: () => {
  cfg.monitorWidthCm = 55.5;
  cfg.viewerDistCm = 50;
  if (monitorWidthCtrl) monitorWidthCtrl.updateDisplay();
  if (viewerDistCtrl) viewerDistCtrl.updateDisplay();
  onResize();
}}, 'globalReset').name('Global Reset');

function updateProjMode(val) {
  if (val === "parallax") {
    fParallax.show();
    fFrustum.hide();
    camera.fov = 50;
    camera.aspect = innerWidth / innerHeight;
    camera.near = 0.1;
    camera.far = 100;
    camera.updateProjectionMatrix();
  } else {
    fParallax.hide();
    fFrustum.show();
  }
}
projController.onChange(val => updateProjMode(val));
updateProjMode(cfg.projMode);

const fDebug = gui.addFolder("Debug");
fDebug.add(cfg, "showPip").name("Show PiP").onChange(updatePipVisibility);
fDebug.add(cfg, "showJson").name("Show JSON");
fDebug.add(cfg, "trackerMode", ["detector", "mesh"]).name("Tracker").onChange(async (val) => {
  try {
    const res = await fetch("/api/tracker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: val }),
    });
    const json = await res.json();
    console.log("[Tracker] switched to:", json.mode);
    pendingNeutralReset = true;
  } catch (e) {
    console.error("[Tracker] switch failed:", e);
  }
});

// ---------------------------------------------------------------------------
// Mouse Interaction (Click & Drag to Rotate Y)
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let isDraggingModel = false;
let previousMouseX = 0;

const selectionBox = new THREE.BoxHelper(worldGroup, 0x38bdf8); // Light blue
selectionBox.visible = false;
scene.add(selectionBox);

canvas.addEventListener("mousedown", (e) => {
  if (!currentLoadedScene) return;

  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  // Force latest matrix calculations since mousedown fires asynchronously to the render loop
  camera.updateMatrixWorld();
  worldGroup.updateMatrixWorld(true);

  raycaster.setFromCamera(mouse, camera);

  let hit = false;
  const intersects = raycaster.intersectObject(worldGroup, true);
  if (intersects.length > 0) {
    hit = true;
  } else {
    // Fast fallback: if the ray simply intersects the object's overarching bounding box, count it as a hit
    // This perfectly resolves issues clicking thin skeletal meshes, lines, or points.
    const worldBox = new THREE.Box3().setFromObject(worldGroup);
    if (raycaster.ray.intersectsBox(worldBox)) {
      hit = true;
    }
  }

  if (hit) {
    selectionBox.setFromObject(currentLoadedScene);
    selectionBox.visible = true;
    isDraggingModel = true;
    previousMouseX = e.clientX;
  } else {
    selectionBox.visible = false;
  }
});

canvas.addEventListener("mousemove", (e) => {
  if (!isDraggingModel) return;
  const deltaX = e.clientX - previousMouseX;
  previousMouseX = e.clientX;

  cfg.sceneRotY += deltaX * 0.5;
  if (cfg.sceneRotY > 180) cfg.sceneRotY -= 360;
  if (cfg.sceneRotY < -180) cfg.sceneRotY += 360;
});

const endDrag = () => { isDraggingModel = false; };
canvas.addEventListener("mouseup", endDrag);
canvas.addEventListener("mouseleave", endDrag);

// ---------------------------------------------------------------------------
// Render loop
// ---------------------------------------------------------------------------
const lookTarget = new THREE.Vector3(0, roomH / 2 - 0.5, -roomD / 4);

function animate() {
  requestAnimationFrame(animate);

  if (selectionBox.visible) selectionBox.update();

  // Apply world transformation
  worldGroup.position.set(cfg.scenePosX, cfg.scenePosY, cfg.scenePosZ);
  worldGroup.rotation.set(
    THREE.MathUtils.degToRad(cfg.sceneRotX),
    THREE.MathUtils.degToRad(cfg.sceneRotY),
    THREE.MathUtils.degToRad(cfg.sceneRotZ)
  );

  // Map face position to camera
  if (faceDetected) {
    const dx = (lastRawX - neutralX + cfg.offsetX);
    const dy = (lastRawY - neutralY + cfg.offsetY);
    const modifiedRawZ = lastRawZ + cfg.offsetZ;
    const faceRatio = Math.max(modifiedRawZ, 0.05);

    if (cfg.projMode === "parallax") {
      const targetX = dx * cfg.sensX;
      const targetY = cfg.cameraCenterY - dy * cfg.sensY;
      const targetZ = cfg.baseDist * (neutralZ / faceRatio);

      camX += (targetX - camX) * cfg.smoothing;
      camY += (targetY - camY) * cfg.smoothing;
      camZ += (targetZ - camZ) * cfg.smoothing;

      if (cfg.enableClamp) {
        camX = Math.max(cfg.clampMinX, Math.min(cfg.clampMaxX, camX));
        camY = Math.max(cfg.clampMinY, Math.min(cfg.clampMaxY, camY));
        camZ = Math.max(cfg.clampMinZ, Math.min(cfg.clampMaxZ, camZ));
      }

      camera.position.set(camX, camY, camZ);
      lookTarget.set(0, cfg.cameraCenterY, 0);
      camera.lookAt(lookTarget);
    } else {
      // Frustum Off-Axis Projection logic
      const targetX = dx * cfg.frustumScreenWidth; 
      const targetY = cfg.cameraCenterY - dy * cfg.frustumScreenHeight;
      const targetZ = (cfg.viewerDistCm / 100) * (neutralZ / faceRatio);

      camX += (targetX - camX) * cfg.smoothing;
      camY += (targetY - camY) * cfg.smoothing;
      camZ += (targetZ - camZ) * cfg.smoothing;

      if (cfg.enableClamp) {
        camX = Math.max(cfg.clampMinX, Math.min(cfg.clampMaxX, camX));
        camY = Math.max(cfg.clampMinY, Math.min(cfg.clampMaxY, camY));
        camZ = Math.max(cfg.clampMinZ, Math.min(cfg.clampMaxZ, camZ));
      }

      camera.position.set(camX, camY, camZ);
      camera.rotation.set(0, 0, 0); // Straight gaze down the Z-axis

      const halfW = cfg.frustumScreenWidth / 2;
      const halfH = cfg.frustumScreenHeight / 2;
      const near = camera.near;
      const far = camera.far;
      const scale = near / Math.max(camZ, 0.1); 

      const left   = (-halfW - camX) * scale;
      const right  = ( halfW - camX) * scale;
      const bottom = (cfg.cameraCenterY - halfH - camY) * scale;
      const top    = (cfg.cameraCenterY + halfH - camY) * scale;

      camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }

  updateJsonDisplay();

  // Overlay Labels Hook
  if (cfg.showGrid && cfg.scene !== "none") {
      const p1 = toScreenPosition(new THREE.Vector3(0.5, 0, 0.5), camera);
      if (p1.z < 1.0 && p1.z > -1.0) {
          gridLabel.style.display = 'block';
          gridLabel.style.left = p1.x + 'px';
          gridLabel.style.top = p1.y + 'px';
      } else {
          gridLabel.style.display = 'none';
      }

      if (currentLoadedScene) {
          const worldBox = new THREE.Box3().setFromObject(worldGroup);
          const size = worldBox.getSize(new THREE.Vector3());
          objLabel.innerText = `W: ${size.x.toFixed(2)}m \u00d7 H: ${size.y.toFixed(2)}m \u00d7 D: ${size.z.toFixed(2)}m`;
          
          const topCenter = new THREE.Vector3(
              (worldBox.min.x + worldBox.max.x) / 2,
              worldBox.max.y,
              (worldBox.min.z + worldBox.max.z) / 2
          );
          
          const p2 = toScreenPosition(topCenter, camera);
          if (p2.z < 1.0 && p2.z > -1.0) {
              objLabel.style.display = 'block';
              objLabel.style.left = p2.x + 'px';
              objLabel.style.top = p2.y + 'px';
          } else {
              objLabel.style.display = 'none';
          }
      } else {
          objLabel.style.display = 'none';
      }
  } else {
      gridLabel.style.display = 'none';
      objLabel.style.display = 'none';
  }

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
fetchScenes();
connectWs();
animate();
