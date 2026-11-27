import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const host = document.getElementById("three-room-view");
const key = document.getElementById("furniture-key");
const caption = document.getElementById("plan-caption");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#eef1e9");
scene.fog = new THREE.Fog("#eef1e9", 30, 90);

let renderer;
let camera;
let controls;
let model = null;
let lastPlan = null;
let defaultCamera = null;

const materials = {
  oak: new THREE.MeshStandardMaterial({ color: "#c49a6c", roughness: 0.78 }),
  oakLight: new THREE.MeshStandardMaterial({ color: "#dfc59d", roughness: 0.82 }),
  cream: new THREE.MeshStandardMaterial({ color: "#f1eee5", roughness: 0.88 }),
  wall: new THREE.MeshStandardMaterial({ color: "#f3f1e9", roughness: 0.9 }),
  wallSide: new THREE.MeshStandardMaterial({ color: "#d7e1d7", roughness: 0.9 }),
  sage: new THREE.MeshStandardMaterial({ color: "#6f9884", roughness: 0.74 }),
  sageLight: new THREE.MeshStandardMaterial({ color: "#a9c3b0", roughness: 0.75 }),
  blue: new THREE.MeshStandardMaterial({ color: "#8098a2", roughness: 0.72 }),
  woodDark: new THREE.MeshStandardMaterial({ color: "#765b43", roughness: 0.78 }),
  metal: new THREE.MeshStandardMaterial({ color: "#aab7b4", metalness: 0.55, roughness: 0.32 }),
  glass: new THREE.MeshStandardMaterial({ color: "#a7c8c5", transparent: true, opacity: 0.46, roughness: 0.16 }),
  tile: new THREE.MeshStandardMaterial({ color: "#d8ded5", roughness: 0.58 }),
  dark: new THREE.MeshStandardMaterial({ color: "#344b43", roughness: 0.55 }),
};

function box(parent, width, height, depth, x, y, z, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function roundedBox(parent, width, height, depth, x, y, z, material, radius = 0.08) {
  const mesh = box(parent, width, height, depth, x, y, z, material);
  mesh.geometry.dispose();
  mesh.geometry = new THREE.BoxGeometry(width, height, depth);
  mesh.userData.cornerHint = radius;
  return mesh;
}

function textSprite(text, width = 2.25) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(255,254,250,0.94)";
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 112, 22);
  ctx.fill();
  ctx.fillStyle = "#234a3c";
  ctx.font = "600 42px 'DM Sans', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 23), 256, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(width, width * 0.25, 1);
  return sprite;
}

function furnitureFor(room) {
  const name = room.toLowerCase();
  if (/bed|master|guest/.test(name)) return ["Bed", "Wardrobe", "Dressing table", "Bedside table"];
  if (/living|lounge|family|drawing/.test(name)) return ["Sofa", "Coffee table", "TV unit"];
  if (/kitchen/.test(name)) return ["Counter", "Sink", "Stove", "Fridge"];
  if (/bath|toilet|wash/.test(name)) return ["Shower", "Washbasin", "Toilet"];
  if (/dining/.test(name)) return ["Dining table", "Chairs", "Storage"];
  if (/study|office/.test(name)) return ["Desk", "Chair", "Bookcase"];
  return ["Storage", "Table", "Seating"];
}

function addBedroom(parent, x, z, rw, rd, s) {
  const bedX = x - rw * 0.13;
  const bedZ = z + rd * 0.08;
  box(parent, 1.58*s, 0.24*s, 2.05*s, bedX, 0.22*s, bedZ, materials.woodDark);
  box(parent, 1.48*s, 0.22*s, 1.92*s, bedX, 0.44*s, bedZ + 0.03*s, materials.cream);
  box(parent, 1.5*s, 0.12*s, 0.82*s, bedX, 0.58*s, bedZ + 0.47*s, materials.sageLight);
  box(parent, 1.64*s, 1.0*s, 0.12*s, bedX, 0.6*s, bedZ - 1.06*s, materials.woodDark);
  [-0.42, 0.42].forEach((offset) => box(parent, 0.46*s, 0.13*s, 0.3*s, bedX + offset*s, 0.64*s, bedZ - 0.72*s, materials.cream));
  const wardrobeX = x + rw * 0.34;
  box(parent, 0.6*s, 1.95*s, 1.25*s, wardrobeX, 1.0*s, z - rd * 0.22, materials.oak);
  box(parent, 0.035*s, 1.3*s, 0.035*s, wardrobeX - 0.12*s, 1.0*s, z - rd * 0.22 + 0.64*s, materials.metal);
  box(parent, 0.035*s, 1.3*s, 0.035*s, wardrobeX + 0.12*s, 1.0*s, z - rd * 0.22 + 0.64*s, materials.metal);
  const dresserX = x - rw * 0.35;
  box(parent, 0.95*s, 0.8*s, 0.42*s, dresserX, 0.42*s, z - rd * 0.18, materials.oakLight);
  box(parent, 0.78*s, 0.78*s, 0.06*s, dresserX, 1.15*s, z - rd * 0.18 - 0.23*s, materials.metal);
  box(parent, 0.54*s, 0.12*s, 0.45*s, bedX + 1.04*s, 0.28*s, bedZ - 0.62*s, materials.woodDark);
}

function addLivingRoom(parent, x, z, rw, rd, s) {
  const sofaX = x - rw * 0.16;
  const sofaZ = z + rd * 0.26;
  box(parent, 2.18*s, 0.32*s, 0.78*s, sofaX, 0.34*s, sofaZ, materials.sage);
  box(parent, 2.18*s, 0.78*s, 0.22*s, sofaX, 0.7*s, sofaZ + 0.28*s, materials.sage);
  [-0.75, 0, 0.75].forEach((o) => box(parent, 0.66*s, 0.17*s, 0.62*s, sofaX + o*s, 0.58*s, sofaZ - 0.06*s, materials.sageLight));
  [-1.0, 1.0].forEach((o) => box(parent, 0.18*s, 0.56*s, 0.82*s, sofaX + o*s, 0.55*s, sofaZ, materials.sage));
  box(parent, 1.05*s, 0.16*s, 0.68*s, x + rw*0.12, 0.36*s, z - rd*0.02, materials.oakLight);
  [x - rw*0.1, x + rw*0.1].forEach((tx) => box(parent, 1.65*s, 0.48*s, 0.14*s, tx, 1.35*s, z - rd*0.39, materials.dark));
  box(parent, 2.15*s, 0.3*s, 0.48*s, x, 0.22*s, z - rd*0.39, materials.oak);
}

function addKitchen(parent, x, z, rw, rd, s) {
  const backZ = z - rd*0.32;
  box(parent, Math.min(2.5, rw*0.72)*s, 0.78*s, 0.62*s, x - rw*0.1, 0.42*s, backZ, materials.oakLight);
  box(parent, Math.min(2.6, rw*0.74)*s, 0.12*s, 0.68*s, x - rw*0.1, 0.86*s, backZ, materials.cream);
  [-0.55, 0.35].forEach((o) => box(parent, 0.035*s, 0.5*s, 0.02*s, x - rw*0.1 + o*s, 0.4*s, backZ + 0.32*s, materials.woodDark));
  box(parent, 0.62*s, 0.035*s, 0.4*s, x - rw*0.15, 0.94*s, backZ, materials.metal);
  [x + rw*0.04, x + rw*0.18].forEach((bx) => cylinder(parent, 0.095*s, 0.095*s, 0.035*s, bx, 0.95*s, backZ - 0.08*s, materials.dark));
  box(parent, 0.72*s, 1.88*s, 0.68*s, x + rw*0.32, 0.96*s, z + rd*0.06, materials.cream);
  box(parent, 0.035*s, 0.52*s, 0.04*s, x + rw*0.32, 1.25*s, z + rd*0.4, materials.metal);
}

function addBathroom(parent, x, z, rw, rd, s) {
  const showerX = x + rw*0.28;
  box(parent, 1.05*s, 0.12*s, 1.1*s, showerX, 0.13*s, z - rd*0.25, materials.tile);
  box(parent, 0.035*s, 1.65*s, 1.1*s, showerX - 0.53*s, 0.88*s, z - rd*0.25, materials.glass);
  box(parent, 0.035*s, 1.65*s, 1.1*s, showerX + 0.53*s, 0.88*s, z - rd*0.25, materials.glass);
  cylinder(parent, 0.2*s, 0.24*s, 0.36*s, x + rw*0.25, 0.3*s, z + rd*0.2, materials.cream);
  box(parent, 0.46*s, 0.28*s, 0.38*s, x + rw*0.25, 0.66*s, z + rd*0.2, materials.cream);
  box(parent, 0.78*s, 0.72*s, 0.48*s, x - rw*0.28, 0.38*s, z - rd*0.24, materials.oakLight);
  cylinder(parent, 0.25*s, 0.25*s, 0.1*s, x - rw*0.28, 0.78*s, z - rd*0.24, materials.cream);
  cylinder(parent, 0.025*s, 0.025*s, 0.3*s, x - rw*0.28, 0.95*s, z - rd*0.24, materials.metal);
}

function addDining(parent, x, z, rw, rd, s) {
  box(parent, 1.55*s, 0.13*s, 1.08*s, x, 0.82*s, z, materials.oak);
  [[-0.86,-0.52],[0.86,-0.52],[-0.86,0.52],[0.86,0.52]].forEach(([dx,dz]) => {
    box(parent, 0.55*s, 0.12*s, 0.52*s, x+dx*s, 0.52*s, z+dz*s, materials.sage);
    box(parent, 0.48*s, 0.56*s, 0.1*s, x+dx*s, 0.82*s, z+dz*s+0.2*s, materials.sage);
  });
}

function addStudy(parent, x, z, rw, rd, s) {
  box(parent, Math.min(1.65,rw*0.55)*s, 0.14*s, 0.72*s, x, 0.82*s, z-rd*0.25, materials.oak);
  box(parent, 0.9*s, 0.62*s, 0.1*s, x+rw*0.28, 0.72*s, z-rd*0.34, materials.oakLight);
  box(parent, 0.48*s, 0.12*s, 0.48*s, x, 0.48*s, z+rd*0.14, materials.sage);
  box(parent, 0.4*s, 0.66*s, 0.09*s, x, 0.82*s, z+rd*0.38, materials.sage);
}

function addGeneric(parent, x, z, rw, rd, s) {
  box(parent, 1.0*s, 0.72*s, 0.42*s, x-rw*0.27, 0.38*s, z-rd*0.22, materials.oak);
  box(parent, 1.15*s, 0.14*s, 0.72*s, x+rw*0.13, 0.8*s, z-rd*0.15, materials.oakLight);
  box(parent, 0.48*s, 0.12*s, 0.48*s, x+rw*0.13, 0.48*s, z+rd*0.13, materials.sage);
}

function cleanModel() {
  if (!model) return;
  scene.remove(model);
  model.traverse((item) => {
    if (item.geometry) item.geometry.dispose();
    if (item.material && !Object.values(materials).includes(item.material)) {
      if (item.material.map) item.material.map.dispose();
      item.material.dispose();
    }
  });
  model = null;
}

function buildModel(plan) {
  cleanModel();
  model = new THREE.Group();
  const rooms = plan.rooms.length ? plan.rooms : ["Living room"];
  const columns = rooms.length === 1 ? 1 : 2;
  const rows = Math.ceil(rooms.length / columns);
  const width = Math.max(plan.houseWidth, 2.8);
  const depth = Math.max(plan.houseDepth, 3.2);
  const roomW = width / columns;
  const roomD = depth / rows;
  const roomFloorMats = [materials.oakLight, materials.cream, materials.oakLight, materials.tile];

  box(model, width+0.42, 0.18, depth+0.42, 0, -0.2, 0, materials.woodDark);
  rooms.forEach((room, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = -width/2 + roomW*(col+0.5);
    const z = -depth/2 + roomD*(row+0.5);
    const lower = room.toLowerCase();
    const floorMat = /bath|toilet|wash|kitchen/.test(lower) ? materials.tile : roomFloorMats[index % roomFloorMats.length];
    box(model, roomW-0.05, 0.08, roomD-0.05, x, -0.06, z, floorMat, false);
    const s = Math.max(0.42, Math.min(1, roomW/4.3, roomD/4.8));
    if (/bed|master|guest/.test(lower)) addBedroom(model,x,z,roomW,roomD,s);
    else if (/living|lounge|family|drawing/.test(lower)) addLivingRoom(model,x,z,roomW,roomD,s);
    else if (/kitchen/.test(lower)) addKitchen(model,x,z,roomW,roomD,s);
    else if (/bath|toilet|wash/.test(lower)) addBathroom(model,x,z,roomW,roomD,s);
    else if (/dining/.test(lower)) addDining(model,x,z,roomW,roomD,s);
    else if (/study|office/.test(lower)) addStudy(model,x,z,roomW,roomD,s);
    else addGeneric(model,x,z,roomW,roomD,s);
    const label = textSprite(room, Math.min(2.8, roomW*0.76));
    label.position.set(x, 2.0, z);
    model.add(label);
  });

  const wallH = 1.45;
  box(model, 0.14, wallH, depth+0.18, -width/2, wallH/2, 0, materials.wallSide);
  box(model, 0.14, wallH, depth+0.18, width/2, wallH/2, 0, materials.wallSide);
  box(model, width+0.14, wallH, 0.14, 0, wallH/2, -depth/2, materials.wall);
  const door = Math.min(1.25, width*0.3);
  box(model, (width-door)/2, 0.85, 0.14, -(width+door)/4, 0.425, depth/2, materials.wall);
  box(model, (width-door)/2, 0.85, 0.14, (width+door)/4, 0.425, depth/2, materials.wall);
  box(model, width*0.48, 0.12, 0.8, 0, -0.02, depth/2+0.48, materials.oakLight, false);
  for (let col = 1; col < columns; col++) box(model, 0.1, 0.92, depth, -width/2+roomW*col, 0.46, 0, materials.wallSide);
  for (let row = 1; row < rows; row++) box(model, width, 0.92, 0.1, 0, 0.46, -depth/2+roomD*row, materials.wallSide);

  const entry = textSprite("FRONT ENTRY", 1.8);
  entry.position.set(0, 0.45, depth/2+1.05);
  model.add(entry);
  scene.add(model);
  fitCamera(width, depth);
  updateFurnitureKey(rooms);
  caption.textContent = `${rooms.length} rooms · interactive furnished 3D concept · front entrance shown · one floor at a time`;
}

function fitCamera(width, depth) {
  const span = Math.max(width, depth, 5);
  const target = new THREE.Vector3(0, 0.75, 0);
  controls.target.copy(target);
  camera.position.set(width*0.9 + span*0.34, span*0.9, depth*1.1 + span*0.45);
  camera.lookAt(target);
  defaultCamera = { position: camera.position.clone(), target: target.clone() };
  controls.minDistance = span*0.6;
  controls.maxDistance = span*3.5;
  controls.update();
}

function updateFurnitureKey(rooms) {
  key.replaceChildren();
  rooms.forEach((room) => {
    const article = document.createElement("article");
    const title = document.createElement("strong");
    const list = document.createElement("span");
    title.textContent = room;
    list.textContent = furnitureFor(room).join(" · ");
    article.append(title, list);
    key.append(article);
  });
}

function start(plan) {
  lastPlan = plan;
  buildModel(plan);
}

try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.replaceChildren(renderer.domElement);
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 250);
  scene.add(new THREE.HemisphereLight("#fffdf7", "#7a8e80", 2.2));
  const sun = new THREE.DirectionalLight("#fff7e8", 3.1);
  sun.position.set(-8, 15, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#d3e8ef", 1.15);
  fill.position.set(9, 8, -7);
  scene.add(fill);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI*0.48;
  controls.enablePan = false;
  controls.target.set(0,0.75,0);

  const resize = () => {
    const width = host.clientWidth || 640;
    const height = host.clientHeight || 460;
    renderer.setSize(width, height, false);
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    if (lastPlan) controls.update();
  };
  new ResizeObserver(resize).observe(host);
  resize();
  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  window.addEventListener("bhoomi:plan", (event) => start(event.detail));
  document.getElementById("reset-3d").addEventListener("click", () => {
    if (!lastPlan) return;
    fitCamera(Math.max(lastPlan.houseWidth, 2.8), Math.max(lastPlan.houseDepth, 3.2));
  });
  document.getElementById("top-view").addEventListener("click", () => {
    if (!lastPlan) return;
    const span = Math.max(lastPlan.houseWidth, lastPlan.houseDepth, 5);
    controls.target.set(0,0,0);
    camera.position.set(0, span*2.3, 0.001);
    camera.lookAt(0,0,0);
    controls.update();
  });
  const initialRooms = document.getElementById("rooms").value.split(",").map((n) => n.trim()).filter(Boolean);
  start({
    plotWidth: Number(document.getElementById("plot-width").value),
    plotDepth: Number(document.getElementById("plot-depth").value),
    houseWidth: Number(document.getElementById("house-width").value),
    houseDepth: Number(document.getElementById("house-depth").value),
    floors: Number(document.getElementById("floors").value),
    rooms: initialRooms,
  });
} catch (error) {
  host.innerHTML = '<p class="viewer-fallback">3D view could not start in this browser. Try refreshing or opening the 2D SVG plan.</p>';
  const plan = document.getElementById("plan-svg");
  plan.hidden = false;
  console.error("3D room view could not start", error);
}
