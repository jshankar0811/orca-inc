// ─────────────────────────────────────────────
//  Orca Inc. — game.js
// ─────────────────────────────────────────────

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ── Resize ──────────────────────────────────
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ── Game State ──────────────────────────────
const state = {
  pearls: 0,
  totalPearls: 0,
  pps: 0,          // pearls per second
  orcas: [],
  stars: [],
  nebulaClouds: [],
  particles: [],
  time: 0,
};

// ── Upgrades ────────────────────────────────
const UPGRADES = [
  {
    id: 'baby_orca',
    name: 'Baby Orca',
    icon: '🐋',
    desc: 'Tiny but determined. +0.1/s each.',
    baseCost: 10,
    costMult: 1.12,
    ppsEach: 0.1,
    count: 0,
  },
  {
    id: 'scout_orca',
    name: 'Scout Orca',
    icon: '🌊',
    desc: 'Patrols the nebula edge. +0.5/s each.',
    baseCost: 75,
    costMult: 1.15,
    ppsEach: 0.5,
    count: 0,
  },
  {
    id: 'deep_diver',
    name: 'Deep Diver',
    icon: '🔵',
    desc: 'Dives into dark matter. +3/s each.',
    baseCost: 500,
    costMult: 1.15,
    ppsEach: 3,
    count: 0,
  },
  {
    id: 'void_hunter',
    name: 'Void Hunter',
    icon: '🌑',
    desc: 'Hunts near the black hole. +20/s each.',
    baseCost: 3000,
    costMult: 1.15,
    ppsEach: 20,
    count: 0,
  },
  {
    id: 'elder_orca',
    name: 'Elder Orca',
    icon: '✨',
    desc: 'Ancient cosmic being. +100/s each.',
    baseCost: 20000,
    costMult: 1.15,
    ppsEach: 100,
    count: 0,
  },
];

function upgradeCost(u) {
  return Math.floor(u.baseCost * Math.pow(u.costMult, u.count));
}

function recalcPPS() {
  state.pps = UPGRADES.reduce((sum, u) => sum + u.ppsEach * u.count, 0);
}

function buyUpgrade(id) {
  const u = UPGRADES.find(u => u.id === id);
  const cost = upgradeCost(u);
  if (state.pearls < cost) return;
  state.pearls -= cost;
  u.count++;
  recalcPPS();
  spawnOrcaFor(u);
  renderUpgrades();
}

// ── Missions ─────────────────────────────────
const MISSIONS = [
  { id: 'm1', title: 'First Pearl', desc: 'Collect 10 void pearls.', goal: 10,  stat: 'totalPearls', reward: '2x production for 30s', done: false },
  { id: 'm2', title: 'Growing Pod', desc: 'Own 5 orcas total.',       goal: 5,   stat: 'totalOrcas',  reward: '+50 pearls',             done: false },
  { id: 'm3', title: 'Deep Reach',  desc: 'Collect 1,000 pearls.',    goal: 1000,stat: 'totalPearls', reward: '+200 pearls',            done: false },
  { id: 'm4', title: 'Void Fleet',  desc: 'Own 20 orcas total.',      goal: 20,  stat: 'totalOrcas',  reward: '3x for 60s',             done: false },
  { id: 'm5', title: 'Deep Dive',   desc: 'Collect 10,000 pearls.',   goal: 10000,stat:'totalPearls', reward: '+1000 pearls',           done: false },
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
      applyMissionReward(m);
    }
  }
  if (changed) renderMissions();
}

function applyMissionReward(m) {
  if (m.reward.includes('+50'))   state.pearls += 50;
  if (m.reward.includes('+200'))  state.pearls += 200;
  if (m.reward.includes('+1000')) state.pearls += 1000;
}

// ── Background: Stars ────────────────────────
function initStars() {
  for (let i = 0; i < 300; i++) {
    state.stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      twinkle: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.005,
    });
  }
}

function drawStars() {
  for (const s of state.stars) {
    s.twinkle += s.speed;
    const alpha = 0.4 + 0.6 * Math.abs(Math.sin(s.twinkle));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200, 230, 255, ${alpha})`;
    ctx.fill();
  }
}

// ── Background: Nebula ───────────────────────
function initNebula() {
  const clouds = [
    { x: 0.15, y: 0.3,  r: 0.3,  color: '72, 61, 139',  a: 0.12 },
    { x: 0.7,  y: 0.6,  r: 0.35, color: '0, 150, 180',   a: 0.10 },
    { x: 0.45, y: 0.5,  r: 0.5,  color: '100, 40, 180',  a: 0.08 },
    { x: 0.85, y: 0.2,  r: 0.25, color: '0, 200, 180',   a: 0.09 },
    { x: 0.25, y: 0.75, r: 0.28, color: '180, 60, 120',  a: 0.07 },
  ];
  for (const c of clouds) state.nebulaClouds.push(c);
}

function drawNebula() {
  for (const c of state.nebulaClouds) {
    const grd = ctx.createRadialGradient(
      c.x * canvas.width, c.y * canvas.height, 0,
      c.x * canvas.width, c.y * canvas.height, c.r * Math.min(canvas.width, canvas.height)
    );
    grd.addColorStop(0, `rgba(${c.color}, ${c.a})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

// ── Black Hole ───────────────────────────────
const BH = { x: 0.5, y: 0.5 };

function drawBlackHole() {
  const bx = BH.x * canvas.width;
  const by = BH.y * canvas.height;
  const radius = 40;
  const t = state.time * 0.001;

  // accretion disk rings
  for (let i = 6; i > 0; i--) {
    const rx = radius * 2.5 * i * 0.3 + 10;
    const ry = rx * 0.28;
    const alpha = (0.05 / i) + 0.01;
    const hue = 180 + i * 8;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(t * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `hsla(${hue}, 90%, 70%, ${alpha * 3})`;
    ctx.lineWidth = 3 + i * 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // glow halo
  const halo = ctx.createRadialGradient(bx, by, radius * 0.8, bx, by, radius * 3.5);
  halo.addColorStop(0, 'rgba(80, 200, 255, 0.15)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bx, by, radius * 3.5, 0, Math.PI * 2);
  ctx.fill();

  // core
  const core = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
  core.addColorStop(0, 'rgba(0,0,0,1)');
  core.addColorStop(0.85, 'rgba(0,0,0,0.95)');
  core.addColorStop(1, 'rgba(10, 20, 40, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(bx, by, radius, 0, Math.PI * 2);
  ctx.fill();
}

// ── Orcas ────────────────────────────────────
function spawnOrcaFor(upgrade) {
  const bx = BH.x * canvas.width;
  const by = BH.y * canvas.height;

  let orbitRadius, speed, size, color;
  switch (upgrade.id) {
    case 'baby_orca':  orbitRadius = randomRange(180, 260); speed = randomRange(0.004, 0.007);  size = 12; color = '#4fc3f7'; break;
    case 'scout_orca': orbitRadius = randomRange(270, 340); speed = randomRange(0.003, 0.006);  size = 16; color = '#00e5ff'; break;
    case 'deep_diver': orbitRadius = randomRange(100, 170); speed = randomRange(0.006, 0.010);  size = 18; color = '#7c4dff'; break;
    case 'void_hunter':orbitRadius = randomRange(60,  100); speed = randomRange(0.010, 0.015); size = 22; color = '#ff6090'; break;
    case 'elder_orca': orbitRadius = randomRange(360, 440); speed = randomRange(0.002, 0.004);  size = 28; color = '#ffe082'; break;
    default:           orbitRadius = 200; speed = 0.005; size = 14; color = '#fff';
  }

  state.orcas.push({
    angle: Math.random() * Math.PI * 2,
    orbitRadius,
    speed: speed * (Math.random() < 0.5 ? 1 : -1),
    size,
    color,
    cx: bx,
    cy: by,
    trail: [],
    wobble: Math.random() * Math.PI * 2,
    upgradeId: upgrade.id,
  });
}

function drawOrcas() {
  const bx = BH.x * canvas.width;
  const by = BH.y * canvas.height;

  for (const o of state.orcas) {
    o.cx = bx;
    o.cy = by;
    o.angle += o.speed;
    o.wobble += 0.05;

    const wobbleOffset = Math.sin(o.wobble) * 8;
    const x = o.cx + Math.cos(o.angle) * o.orbitRadius;
    const y = o.cy + Math.sin(o.angle) * (o.orbitRadius * 0.45) + wobbleOffset;

    // trail
    o.trail.push({ x, y, a: 0.5 });
    if (o.trail.length > 20) o.trail.shift();
    for (let i = 0; i < o.trail.length; i++) {
      const pt = o.trail[i];
      pt.a *= 0.88;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (o.size * 0.3) * (i / o.trail.length), 0, Math.PI * 2);
      ctx.fillStyle = o.color.replace(')', `, ${pt.a})`).replace('rgb', 'rgba').replace('#', 'rgba(').replace('rgba(', 'rgba(');
      // simple glow trail
      ctx.fillStyle = hexToRgba(o.color, pt.a * 0.6);
      ctx.fill();
    }

    // body
    const dir = o.speed > 0 ? o.angle : o.angle + Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(dir + Math.PI / 2);

    // glow
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, o.size * 1.5);
    glow.addColorStop(0, hexToRgba(o.color, 0.3));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, o.size * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // body shape (orca silhouette)
    ctx.fillStyle = '#0a0f1e';
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 1.5;

    // main body
    ctx.beginPath();
    ctx.ellipse(0, 0, o.size * 0.45, o.size * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(0, -o.size * 0.3);
    ctx.lineTo(o.size * 0.35, -o.size * 0.8);
    ctx.lineTo(o.size * 0.05, -o.size * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // white patch
    ctx.fillStyle = hexToRgba(o.color, 0.7);
    ctx.beginPath();
    ctx.ellipse(o.size * 0.12, o.size * 0.15, o.size * 0.18, o.size * 0.28, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function hexToRgba(hex, alpha) {
  if (hex.startsWith('#')) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return hex;
}

function randomRange(a, b) { return a + Math.random() * (b - a); }

// ── Particles ────────────────────────────────
function spawnParticle(x, y) {
  for (let i = 0; i < 4; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      life: 1,
      r: Math.random() * 3 + 1,
      color: Math.random() < 0.5 ? '#4fc3f7' : '#7c4dff',
    });
  }
}

function updateParticles() {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.025;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(p.color, p.life * 0.8);
    ctx.fill();
  }
}

// ── UI Rendering ─────────────────────────────
function fmt(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6)  return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3)  return (n / 1e3).toFixed(1) + 'K';
  return Math.floor(n).toString();
}

function renderUpgrades() {
  const list = document.getElementById('upgradeList');
  list.innerHTML = '';
  for (const u of UPGRADES) {
    const cost = upgradeCost(u);
    const canAfford = state.pearls >= cost;
    const card = document.createElement('div');
    card.className = 'upgrade-card' + (canAfford ? '' : ' locked');
    card.innerHTML = `
      <div class="upgrade-icon">${u.icon}</div>
      <div class="upgrade-info">
        <div class="upgrade-name">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
      </div>
      <div>
        <div class="upgrade-cost">${fmt(cost)} 🔮</div>
        <div class="upgrade-count">owned: ${u.count}</div>
      </div>
    `;
    card.addEventListener('click', () => buyUpgrade(u.id));
    list.appendChild(card);
  }
}

function renderMissions() {
  const list = document.getElementById('missionList');
  list.innerHTML = '';
  for (const m of MISSIONS) {
    const val = missionStat(m.stat);
    const pct = Math.min(100, (val / m.goal) * 100);
    const card = document.createElement('div');
    card.className = 'mission-card' + (m.done ? ' complete' : '');
    card.innerHTML = `
      <div class="mission-title">${m.title}</div>
      <div class="mission-desc">${m.desc}</div>
      <div class="mission-progress-bar">
        <div class="mission-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="mission-reward">Reward: ${m.reward}</div>
    `;
    list.appendChild(card);
  }
}

// ── Game Loop ─────────────────────────────────
let lastTime = 0;
let uiTick = 0;

function loop(ts) {
  const dt = Math.min((ts - lastTime) / 1000, 0.1);
  lastTime = ts;
  state.time = ts;

  // resource production
  const earned = state.pps * dt;
  state.pearls += earned;
  state.totalPearls += earned;

  // draw bg
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#020810';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawNebula();
  drawStars();
  drawBlackHole();
  drawOrcas();
  updateParticles();

  // UI updates (throttled)
  uiTick += dt;
  if (uiTick > 0.1) {
    uiTick = 0;
    document.getElementById('voidPearlCount').textContent = fmt(state.pearls);
    document.getElementById('ppsCount').textContent = fmt(state.pps);
    renderUpgrades();
    checkMissions();
    renderMissions();
  }

  requestAnimationFrame(loop);
}

// ── Init ──────────────────────────────────────
initStars();
initNebula();
renderUpgrades();
renderMissions();
requestAnimationFrame(loop);
