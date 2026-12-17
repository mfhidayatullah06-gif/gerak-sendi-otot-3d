import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ================= 1. SETUP SCENE, CAMERA & RENDERER =================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(-0.2, 0.65, 9.8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(-0.15, 0.55, 0);

// Grid lantai halus
const gridHelper = new THREE.GridHelper(12, 24, 0x1e3a5f, 0x0f213a);
gridHelper.position.y = -2.22;
scene.add(gridHelper);

// Pencahayaan studio
const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 1.05);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
keyLight.position.set(4.5, 7.5, 6.5);
keyLight.castShadow = true;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
rimLight.position.set(-5, 3.5, -5);
scene.add(rimLight);

// ================= 2. MATERIAL RANGKA, OTOT & TITIK SENDI =================
const boneMat = new THREE.MeshStandardMaterial({
  color: 0xefe5d1,
  roughness: 0.4,
  metalness: 0.04
});

const muscleMat = new THREE.MeshStandardMaterial({
  color: 0xdc2626,
  roughness: 0.44,
  metalness: 0.03
});

const jointDotMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.45,
  roughness: 0.25
});

// ================= 3. GRUP RANGKA, OTOT & PENANDA SENDI =================
const skeletonGroup = new THREE.Group();
const musclesGroup = new THREE.Group();
const markersGroup = new THREE.Group();
const clickableMeshes = [];

scene.add(skeletonGroup);
scene.add(musclesGroup);
scene.add(markersGroup);

function addClickable(mesh, topicKey) {
  mesh.userData.topicKey = topicKey;
  clickableMeshes.push(mesh);
  return mesh;
}

function createLongBone(length, rTop, rMid, rBot, topicKey, parent = skeletonGroup) {
  const group = new THREE.Group();
  const half = length * 0.5;
  const pts = [
    new THREE.Vector2(0.001, -half),
    new THREE.Vector2(rBot * 0.85, -half * 0.92),
    new THREE.Vector2(rBot * 1.15, -half * 0.82),
    new THREE.Vector2(rMid, -half * 0.55),
    new THREE.Vector2(rMid * 0.88, 0),
    new THREE.Vector2(rMid, half * 0.55),
    new THREE.Vector2(rTop * 1.15, half * 0.82),
    new THREE.Vector2(rTop * 0.85, half * 0.92),
    new THREE.Vector2(0.001, half)
  ];
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), boneMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (topicKey) addClickable(mesh, topicKey);
  group.add(mesh);
  parent.add(group);
  return group;
}

// --- Kepala & Leher (Pivot Sendi Putar) ---
const neckPivot = new THREE.Group();
neckPivot.position.set(0, 2.72, 0);
skeletonGroup.add(neckPivot);

const cranium = addClickable(
  new THREE.Mesh(new THREE.SphereGeometry(0.43, 32, 32), boneMat),
  'putar'
);
cranium.scale.set(0.92, 1.06, 1.08);
cranium.position.set(0, 0.54, 0);
neckPivot.add(cranium);

const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.3), boneMat);
jaw.position.set(0, 0.2, 0.1);
neckPivot.add(jaw);

// --- Tulang Belakang, Rusuk & Panggul ---
for (let i = 0; i < 17; i++) {
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.1, 18), boneMat);
  v.position.set(0, 2.66 - i * 0.145, -0.18);
  skeletonGroup.add(v);
}

const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 16), boneMat);
sacrum.rotation.x = Math.PI;
sacrum.position.set(0, 0.24, -0.14);
skeletonGroup.add(sacrum);

[-1, 1].forEach((side) => {
  const pelvisWing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 14, 24, Math.PI * 1.25), boneMat);
  pelvisWing.position.set(side * 0.18, 0.28, -0.02);
  pelvisWing.rotation.set(Math.PI / 2.4, side * -0.35, side * -0.4);
  pelvisWing.scale.set(1.15, 0.85, 1.0);
  skeletonGroup.add(pelvisWing);
});

for (let i = 0; i < 7; i++) {
  const ribY = 2.44 - i * 0.142;
  const w = 0.35 + Math.sin((i / 6) * Math.PI) * 0.12;
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, ribY + 0.02, -0.18),
      new THREE.Vector3(side * w, ribY, -0.02),
      new THREE.Vector3(side * w * 0.8, ribY - 0.06, 0.2),
      new THREE.Vector3(side * 0.06, ribY - 0.09, 0.28)
    ]);
    skeletonGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.025, 10, false), boneMat));
  });
}

// --- Lengan Kanan (Sisi Kiri Layar) ---
const rightShoulderPivot = new THREE.Group();
rightShoulderPivot.position.set(-0.75, 2.46, 0.02);
skeletonGroup.add(rightShoulderPivot);

const rightHumerus = createLongBone(0.88, 0.105, 0.058, 0.085, 'bisep', rightShoulderPivot);
rightHumerus.position.set(0, -0.44, 0);

const rightElbowPivot = new THREE.Group();
rightElbowPivot.position.set(0, -0.88, 0);
rightShoulderPivot.add(rightElbowPivot);

const rightForearm = createLongBone(0.78, 0.055, 0.038, 0.058, 'engsel', rightElbowPivot);
rightForearm.position.set(0.01, -0.39, 0.01);

const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.05), boneMat);
rightHand.position.set(0, -0.86, 0.01);
rightElbowPivot.add(rightHand);

const thumbPivot = new THREE.Group();
thumbPivot.position.set(0.08, -0.82, 0.02);
rightElbowPivot.add(thumbPivot);
const thumbBone = addClickable(
  new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.15, 10), boneMat),
  'pelana'
);
thumbBone.position.set(0.04, -0.05, 0.02);
thumbBone.rotation.z = -0.5;
thumbPivot.add(thumbBone);

// --- Lengan Kiri (Sisi Kanan Layar) ---
const leftShoulderPivot = new THREE.Group();
leftShoulderPivot.position.set(0.75, 2.46, 0.02);
skeletonGroup.add(leftShoulderPivot);

const leftHumerus = createLongBone(0.88, 0.105, 0.058, 0.085, 'peluru', leftShoulderPivot);
leftHumerus.position.set(0, -0.44, 0);

const leftForearm = createLongBone(0.78, 0.065, 0.042, 0.055, 'bisep', leftShoulderPivot);
leftForearm.position.set(0.03, -1.27, 0.02);

// --- Kedua Kaki (Paha, Lutut, Betis, Kaki) ---
const legAnchors = [];
[-1, 1].forEach((side) => {
  const femur = createLongBone(1.14, 0.14, 0.08, 0.115, 'kuadrisep');
  femur.position.set(side * 0.32, -0.42, 0);

  const tibia = createLongBone(1.06, 0.105, 0.06, 0.082, 'betis');
  tibia.position.set(side * 0.32, -1.54, 0.01);

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.42), boneMat);
  foot.position.set(side * 0.32, -2.09, 0.11);
  skeletonGroup.add(foot);

  legAnchors.push({ side, femur, tibia });
});

// ================= 4. OTOT UTAMA (MERAH) =================
function createMuscle(length, radius, pos, rot, scale, topicKey, parent = musclesGroup) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 22), muscleMat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.set(...scale);
  m.castShadow = true;
  addClickable(m, topicKey);
  parent.add(m);
  return m;
}

// Otot Bahu (Deltoid) kiri & kanan
const rightDeltoid = createMuscle(0.4, 0.13, [0, -0.06, 0], [0, 0, 0], [1.05, 1.15, 1.05], 'deltoid', rightShoulderPivot);
const leftDeltoid = createMuscle(0.4, 0.13, [0, -0.06, 0], [0, 0, 0], [1.05, 1.15, 1.05], 'deltoid', leftShoulderPivot);

// Otot Bisep & Trisep di lengan kanan
const bicepMesh = createMuscle(0.6, 0.1, [0, -0.44, 0.08], [0, 0, 0], [0.9, 2.5, 0.92], 'bisep', rightShoulderPivot);
const tricepMesh = createMuscle(0.62, 0.098, [0, -0.44, -0.08], [0, 0, 0], [0.9, 2.6, 0.88], 'bisep', rightShoulderPivot);

// Otot Lengan Kiri
createMuscle(0.6, 0.095, [0, -0.44, 0.065], [0, 0, 0], [0.88, 2.5, 0.9], 'bisep', leftShoulderPivot);

// Otot Dada (Pektoralis)
const rightPec = createMuscle(0.35, 0.21, [-0.21, 2.24, 0.26], [0, 0.2, 0], [1.18, 0.68, 0.46], 'pektoralis');
const leftPec = createMuscle(0.35, 0.21, [0.21, 2.24, 0.26], [0, -0.2, 0], [1.18, 0.68, 0.46], 'pektoralis');

// Otot Paha (Kuadrisep) & Betis di kedua kaki
const quadMeshes = [];
const calfMeshes = [];
[-1, 1].forEach((side) => {
  quadMeshes.push(
    createMuscle(0.75, 0.13, [side * 0.32, -0.44, 0.07], [0, 0, 0], [0.95, 2.9, 0.95], 'kuadrisep')
  );
  calfMeshes.push(
    createMuscle(0.56, 0.105, [side * 0.32, -1.45, -0.06], [0, 0, 0], [0.95, 2.45, 0.95], 'betis')
  );
});

// ================= 5. PENANDA TITIK SENDI (TERPASANG TEPAT DI SENDI) =================
function makeJointMarker(radius, topicKey, parent = markersGroup) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 18), jointDotMat.clone());
  addClickable(m, topicKey);
  parent.add(m);
  return m;
}

const jointMarkers = {
  putar: makeJointMarker(0.085, 'putar'),
  peluru: makeJointMarker(0.09, 'peluru'),
  engsel: makeJointMarker(0.085, 'engsel', rightShoulderPivot),
  pelana: makeJointMarker(0.065, 'pelana', rightElbowPivot),
  lututKanan: makeJointMarker(0.08, 'engsel'),
  lututKiri: makeJointMarker(0.08, 'engsel')
};

jointMarkers.putar.position.set(0, 2.72, -0.14);
jointMarkers.peluru.position.set(0.75, 2.46, 0.02);
jointMarkers.engsel.position.set(0, -0.88, 0.02);
jointMarkers.pelana.position.set(0.08, -0.82, 0.02);
jointMarkers.lututKanan.position.set(-0.32, -0.99, 0.02);
jointMarkers.lututKiri.position.set(0.32, -0.99, 0.02);

// ================= 6. MATERI RAMAH ANAK SD & AUDIO =================
const topicDatabase = {
  engsel: {
    badge: 'Sendi Engsel',
    title: 'Sendi Engsel (Siku & Lutut)',
    letak: 'Letaknya ada di siku tangan dan lutut kaki kita.',
    fungsi: 'Geraknya seperti engsel pintu—hanya satu arah, yaitu menekuk dan meluruskan. Saat siku menekuk, otot bisep memendek dan menebal, sedangkan otot trisep memanjang.',
    type: 'joint'
  },
  peluru: {
    badge: 'Sendi Peluru',
    title: 'Sendi Peluru (Bahu & Panggul)',
    letak: 'Letaknya di pangkal bahu dan pangkal panggul.',
    fungsi: 'Ujung tulangnya bulat seperti bola dan masuk ke mangkuk sendi, sehingga bisa bergerak bebas ke segala arah!',
    type: 'joint'
  },
  putar: {
    badge: 'Sendi Putar',
    title: 'Sendi Putar (Leher)',
    letak: 'Letaknya di leher, tepat di bawah kepala.',
    fungsi: 'Membuat kepala kita bisa berputar untuk menoleh ke kiri dan ke kanan.',
    type: 'joint'
  },
  pelana: {
    badge: 'Sendi Pelana',
    title: 'Sendi Pelana (Pangkal Ibu Jari)',
    letak: 'Letaknya di pangkal ibu jari tangan.',
    fungsi: 'Bisa bergerak ke dua arah: maju-mundur dan ke samping, sehingga kita mudah menggenggam benda.',
    type: 'joint'
  },
  bisep: {
    badge: 'Otot Lengan',
    title: 'Otot Bisep & Trisep',
    letak: 'Bisep ada di bagian depan lengan atas, sedangkan trisep di bagian belakang lengan atas.',
    fungsi: 'Bekerja berlawanan seperti tarik-menarik: bisep menarik lengan menekuk, trisep membantu meluruskan lengan.',
    type: 'muscle'
  },
  deltoid: {
    badge: 'Otot Bahu',
    title: 'Otot Deltoid (Bahu)',
    letak: 'Membungkus bagian atas bahu kita.',
    fungsi: 'Membantu mengangkat tangan ke depan, ke samping, atau ke atas saat melambai atau meraih benda.',
    type: 'muscle'
  },
  pektoralis: {
    badge: 'Otot Dada',
    title: 'Otot Pektoralis (Dada)',
    letak: 'Ada di bagian depan dada kita.',
    fungsi: 'Membantu menggerakkan lengan ke arah tengah tubuh dan ikut membantu saat kita menarik napas.',
    type: 'muscle'
  },
  kuadrisep: {
    badge: 'Otot Paha',
    title: 'Otot Kuadrisep (Paha Depan)',
    letak: 'Terletak di bagian depan tulang paha.',
    fungsi: 'Mengencang untuk meluruskan lutut saat kita berjalan, berlari, atau menendang bola.',
    type: 'muscle'
  },
  betis: {
    badge: 'Otot Betis',
    title: 'Otot Betis',
    letak: 'Terletak di bagian belakang kaki bawah.',
    fungsi: 'Membantu mengangkat tumit saat kita berjalan, berjinjit, atau melompat.',
    type: 'muscle'
  }
};

// Label melayang dengan garis penunjuk tipis seperti referensi gambar
const calloutsConfig = [
  { key: 'putar', text: 'Sendi Putar (Leher)', side: 'left', screenX: 245, targetObj: jointMarkers.putar },
  { key: 'pektoralis', text: 'Otot Dada', side: 'left', screenX: 245, targetObj: rightPec },
  { key: 'pelana', text: 'Sendi Pelana (Ibu Jari)', side: 'left', screenX: 235, targetObj: jointMarkers.pelana },
  { key: 'kuadrisep', text: 'Otot Paha', side: 'left', screenX: 245, targetObj: quadMeshes[0] },
  { key: 'peluru', text: 'Sendi Peluru (Bahu)', side: 'right', screenXOffset: 495, targetObj: jointMarkers.peluru },
  { key: 'bisep', text: 'Otot Bisep & Trisep', side: 'right', screenXOffset: 495, targetObj: bicepMesh },
  { key: 'engsel', text: 'Sendi Engsel (Siku)', side: 'right', screenXOffset: 495, targetObj: jointMarkers.engsel },
  { key: 'betis', text: 'Otot Betis', side: 'right', screenXOffset: 495, targetObj: calfMeshes[1] }
];

const labelsContainer = document.getElementById('floating-labels');
const linesSvg = document.getElementById('leader-lines');

calloutsConfig.forEach((item) => {
  const data = topicDatabase[item.key];
  const pill = document.createElement('div');
  pill.className = `call-pill ${data.type}`;
  pill.innerHTML = `<span>${item.text}</span><span class="info-dot">i</span>`;
  pill.addEventListener('click', () => showDetail(item.key, true));
  labelsContainer.appendChild(pill);
  item.el = pill;

  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', data.type === 'joint' ? '#38bdf8' : '#f59e0b');
  line.setAttribute('stroke-width', '1.8');
  linesSvg.appendChild(line);
  item.line = line;
});

// ================= 7. KONTROL UI & SUARA =================
let activeJoint = 'engsel';
let isPaused = false;
let intensity = 0.85;

const detailBadge = document.getElementById('detail-badge');
const detailTitle = document.getElementById('detail-title');
const detailLetak = document.getElementById('detail-letak');
const detailFungsi = document.getElementById('detail-fungsi');

function speakCurrentDetail() {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const text = `${detailTitle.textContent}. ${detailLetak.textContent} ${detailFungsi.textContent}`;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'id-ID';
  utter.rate = 0.95;
  utter.pitch = 1.05;
  const idVoice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('id'));
  if (idVoice) utter.voice = idVoice;
  window.speechSynthesis.speak(utter);
}

function showDetail(key, autoSpeak = false) {
  const data = topicDatabase[key];
  if (!data) return;

  detailBadge.textContent = data.badge;
  detailTitle.textContent = data.title;
  detailLetak.textContent = data.letak;
  detailFungsi.textContent = data.fungsi;

  document.querySelectorAll('.joint-card').forEach((c) => c.classList.toggle('active', c.dataset.joint === key));
  document.querySelectorAll('.muscle-item').forEach((m) => m.classList.toggle('active', m.dataset.muscle === key));

  if (data.type === 'joint') {
    activeJoint = key;
  }
  if (autoSpeak) speakCurrentDetail();
}

document.getElementById('btn-audio').addEventListener('click', speakCurrentDetail);

document.querySelectorAll('.joint-card').forEach((btn) => {
  btn.addEventListener('click', () => showDetail(btn.dataset.joint, true));
});

document.querySelectorAll('.muscle-item').forEach((btn) => {
  btn.addEventListener('click', () => showDetail(btn.dataset.muscle, true));
});

const intensitySlider = document.getElementById('intensity-slider');
const intensityVal = document.getElementById('intensity-val');
intensitySlider.addEventListener('input', (e) => {
  intensity = parseInt(e.target.value, 10) / 100;
  intensityVal.textContent = `${e.target.value}%`;
});

const btnPause = document.getElementById('btn-pause');
btnPause.addEventListener('click', () => {
  isPaused = !isPaused;
  btnPause.textContent = isPaused ? '▶ Lanjut' : '⏸ Jeda';
});

document.getElementById('btn-reset').addEventListener('click', () => {
  camera.position.set(-0.2, 0.65, 9.8);
  controls.target.set(-0.15, 0.55, 0);
  intensity = 0.85;
  intensitySlider.value = 85;
  intensityVal.textContent = '85%';
  isPaused = false;
  btnPause.textContent = '⏸ Jeda';
});

document.getElementById('chk-labels').addEventListener('change', (e) => {
  const disp = e.target.checked ? 'block' : 'none';
  labelsContainer.style.display = disp;
  linesSvg.style.display = disp;
});

document.getElementById('chk-muscles').addEventListener('change', (e) => {
  musclesGroup.visible = e.target.checked;
});

document.getElementById('chk-markers').addEventListener('change', (e) => {
  markersGroup.visible = e.target.checked;
});

// Klik langsung pada bagian 3D
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
window.addEventListener('pointerdown', (e) => {
  if (e.target.tagName !== 'CANVAS') return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableMeshes);
  if (hits.length > 0 && hits[0].object.userData.topicKey) {
    showDetail(hits[0].object.userData.topicKey, true);
  }
});

// ================= 8. PROYEKSI LABEL & ANIMASI =================
const tempVec = new THREE.Vector3();

function updateCallouts() {
  const w = window.innerWidth;
  const h = window.innerHeight;

  calloutsConfig.forEach((item) => {
    item.targetObj.getWorldPosition(tempVec);
    tempVec.project(camera);

    const sx = (tempVec.x * 0.5 + 0.5) * w;
    const sy = (-tempVec.y * 0.5 + 0.5) * h;

    if (item.side === 'left') {
      const lx = item.screenX;
      item.el.style.left = `${lx}px`;
      item.el.style.right = 'auto';
      item.el.style.top = `${sy}px`;
      const pillRight = lx + item.el.offsetWidth;
      const elbowX = pillRight + 22;
      item.line.setAttribute('points', `${pillRight},${sy} ${elbowX},${sy} ${sx},${sy}`);
    } else {
      const rx = w - item.screenXOffset;
      item.el.style.left = `${rx}px`;
      item.el.style.top = `${sy}px`;
      const elbowX = rx - 22;
      item.line.setAttribute('points', `${rx},${sy} ${elbowX},${sy} ${sx},${sy}`);
    }
  });
}

const clock = new THREE.Clock();
let simTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  if (!isPaused) simTime += dt * 2.1;

  const wave = (Math.sin(simTime) + 1) / 2;
  const amt = wave * intensity;

  rightShoulderPivot.rotation.set(0, 0, 0);
  rightElbowPivot.rotation.set(0, 0, 0);
  leftShoulderPivot.rotation.set(0, 0, 0);
  neckPivot.rotation.set(0, 0, 0);
  thumbPivot.rotation.set(0, 0, 0);

  if (activeJoint === 'engsel') {
    rightElbowPivot.rotation.x = -amt * 1.85;
    bicepMesh.scale.set(0.9 + amt * 0.35, 2.5 - amt * 0.4, 0.92 + amt * 0.38);
    tricepMesh.scale.set(0.9 - amt * 0.12, 2.6 + amt * 0.2, 0.88 - amt * 0.12);
  } else if (activeJoint === 'peluru') {
    leftShoulderPivot.rotation.z = amt * 1.15;
    leftShoulderPivot.rotation.x = -Math.sin(simTime) * 0.3 * intensity;
  } else if (activeJoint === 'putar') {
    neckPivot.rotation.y = Math.sin(simTime) * 0.7 * intensity;
  } else if (activeJoint === 'pelana') {
    thumbPivot.rotation.z = Math.sin(simTime) * 0.65 * intensity;
    thumbPivot.rotation.x = amt * 0.45;
  }

  Object.entries(jointMarkers).forEach(([k, m]) => {
    const isActive = (k === activeJoint) || (activeJoint === 'engsel' && k.startsWith('lutut'));
    m.scale.setScalar(isActive ? 1.2 + Math.sin(simTime * 3) * 0.12 : 0.95);
    m.material.color.setHex(isActive ? 0xfacc15 : 0x38bdf8);
    m.material.emissive.setHex(isActive ? 0xeab308 : 0x0284c7);
  });

  controls.update();
  updateCallouts();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
