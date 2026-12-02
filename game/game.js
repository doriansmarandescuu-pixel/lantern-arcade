// Lantern — keep the light alive. Original arcade game, canvas 2D, no dependencies.
const cv = document.getElementById('c');
const cx = cv.getContext('2d');
const W = 1280, H = 720, TAU = Math.PI * 2;
cv.width = W; cv.height = H;
addEventListener('resize', fit);
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  cv.style.margin = (innerHeight - H * s) / 2 + 'px ' + (innerWidth - W * s) / 2 + 'px';
}
fit();

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---- state
let mode = 'title';           // title | play | over
let score = 0, wave = 1, lives = 3, light = 100, best = 0;
let aim = -Math.PI / 2, firing = false, t = 0, shake = 0, banner = 0, bannerText = '';
let spawnLeft = 0, spawnTimer = 0, comboT = 0, combo = 0;
const moths = [], parts = [], dust = [], rings = [];
try { best = +(localStorage.getItem('lantern.best') || 0); } catch { best = 0; }

const LIGHT_MAX = 100, BEAM_LEN = 430, BEAM_HALF = 0.26;

// ---- dust field
for (let i = 0; i < 90; i++) dust.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 2.2), a: rnd(0.05, 0.35), vx: rnd(-6, 6), vy: rnd(-6, 6) });

function spawnMoth() {
  const a = rnd(0, TAU), r = rnd(700, 860);
  const heavy = wave >= 3 && Math.random() < 0.16;
  moths.push({
    a, r, sp: rnd(38, 52) + wave * 6, av: rnd(0.25, 0.55) * (Math.random() < 0.5 ? -1 : 1),
    hp: heavy ? 3 : 1, size: heavy ? 18 : 11, ph: rnd(0, TAU), heavy,
    wob: rnd(6, 18), dead: false, hit: 0,
  });
}

function startGame(fromShot) {
  score = 0; wave = 1; lives = 3; light = LIGHT_MAX; combo = 0; comboT = 0;
  moths.length = 0; parts.length = 0; rings.length = 0;
  mode = 'play'; banner = 90; bannerText = 'WAVE 1';
  spawnLeft = 8; spawnTimer = 0;
  if (fromShot) {
    wave = 7; score = 1270; lives = 2; light = 62; spawnLeft = 11; banner = 0;
    for (let i = 0; i < 14; i++) spawnMoth();
    moths.forEach((m, i) => { m.a = i * (TAU / 14) + rnd(-0.15, 0.15); m.r = 190 + i * 26; m.sp *= 0.16; m.av *= 0.35; });
    for (let i = 0; i < 46; i++) burst(W / 2 + Math.cos(rnd(0, TAU)) * rnd(80, 400), H / 2 + Math.sin(rnd(0, TAU)) * rnd(80, 400), rnd(0, TAU), rnd(0.4, 1.4));
  }
}

function burst(x, y, ang, k) {
  const n = 3 + Math.floor(k * 7);
  for (let i = 0; i < n; i++) {
    const a = ang + rnd(-0.9, 0.9), s = rnd(40, 260) * k;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.25, 0.75), max: 0.75, r: rnd(1, 3) * k, hot: k });
  }
}

// ---- input
cv.addEventListener('mousemove', e => {
  const b = cv.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
  aim = Math.atan2(y - H / 2, x - W / 2);
});
cv.addEventListener('mousedown', () => { if (mode === 'title' || mode === 'over') startGame(); else firing = true; });
addEventListener('mouseup', () => { firing = false; });
addEventListener('keydown', e => {
  if (e.key === 'r' || e.key === 'R') startGame();
  if (e.code === 'Space') { if (mode !== 'play') startGame(); firing = true; e.preventDefault(); }
});
addEventListener('keyup', e => { if (e.code === 'Space') firing = false; });

// ---- update
function update(dt) {
  t += dt;
  for (const d of dust) {
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.x < 0) d.x += W; if (d.x > W) d.x -= W;
    if (d.y < 0) d.y += H; if (d.y > H) d.y -= H;
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt;
    if (p.life <= 0) parts.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].r += 620 * dt; rings[i].a -= 1.8 * dt; if (rings[i].a <= 0) rings.splice(i, 1); }
  if (shake > 0) shake = Math.max(0, shake - dt * 3.2);
  if (banner > 0) banner -= dt * 60;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  if (mode !== 'play') return;

  const canFire = light > 2;
  if (firing && canFire) light = Math.max(0, light - 26 * dt);
  else light = Math.min(LIGHT_MAX, light + 17 * dt);

  // spawning
  if (spawnLeft > 0) {
    spawnTimer -= dt;
    if (spawnTimer <= 0 && moths.length < 26) { spawnMoth(); spawnLeft--; spawnTimer = Math.max(0.22, 0.95 - wave * 0.05); }
  } else if (moths.length === 0) {
    wave++; spawnLeft = 8 + wave * 2; banner = 100; bannerText = 'WAVE ' + wave;
    score += 60;
    rings.push({ r: 40, a: 0.55 });
  }

  const beamOn = firing && light > 2;
  for (let i = moths.length - 1; i >= 0; i--) {
    const m = moths[i];
    m.ph += dt * 4;
    m.r -= m.sp * dt;
    m.a += m.av * dt;
    if (m.hit > 0) m.hit -= dt * 4;
    const ex = W / 2 + Math.cos(m.a) * m.r + Math.cos(m.ph) * m.wob;
    const ey = H / 2 + Math.sin(m.a) * m.r + Math.sin(m.ph * 1.3) * m.wob;

    if (beamOn) {
      const dx = ex - W / 2, dy = ey - H / 2, dist = Math.hypot(dx, dy);
      let da = Math.atan2(dy, dx) - aim;
      while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      if (dist < BEAM_LEN && Math.abs(da) < BEAM_HALF && dist > 18) {
        m.hp -= dt * 3.4; m.hit = 1;
        if (Math.random() < 0.5) parts.push({ x: ex, y: ey, vx: rnd(-70, 70), vy: rnd(-70, 70), life: 0.28, max: 0.5, r: rnd(0.8, 2.2), hot: 1.4 });
        if (m.hp <= 0) {
          combo++; comboT = 1.6;
          const gain = (m.heavy ? 25 : 10) + Math.min(combo, 8) * 2;
          score += gain;
          burst(ex, ey, Math.atan2(dy, dx), m.heavy ? 1.5 : 1);
          if (Math.random() < 0.5) light = Math.min(LIGHT_MAX, light + 3);
          moths.splice(i, 1);
          continue;
        }
      }
    }
    if (m.r < 24) {
      moths.splice(i, 1);
      lives--; shake = 1; combo = 0;
      burst(W / 2, H / 2, rnd(0, TAU), 2.2);
      light = Math.max(light, 40);
      if (lives <= 0) {
        mode = 'over';
        if (score > best) { best = score; try { localStorage.setItem('lantern.best', String(best)); } catch {} }
      }
    }
  }
}

// ---- draw
function glow(color, blur, fn) {
  cx.save(); cx.globalCompositeOperation = 'lighter'; cx.shadowColor = color; cx.shadowBlur = blur; fn(); cx.restore();
}

function draw() {
  const sx = shake > 0 ? rnd(-1, 1) * 9 * shake : 0, sy = shake > 0 ? rnd(-1, 1) * 9 * shake : 0;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  // backdrop
  const bg = cx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 820);
  bg.addColorStop(0, '#12151f'); bg.addColorStop(0.45, '#0a0c14'); bg.addColorStop(1, '#04050a');
  cx.fillStyle = bg; cx.fillRect(0, 0, W, H);

  cx.translate(sx, sy);

  // dust
  for (const d of dust) {
    cx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(t * 1.5 + d.x));
    cx.fillStyle = '#9fd6ff';
    cx.beginPath(); cx.arc(d.x, d.y, d.r, 0, TAU); cx.fill();
  }
  cx.globalAlpha = 1;

  // expanding rings (wave announcements)
  for (const r of rings) {
    cx.globalAlpha = Math.max(0, r.a);
    cx.strokeStyle = '#78e8ff'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(W / 2, H / 2, r.r, 0, TAU); cx.stroke();
  }
  cx.globalAlpha = 1;

  const beamOn = firing && light > 2 && mode === 'play';
  const half = BEAM_HALF * (0.55 + 0.45 * (light / LIGHT_MAX));

  // beam cone
  if (beamOn) {
    cx.save();
    cx.translate(W / 2, H / 2); cx.rotate(aim);
    const g = cx.createLinearGradient(0, 0, BEAM_LEN, 0);
    g.addColorStop(0, 'rgba(255,248,224,0.60)');
    g.addColorStop(0.45, 'rgba(255,214,130,0.28)');
    g.addColorStop(1, 'rgba(255,180,80,0.0)');
    cx.fillStyle = g;
    cx.beginPath(); cx.moveTo(14, 0); cx.arc(0, 0, BEAM_LEN, -half, half); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(255,252,236,0.85)'; cx.lineWidth = 3; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(10, 0); cx.lineTo(BEAM_LEN * 0.96, 0); cx.stroke();
    cx.strokeStyle = 'rgba(255,236,180,0.35)'; cx.lineWidth = 9;
    cx.beginPath(); cx.moveTo(10, 0); cx.lineTo(BEAM_LEN * 0.86, 0); cx.stroke();
    // crisp cone edges so the hit width is unmistakable
    cx.strokeStyle = 'rgba(255,246,206,0.30)'; cx.lineWidth = 1.6;
    cx.beginPath(); cx.moveTo(16, 0); cx.lineTo(Math.cos(-half) * BEAM_LEN, Math.sin(-half) * BEAM_LEN);
    cx.moveTo(16, 0); cx.lineTo(Math.cos(half) * BEAM_LEN, Math.sin(half) * BEAM_LEN); cx.stroke();
    cx.restore();
  }

  // moths
  for (const m of moths) {
    const ex = W / 2 + Math.cos(m.a) * m.r + Math.cos(m.ph) * m.wob;
    const ey = H / 2 + Math.sin(m.a) * m.r + Math.sin(m.ph * 1.3) * m.wob;
    const ang = Math.atan2(ey - H / 2, ex - W / 2);
    cx.save(); cx.translate(ex, ey); cx.rotate(ang + Math.PI / 2);
    const col = m.heavy ? '#ff7d99' : '#c9a2ff';
    glow(col, 22, () => {
      cx.fillStyle = m.hit > 0 ? '#fff6d8' : col;
      cx.beginPath();
      cx.moveTo(0, -m.size); cx.lineTo(m.size * 0.62, 0); cx.lineTo(0, m.size * 0.75); cx.lineTo(-m.size * 0.62, 0);
      cx.closePath(); cx.fill();
      cx.beginPath(); cx.ellipse(-m.size * 0.7, 0, m.size * 0.5, m.size * 0.22, 0.5, 0, TAU); cx.fill();
      cx.beginPath(); cx.ellipse(m.size * 0.7, 0, m.size * 0.5, m.size * 0.22, -0.5, 0, TAU); cx.fill();
    });
    cx.restore();
  }

  // lantern
  const pulse = 0.92 + 0.08 * Math.sin(t * 3.4);
  const halo = 46 + (light / LIGHT_MAX) * 46;
  const lg = cx.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, halo * 2.6);
  lg.addColorStop(0, 'rgba(255,246,214,0.95)');
  lg.addColorStop(0.28, 'rgba(255,206,110,0.34)');
  lg.addColorStop(1, 'rgba(255,170,60,0)');
  cx.fillStyle = lg; cx.beginPath(); cx.arc(W / 2, H / 2, halo * 2.6, 0, TAU); cx.fill();
  glow('#ffd98a', 26 * pulse, () => {
    cx.fillStyle = '#fff4d2';
    cx.beginPath(); cx.arc(W / 2, H / 2, 11 * pulse, 0, TAU); cx.fill();
    cx.strokeStyle = '#ffbe5c'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(W / 2, H / 2, 19, 0, TAU); cx.stroke();
  });

  // particles
  for (const p of parts) {
    const a = Math.max(0, p.life / p.max);
    cx.globalAlpha = a;
    glow(p.hot > 1 ? '#ff8fb0' : '#ffd27a', 12, () => {
      cx.fillStyle = p.hot > 1 ? '#ffd0dc' : '#fff0c0';
      cx.beginPath(); cx.arc(p.x, p.y, p.r * (0.4 + a), 0, TAU); cx.fill();
    });
  }
  cx.globalAlpha = 1;

  // vignette
  const vg = cx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 780);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)');
  cx.fillStyle = vg; cx.fillRect(-20, -20, W + 40, H + 40);

  cx.setTransform(1, 0, 0, 1, 0, 0);
  drawHud();
}

function txt(s, x, y, size, color, align = 'center', weight = '600', alpha = 1) {
  cx.globalAlpha = alpha;
  cx.font = `${weight} ${size}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`;
  cx.fillStyle = color; cx.textAlign = align; cx.textBaseline = 'middle';
  cx.fillText(s, x, y);
  cx.globalAlpha = 1;
}

function drawHud() {
  txt('SCORE', W / 2, 24, 14, '#9fb2c9', 'center', '700', 1);
  txt(String(score).padStart(5, '0'), W / 2, 60, 50, '#fff8e2', 'center', '800');
  // combo
  if (combo > 2) txt('x' + Math.min(combo, 8) + ' CHAIN', W / 2, 92, 14, '#ffc46b', 'center', '700', Math.min(1, comboT));

  // light bar
  const bw = 320, bx = W / 2 - bw / 2, by = 108;
  cx.globalAlpha = 0.85; cx.fillStyle = '#232c3d'; cx.fillRect(bx, by, bw, 8);
  cx.globalAlpha = 0.95;
  const lg = cx.createLinearGradient(bx, 0, bx + bw, 0);
  lg.addColorStop(0, '#ff9a3c'); lg.addColorStop(1, '#ffe9a8');
  cx.fillStyle = lg; cx.fillRect(bx, by, bw * (light / LIGHT_MAX), 8);
  cx.globalAlpha = 1;
  txt('LIGHT', bx - 14, by + 4, 12, '#b9c6d8', 'right', '700', 1);

  // lives
  for (let i = 0; i < 3; i++) {
    const x = 46 + i * 34, y = H - 44, on = i < lives;
    cx.globalAlpha = on ? 1 : 0.18;
    if (on) glow('#ffcf7a', 18, () => { cx.fillStyle = '#fff6d6'; cx.beginPath(); cx.arc(x, y, 9, 0, TAU); cx.fill(); });
    else { cx.fillStyle = '#9fb0c6'; cx.beginPath(); cx.arc(x, y, 9, 0, TAU); cx.fill(); }
    cx.globalAlpha = 1;
  }
  txt('LANTERNS', 46, H - 70, 12, '#b9c6d8', 'left', '700', 1);

  // wave
  txt('WAVE', W - 46, H - 70, 12, '#b9c6d8', 'right', '700', 1);
  txt(String(wave), W - 46, H - 36, 36, '#e2f7ff', 'right', '800');
  txt(moths.length + spawnLeft + ' LEFT', W - 46, H - 10, 12, '#93a6bd', 'right', '600', 1);

  if (banner > 0 && mode === 'play') {
    const a = Math.min(1, banner / 40);
    txt(bannerText, W / 2, H / 2 - 150, 44, '#d9f2ff', 'center', '800', a);
    txt('they come from the dark', W / 2, H / 2 - 112, 15, '#7f93ab', 'center', '600', a * 0.9);
  }

  if (mode === 'title') {
    cx.fillStyle = 'rgba(4,6,11,0.55)'; cx.fillRect(0, 0, W, H);
    txt('LANTERN', W / 2, H / 2 - 60, 92, '#fff1cd', 'center', '800');
    txt('keep the light alive', W / 2, H / 2 + 8, 22, '#ffc46b', 'center', '600');
    txt('move the mouse to aim · hold click to burn · R to restart', W / 2, H / 2 + 84, 17, '#8fa3ba', 'center', '600');
    txt('moths drink the light — one touch costs a lantern', W / 2, H / 2 + 114, 15, '#6d7d94', 'center', '600');
    txt('CLICK TO LIGHT', W / 2, H / 2 + 176, 20, '#e8f6ff', 'center', '800', 0.6 + 0.4 * Math.sin(t * 3));
  }

  if (mode === 'over') {
    cx.fillStyle = 'rgba(4,6,11,0.72)'; cx.fillRect(0, 0, W, H);
    txt('THE LIGHT WENT OUT', W / 2, H / 2 - 70, 46, '#ff9aa8', 'center', '800');
    txt('FINAL SCORE', W / 2, H / 2 - 6, 14, '#8fa3ba', 'center', '700');
    txt(String(score), W / 2, H / 2 + 44, 72, '#fff1cd', 'center', '800');
    txt('best ' + Math.max(best, score) + ' · wave ' + wave, W / 2, H / 2 + 104, 17, '#8fa3ba', 'center', '600');
    txt('CLICK TO RELIGHT', W / 2, H / 2 + 168, 18, '#d9f2ff', 'center', '800', 0.6 + 0.4 * Math.sin(t * 3));
  }
}

// ---- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// deterministic mid-game state for the maker's screenshots
const q = new URLSearchParams(location.search);
if (q.has('shot')) {
  startGame(true); firing = true; aim = -0.55;
  if (q.get('shot') === 'over') { score = 1840; wave = 9; lives = 0; mode = 'over'; firing = false; }
}
