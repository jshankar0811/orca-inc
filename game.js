import * as THREE from 'three';

// ─── Renderer ────────────────────────────────────────────────────────────────
const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x020810);
renderer.shadowMap.enabled = true;

// ─── Scene ───────────────────────────────────────────────────────────────────
const scene = new THREE.Scene();

// ─── Isometric Orthographic Camera ───────────────────────────────────────────
let aspect = window.innerWidth / window.innerHeight;
let d = 360;
const camera = new THREE.OrthographicCamera(
  -d * aspect, d * aspect, d, -d, 0.1, 6000
);
camera.position.set(580, 480, 580);
camera.lookAt(0, 0, 0);

window.addEventListener('resize', () => {
  aspect = window.innerWidth / window.innerHeight;
  camera.left   = -d * aspect;
  camera.right  =  d * aspect;
  camera.top    =  d;
  camera.bottom = -d;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ─── Lighting ────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0x0a1630, 4));

const bhLight = new THREE.PointLight(0x00cfff, 5, 900);
scene.add(bhLight);

const purpleLight = new THREE.PointLight(0x7c4dff, 2.5, 700);
purpleLight.position.set(-280, 100, -200);
scene.add(purpleLight);

const fillLight = new THREE.PointLight(0x003060, 2, 700);
fillLight.position.set(250, 60, 280);
scene.add(fillLight);

// ─── Stars ───────────────────────────────────────────────────────────────────
(function () {
  const count = 5000;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 5000;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 5000;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 5000;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xc8e0ff, size: 1.6, transparent: true, opacity: 0.9, sizeAttenuation: false });
  scene.add(new THREE.Points(geo, mat));
})();

// ─── Nebula clouds ────────────────────────────────────────────────────────────
for (const [px, py, pz, col, r, a] of [
  [-320,  30, -220, 0x1a0840, 230, 0.13],
  [ 210, -20,  310, 0x002050, 260, 0.11],
  [ -90,  60,  260, 0x300060, 200, 0.10],
  [ 310,  20, -140, 0x003030, 240, 0.09],
  [  60, -40, -300, 0x400020, 190, 0.09],
]) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r, 7, 7),
    new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: a, side: THREE.BackSide })
  );
  mesh.position.set(px, py, pz);
  scene.add(mesh);
}

// ─── Ground plane + grid ─────────────────────────────────────────────────────
(function () {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshStandardMaterial({ color: 0x030c18, transparent: true, opacity: 0.7 })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -110;
  plane.receiveShadow = true;
  scene.add(plane);

  const grid = new THREE.GridHelper(1600, 40, 0x0d2540, 0x060f1e);
  grid.position.y = -109;
  grid.material.transparent = true;
  grid.material.opacity = 0.4;
  scene.add(grid);
})();

// ─── Black hole ───────────────────────────────────────────────────────────────
const bhGroup = new THREE.Group();
scene.add(bhGroup);

// Dark core
bhGroup.add(new THREE.Mesh(
  new THREE.SphereGeometry(34, 40, 40),
  new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0 })
));

// Photon sphere glow
bhGroup.add(Object.assign(new THREE.Mesh(
  new THREE.SphereGeometry(50, 32, 32),
  new THREE.MeshStandardMaterial({
    color: 0x001833,
    emissive: 0x001833,
    emissiveIntensity: 1,
    transparent: true,
    opacity: 0.22,
    side: THREE.BackSide,
  })
)));

// Accretion disk — each ring in its own pivot so they spin independently
const diskRingPivots = [];
const diskColors  = [0x00e5ff, 0x4fc3f7, 0x7c4dff, 0xb06aff, 0xff6090];
const diskSpeeds  = [0.28, 0.22, 0.18, 0.14, 0.10];   // deg/frame-equivalent
for (let i = 0; i < 5; i++) {
  const inner = 48 + i * 26;
  const tube  = Math.max(1.4, 5.5 - i * 0.8);
  const ring  = new THREE.Mesh(
    new THREE.TorusGeometry(inner, tube, 8, 120),
    new THREE.MeshStandardMaterial({
      color: diskColors[i],
      emissive: diskColors[i],
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0.92 - i * 0.12,
    })
  );
  ring.rotation.x = Math.PI / 2 + 0.14;   // mostly horizontal, slight tilt for ISO view
  const pivot = new THREE.Group();
  pivot.add(ring);
  scene.add(pivot);
  diskRingPivots.push({ pivot, speed: diskSpeeds[i] });
}

// ─── Game State ───────────────────────────────────────────────────────────────
const state = {
  pearls: 0,
  totalPearls: 0,
  pps: 0,
  orcaObjects: [],
};

// ─── Upgrade definitions ──────────────────────────────────────────────────────
const UPGRADES = [
  { id: 'baby_orca',   name: 'Baby Orca',   icon: '🐋', desc: 'Tiny but determined. +0.1/s each.', baseCost: 10,    costMult: 1.12, ppsEach: 0.1,  count: 0, color: '#4fc3f7', radius: 220, orbitSpeed: 0.007 },
  { id: 'scout_orca',  name: 'Scout Orca',  icon: '🌊', desc: 'Patrols the nebula edge. +0.5/s.',  baseCost: 75,    costMult: 1.15, ppsEach: 0.5,  count: 0, color: '#00e5ff', radius: 300, orbitSpeed: 0.005 },
  { id: 'deep_diver',  name: 'Deep Diver',  icon: '🔵', desc: 'Dives into dark matter. +3/s.',     baseCost: 500,   costMult: 1.15, ppsEach: 3,    count: 0, color: '#7c4dff', radius: 150, orbitSpeed: 0.010 },
  { id: 'void_hunter', name: 'Void Hunter', icon: '🌑', desc: 'Hunts near the black hole. +20/s.', baseCost: 3000,  costMult: 1.15, ppsEach: 20,   count: 0, color: '#ff6090', radius: 90,  orbitSpeed: 0.015 },
  { id: 'elder_orca',  name: 'Elder Orca',  icon: '✨', desc: 'Ancient cosmic being. +100/s.',     baseCost: 20000, costMult: 1.15, ppsEach: 100,  count: 0, color: '#ffe082', radius: 420, orbitSpeed: 0.003 },
];

function upgradeCost(u) {
  return Math.floor(u.baseCost * Math.pow(u.costMult, u.count));
}

function recalcPPS() {
  state.pps = UPGRADES.reduce((s, u) => s + u.ppsEach * u.count, 0);
}

// ─── Orca 3D mesh ─────────────────────────────────────────────────────────────
function buildOrcaMesh(hexColor) {
  const group = new THREE.Group();
  const col   = new THREE.Color(hexColor);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x040b18,
    emissive: col,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.5,
    transparent: true,
    opacity: 0.85,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: col, emissive: col, emissiveIntensity: 4,
  });

  // Body (elongated sphere)
  const body = new THREE.Mesh(new THREE.SphereGeometry(9, 18, 14), bodyMat);
  body.scale.set(0.52, 0.37, 1.35);
  group.add(body);

  // Dorsal fin
  const fin = new THREE.Mesh(new THREE.ConeGeometry(3.2, 12, 5), bodyMat);
  fin.position.set(0, 5, -2);
  fin.rotation.z = 0.22;
  group.add(fin);

  // Pectoral flippers
  for (const side of [-1, 1]) {
    const flip = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), bodyMat);
    flip.scale.set(0.2, 0.42, 0.95);
    flip.position.set(side * 5.5, -2.5, 3);
    flip.rotation.z = side * 0.55;
    group.add(flip);
  }

  // Accent / white belly patch
  const patch = new THREE.Mesh(new THREE.SphereGeometry(6.5, 14, 12), accentMat);
  patch.scale.set(0.48, 0.26, 0.52);
  patch.position.set(2.2, -0.8, 4.5);
  group.add(patch);

  // Tail flukes
  for (const side of [-1, 1]) {
    const fluke = new THREE.Mesh(new THREE.SphereGeometry(5.5, 10, 8), bodyMat);
    fluke.scale.set(0.88, 0.13, 0.52);
    fluke.position.set(side * 5.2, 0.8, -12.5);
    fluke.rotation.y = side * 0.38;
    group.add(fluke);
  }

  // Eye glow dot
  const eye = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 8), eyeMat);
  eye.position.set(4, 2, 9);
  group.add(eye);

  return group;
}

function spawnOrca(upgradeId) {
  const uDef = UPGRADES.find(u => u.id === upgradeId);

  // Each orca lives on a pivot that defines its orbital plane (random tilt for variety)
  const pivot = new THREE.Object3D();
  pivot.rotation.x = (Math.random() - 0.5) * 1.0;
  pivot.rotation.z = (Math.random() - 0.5) * 0.6;
  pivot.rotation.y = Math.random() * Math.PI * 2;
  scene.add(pivot);

  const mesh = buildOrcaMesh(uDef.color);
  const radius = uDef.radius + (Math.random() - 0.5) * 60;
  mesh.position.set(radius, 0, 0);
  // Face the direction of orbit travel (tangential to radial)
  mesh.rotation.y = Math.PI / 2;
  pivot.add(mesh);

  const speed = uDef.orbitSpeed * (0.7 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1);

  state.orcaObjects.push({
    pivot,
    mesh,
    speed,
    wobble: Math.random() * Math.PI * 2,
    wobbleAmp: 8 + Math.random() * 10,
    upgradeId,
  });
}

function buyUpgrade(id) {
  const u = UPGRADES.find(u => u.id === id);
  if (state.pearls < upgradeCost(u)) return;
  state.pearls -= upgradeCost(u);
  u.count++;
  recalcPPS();
  spawnOrca(id);
  renderUpgrades();
}

// ─── Missions ─────────────────────────────────────────────────────────────────
const MISSIONS = [
  { id: 'm1', title: 'First Pearl',  desc: 'Collect 10 void pearls.',  goal: 10,    stat: 'totalPearls', reward: '+50 pearls',   done: false },
  { id: 'm2', title: 'Growing Pod',  desc: 'Own 5 orcas total.',       goal: 5,     stat: 'totalOrcas',  reward: '+50 pearls',   done: false },
  { id: 'm3', title: 'Deep Reach',   desc: 'Collect 1,000 pearls.',    goal: 1000,  stat: 'totalPearls', reward: '+200 pearls',  done: false },
  { id: 'm4', title: 'Void Fleet',   desc: 'Own 20 orcas total.',      goal: 20,    stat: 'totalOrcas',  reward: '+500 pearls',  done: false },
  { id: 'm5', title: 'Deep Dive',    desc: 'Collect 10,000 pearls.',   goal: 10000, stat: 'totalPearls', reward: '+1000 pearls', done: false },
];

function missionStat(stat) {
  if (stat === 'totalPearls') return state.totalPearls;
  if (stat === 'totalOrcas')  return UPGRADES.reduce((s, u) => s + u.count, 0);
  return 0;
}

function checkMissions() {
  let changed = false;
  for (const m of MISSIONS) {
    if (m.done) continue;
    if (missionStat(m.stat) >= m.goal) {
      m.done = true;
      changed = true;
      const bonus = parseInt(m.reward.replace(/[^0-9]/g, '')) || 0;
      state.pearls += bonus;
    }
  }
  if (changed) renderMissions();
}

// ─── UI helpers ───────────────────────────────────────────────────────────────
function fmt(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return (n / 1e9).toFixed(2)  + 'B';
  if (n >= 1e6)  return (n / 1e6).toFixed(2)  + 'M';
  if (n >= 1e3)  return (n / 1e3).toFixed(1)  + 'K';
  return Math.floor(n).toString();
}

function renderUpgrades() {
  const list = document.getElementById('upgradeList');
  list.innerHTML = '';
  for (const u of UPGRADES) {
    const cost      = upgradeCost(u);
    const canAfford = state.pearls >= cost;
    const card      = document.createElement('div');
    card.className  = 'upgrade-card' + (canAfford ? '' : ' locked');
    card.innerHTML  = `
      <div class="upgrade-icon">${u.icon}</div>
      <div class="upgrade-info">
        <div class="upgrade-name">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
      </div>
      <div>
        <div class="upgrade-cost">${fmt(cost)} 🔮</div>
        <div class="upgrade-count">owned: ${u.count}</div>
      </div>`;
    card.addEventListener('click', () => buyUpgrade(u.id));
    list.appendChild(card);
  }
}

function renderMissions() {
  const list = document.getElementById('missionList');
  list.innerHTML = '';
  for (const m of MISSIONS) {
    const val  = missionStat(m.stat);
    const pct  = Math.min(100, (val / m.goal) * 100);
    const card = document.createElement('div');
    card.className = 'mission-card' + (m.done ? ' complete' : '');
    card.innerHTML = `
      <div class="mission-title">${m.title}</div>
      <div class="mission-desc">${m.desc}</div>
      <div class="mission-progress-bar">
        <div class="mission-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="mission-reward">Reward: ${m.reward}</div>`;
    list.appendChild(card);
  }
}

// ─── Animation loop ───────────────────────────────────────────────────────────
let lastTs   = 0;
let uiTimer  = 0;

function animate(ts) {
  requestAnimationFrame(animate);

  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;

  // Idle production
  const earned     = state.pps * dt;
  state.pearls     += earned;
  state.totalPearls += earned;

  // Spin accretion disk rings at independent speeds
  for (const { pivot, speed } of diskRingPivots) {
    pivot.rotation.y += speed * dt;
  }

  // Pulse black hole light
  bhLight.intensity = 5 + Math.sin(ts * 0.0008) * 2;

  // Animate orcas
  for (const o of state.orcaObjects) {
    o.pivot.rotation.y += o.speed * dt;
    o.wobble += dt * 1.4;
    // Gentle vertical bob
    o.mesh.position.y = Math.sin(o.wobble) * o.wobbleAmp;
    // Subtle roll with the bob
    o.mesh.rotation.z = Math.sin(o.wobble * 0.5) * 0.18;
    // Face direction of travel (flip for reverse orbit)
    o.mesh.rotation.y = o.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  // Throttled UI refresh
  uiTimer += dt;
  if (uiTimer > 0.1) {
    uiTimer = 0;
    document.getElementById('voidPearlCount').textContent = fmt(state.pearls);
    document.getElementById('ppsCount').textContent       = fmt(state.pps);
    renderUpgrades();
    checkMissions();
    renderMissions();
  }

  renderer.render(scene, camera);
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
renderUpgrades();
renderMissions();
requestAnimationFrame(animate);
