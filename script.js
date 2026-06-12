const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const scenes = {
  introScene: $('#introScene'),
  globeScene: $('#globeScene'),
  wallScene: $('#wallScene'),
  paintScene: $('#paintScene')
};

const startBtn = $('#startBtn');
const cityButtons = $$('.cityCard');
const backButtons = $$('.backBtn');
const wallGrid = $('#wallGrid');
const wallTitle = $('#wallTitle');
const toast = $('#toast');

const wallPhoto = $('#wallPhoto');
const paintCanvas = $('#paintCanvas');
const paintCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
const guideCanvas = $('#guideCanvas');
const guideCtx = guideCanvas.getContext('2d');
const cursorCanvas = $('#cursorCanvas');
const cursorCtx = cursorCanvas.getContext('2d');

const paintTitle = $('#paintTitle');
const colorPicker = $('#colorPicker');
const capSelect = $('#capSelect');
const capButtons = $$('.capBtn');
const pressureRange = $('#pressureRange');
const practiceBtn = $('#practiceBtn');
const shakeBtn = $('#shakeBtn');
const undoBtn = $('#undoBtn');
const clearBtn = $('#clearBtn');
const saveBtn = $('#saveBtn');

const sprayCan = $('#sprayCan3d');
const canPercent = $('#canPercent');
const lowPaintNotice = $('#lowPaintNotice');

const practicePanel = $('#practicePanel');
const closePracticeBtn = $('#closePracticeBtn');
const guideButtons = $$('.guideBtn');
const clearGuideBtn = $('#clearGuideBtn');

let activeScene = 'introScene';
let selectedCity = 'paris';
let selectedWall = null;

let audioCtx = null;
let sprayNoise = null;
let sprayGain = null;
let sprayFilter = null;
let sprayModTimer = null;
let sprayingSound = false;

let renderer, camera, threeScene, globeGroup, raycaster, pointerNDC;
let cityMarkers = [];
let draggingGlobe = false;
let globePointer = { x: 0, y: 0 };
let globeRot = { x: 0.02, y: -0.2 };

let isPainting = false;
let lastPoint = null;
let pointerPoint = null;
let holdStart = 0;
let lastMoveTime = 0;
let idleHold = 0;
let cursorRadius = 16;
let drips = [];
let pools = [];
let undoStack = [];
let activeGuide = null;

let paintLevel = 100;
let lowNoticeTimer = null;
let canBlocked = false;

const EARTH_TEXTURE_URL = 'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg';
const EARTH_BUMP_URL = 'https://threejs.org/examples/textures/planets/earth_normal_2048.jpg';
const EARTH_SPEC_URL = 'https://threejs.org/examples/textures/planets/earth_specular_2048.jpg';
const EARTH_CLOUD_URL = 'https://threejs.org/examples/textures/planets/earth_clouds_1024.png';

const cities = {
  paris: {
    label: 'Paris',
    emoji: '🇫🇷',
    lat: 48.8566,
    lon: 2.3522,
    walls: [
      { name: 'Belleville Graffiti', note: 'real Paris wall photo', img: 'assets/walls/paris_01.jpg', pos: 'center center' },
      { name: 'Ménilmontant Wall', note: 'real Belleville street-art wall', img: 'assets/walls/paris_02.jpg', pos: 'center center' },
      { name: 'Rue de Belleville', note: 'real Paris wall mark', img: 'assets/walls/paris_03.jpg', pos: 'center center' }
    ]
  },
  berlin: {
    label: 'Berlin',
    emoji: '🇩🇪',
    lat: 52.52,
    lon: 13.405,
    walls: [
      { name: 'Berlin Wall Fragment', note: 'real Berlin Wall graffiti', img: 'assets/walls/berlin_01.jpg', pos: 'center center' },
      { name: 'Berlin Wall 1986', note: 'historic Berlin wall photo', img: 'assets/walls/berlin_02.jpg', pos: 'center center' },
      { name: 'Concrete Tag Wall', note: 'real graffiti wall close-up', img: 'assets/walls/berlin_03.jpg', pos: 'center center' }
    ]
  },
  newyork: {
    label: 'New York',
    emoji: '🇺🇸',
    lat: 40.7128,
    lon: -74.006,
    walls: [
      { name: 'Bushwick Wall', note: 'real Brooklyn street-art photo', img: 'assets/walls/newyork_01.jpg', pos: 'center center' },
      { name: 'Brooklyn Paste-up', note: 'real Bushwick wall detail', img: 'assets/walls/newyork_02.jpg', pos: 'center center' },
      { name: 'Cement Graffiti Wall', note: 'real wall close-up texture', img: 'assets/walls/newyork_03.jpg', pos: 'center center' }
    ]
  },
  london: {
    label: 'London',
    emoji: '🇬🇧',
    lat: 51.5072,
    lon: -0.1276,
    walls: [
      { name: 'Brick Lane Wall', note: 'real London street-art photo', img: 'assets/walls/london_01.jpg', pos: 'center center' },
      { name: 'Brick Lane Close-up', note: 'real London graffiti wall', img: 'assets/walls/london_02.jpg', pos: 'center center' },
      { name: 'Servie Wall', note: 'real Brick Lane paste-up', img: 'assets/walls/london_03.jpg', pos: 'center center' }
    ]
  },
  saopaulo: {
    label: 'São Paulo',
    emoji: '🇧🇷',
    lat: -23.5558,
    lon: -46.6396,
    walls: [
      { name: 'Beco do Batman 01', note: 'real São Paulo mural wall', img: 'assets/walls/saopaulo_01.jpg', pos: 'center center' },
      { name: 'Beco do Batman 08', note: 'real Vila Madalena wall', img: 'assets/walls/saopaulo_02.jpg', pos: 'center center' },
      { name: 'Beco do Batman 07', note: 'real alley mural wall', img: 'assets/walls/saopaulo_03.jpg', pos: 'center center' }
    ]
  }
};


const caps = {
  skinny: { r: 7, particles: 10, opacity: .42, drip: .0015, boost: .7, soft: 1.35, pitch: 190, drain: .050 },
  basic: { r: 15, particles: 20, opacity: .38, drip: .005, boost: 1, soft: 1.25, pitch: 145, drain: .070 },
  fat: { r: 28, particles: 38, opacity: .31, drip: .011, boost: 1.4, soft: 1.15, pitch: 112, drain: .105 },
  drip: { r: 21, particles: 32, opacity: .37, drip: .054, boost: 3.0, soft: 1.2, pitch: 122, drain: .095 },
  glow: { r: 18, particles: 24, opacity: .36, drip: .008, boost: 1.1, soft: 1.35, pitch: 205, drain: .085, glow: true }
};

document.addEventListener('DOMContentLoaded', boot);

function boot() {
  resizeCanvases();
  setupEvents();
  initGlobe();
  updateCanUI();
  requestAnimationFrame(updateDrips);
  requestAnimationFrame(updateCursor);
  showToast('Ready. Choose a city.');
}

function setupEvents() {
  window.addEventListener('resize', () => {
    resizeCanvases();
    resizeGlobe();
    redrawGuide();
  });

  startBtn.addEventListener('click', async () => {
    await unlockAudio();
    tada();
    showScene('globeScene');
  });

  cityButtons.forEach(btn => btn.addEventListener('click', () => selectCity(btn.dataset.city)));

  backButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      showScene(btn.dataset.target);
      clickSound();
    });
  });

  paintCanvas.addEventListener('pointerdown', startPaint);
  paintCanvas.addEventListener('pointermove', movePaint);
  paintCanvas.addEventListener('pointerup', stopPaint);
  paintCanvas.addEventListener('pointercancel', stopPaint);
  paintCanvas.addEventListener('pointerleave', stopPaint);
  paintCanvas.addEventListener('contextmenu', e => e.preventDefault());

  capButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      capSelect.value = btn.dataset.cap;
      capButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      clickSound();
      showToast(`${btn.dataset.cap} cap`);
    });
  });

  colorPicker.addEventListener('input', () => {
    document.documentElement.style.setProperty('--canColor', colorPicker.value);
  });

  pressureRange.addEventListener('input', () => clickSound(260, .025));

  shakeBtn.addEventListener('click', shakeCan);
  undoBtn.addEventListener('click', undo);
  clearBtn.addEventListener('click', () => clearPainting(true));
  saveBtn.addEventListener('click', save);

  practiceBtn.addEventListener('click', () => {
    practicePanel.classList.add('open');
    clickSound();
  });

  closePracticeBtn.addEventListener('click', () => {
    practicePanel.classList.remove('open');
    clickSound();
  });

  guideButtons.forEach(btn => btn.addEventListener('click', () => drawGuide(btn.dataset.guide)));
  clearGuideBtn.addEventListener('click', () => {
    activeGuide = null;
    clearGuide();
    clickSound();
  });
}

function showScene(name) {
  Object.values(scenes).forEach(s => s.classList.remove('active'));
  scenes[name].classList.add('active');
  activeScene = name;
  if (name === 'globeScene') resizeGlobe();
  if (name === 'paintScene') setTimeout(resizeCanvases, 0);
}

function selectCity(cityId) {
  if (!cities[cityId]) return showToast('City data missing.');
  selectedCity = cityId;
  renderWalls(cityId);
  whoosh();
  showScene('wallScene');
  showToast(`${cities[cityId].label} selected.`);
}

function renderWalls(cityId) {
  const city = cities[cityId];
  if (!city) return;
  wallTitle.textContent = `${city.emoji} ${city.label} Real Walls`;
  wallGrid.innerHTML = '';

  city.walls.forEach((wall, index) => {
    const btn = document.createElement('button');
    btn.className = 'wallCard realPhotoWall';
    btn.style.backgroundImage = `url("${wall.img}")`;
    btn.style.backgroundPosition = wall.pos || 'center center';
    btn.innerHTML = `<strong>${wall.name}</strong><span>${wall.note}</span>`;

    btn.addEventListener('click', () => {
      selectedWall = wall;
      wallPhoto.style.backgroundImage = `url("${wall.img}")`;
      wallPhoto.style.backgroundPosition = wall.pos || 'center center';
      paintTitle.textContent = `${city.label} / ${wall.name}`;
      resetCan();
      clearPainting(false);
      clearGuide();
      showScene('paintScene');
      resizeCanvases();
      beep(360, .07, 'triangle', .06);
      showToast('Real wall loaded. Spray softly.');
    });

    wallGrid.appendChild(btn);
  });
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toast.classList.remove('show'), 1800);
}

function showLowNotice() {
  lowPaintNotice.classList.add('show');
  clearTimeout(lowNoticeTimer);
  lowNoticeTimer = setTimeout(() => lowPaintNotice.classList.remove('show'), 2400);
}

async function unlockAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
}

function beep(freq = 440, dur = .08, type = 'sine', vol = .05) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const now = audioCtx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + dur + .02);
}

function clickSound(freq = 420, dur = .045) { beep(freq, dur, 'triangle', .04); }

function tada() {
  beep(523, .11, 'triangle', .06);
  setTimeout(() => beep(659, .11, 'triangle', .06), 120);
  setTimeout(() => beep(784, .18, 'triangle', .07), 240);
}

function whoosh() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const len = audioCtx.sampleRate * .32;
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(200, now);
  filter.frequency.exponentialRampToValueAtTime(1600, now + .25);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.10, now + .05);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .32);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start(now);
  src.stop(now + .34);
}

function startSpraySound() {
  if (!audioCtx || sprayingSound) return;
  const preset = caps[capSelect.value];
  const len = audioCtx.sampleRate * 2;
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < len; i++) {
    const pulse = Math.sin(i * .003 + Math.sin(i * .0007) * 2.2);
    data[i] = (Math.random() * 2 - 1) * (.62 + Math.abs(pulse) * .38);
  }

  sprayNoise = audioCtx.createBufferSource();
  sprayNoise.buffer = buffer;
  sprayNoise.loop = true;

  sprayFilter = audioCtx.createBiquadFilter();
  sprayGain = audioCtx.createGain();

  sprayFilter.type = 'bandpass';
  sprayFilter.frequency.value = preset.pitch + Math.random() * 40;
  sprayFilter.Q.value = .45 + Math.random() * .45;

  sprayGain.gain.value = .0001;
  sprayGain.gain.exponentialRampToValueAtTime(.055 + Math.random() * .035, audioCtx.currentTime + .04);

  sprayNoise.connect(sprayFilter);
  sprayFilter.connect(sprayGain);
  sprayGain.connect(audioCtx.destination);
  sprayNoise.start();

  sprayModTimer = setInterval(() => {
    if (!sprayGain || !sprayFilter || !audioCtx) return;
    const now = audioCtx.currentTime;
    const levelFactor = clamp(paintLevel / 100, .12, 1);
    sprayGain.gain.cancelScheduledValues(now);
    sprayGain.gain.setTargetAtTime((.035 + Math.random() * .055) * levelFactor, now, .035);
    sprayFilter.frequency.setTargetAtTime(preset.pitch + Math.random() * 190 - 60, now, .045);
    sprayFilter.Q.setTargetAtTime(.35 + Math.random() * .9, now, .045);
  }, 70 + Math.random() * 70);

  sprayingSound = true;
}

function stopSpraySound() {
  if (!sprayingSound || !sprayNoise || !sprayGain) return;
  sprayGain.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime + .08);
  setTimeout(() => {
    try {
      sprayNoise.stop();
      sprayNoise.disconnect();
      sprayGain.disconnect();
      if (sprayFilter) sprayFilter.disconnect();
      if (sprayModTimer) clearInterval(sprayModTimer);
    } catch(e) {}
    sprayNoise = null;
    sprayGain = null;
    sprayFilter = null;
    sprayModTimer = null;
    sprayingSound = false;
  }, 110);
}

function initGlobe() {
  const wrap = $('#globeWrap');
  if (!window.THREE) {
    wrap.innerHTML = '<div class="fakeEarth"></div>';
    return;
  }

  threeScene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(48, wrap.clientWidth / wrap.clientHeight, .1, 100);
  camera.position.set(0, .25, 4.4);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  wrap.appendChild(renderer.domElement);

  threeScene.add(new THREE.AmbientLight(0x7799ff, .75));
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.position.set(4, 2, 5);
  threeScene.add(sun);
  const rim = new THREE.DirectionalLight(0xb7ff38, 1.1);
  rim.position.set(-4, -1, -3);
  threeScene.add(rim);

  globeGroup = new THREE.Group();
  threeScene.add(globeGroup);

  const loader = new THREE.TextureLoader();
  const earthTexture = loader.load(EARTH_TEXTURE_URL);
  const bumpTexture = loader.load(EARTH_BUMP_URL);
  const specTexture = loader.load(EARTH_SPEC_URL);
  earthTexture.colorSpace = THREE.SRGBColorSpace;

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 128, 128),
    new THREE.MeshPhongMaterial({
      map: earthTexture,
      bumpMap: bumpTexture,
      bumpScale: .045,
      specularMap: specTexture,
      specular: new THREE.Color(0x1e2b45),
      shininess: 18
    })
  );
  globeGroup.add(earth);

  const cloudTexture = loader.load(EARTH_CLOUD_URL);
  cloudTexture.colorSpace = THREE.SRGBColorSpace;
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.468, 96, 96),
    new THREE.MeshLambertMaterial({ map: cloudTexture, transparent: true, opacity: .32, depthWrite: false })
  );
  clouds.name = 'cloudLayer';
  globeGroup.add(clouds);

  addAtmosphere();
  addStars();
  addCityMarkers();

  raycaster = new THREE.Raycaster();
  pointerNDC = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', globeDown);
  window.addEventListener('pointermove', globeMove);
  window.addEventListener('pointerup', () => draggingGlobe = false);

  animateGlobe();
}

function addAtmosphere() {
  globeGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(1.54, 128, 128),
    new THREE.MeshBasicMaterial({ color: 0x68a7ff, transparent: true, opacity: .20, side: THREE.BackSide, blending: THREE.AdditiveBlending })
  ));
}

function addStars() {
  const geo = new THREE.BufferGeometry();
  const count = 900;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 7 + Math.random() * 10;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(Math.random() * 2 - 1);
    pos[i*3] = r * Math.sin(p) * Math.cos(t);
    pos[i*3+1] = r * Math.sin(p) * Math.sin(t);
    pos[i*3+2] = r * Math.cos(p);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  threeScene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: .018, transparent: true, opacity: .72 })));
}

function addCityMarkers() {
  Object.entries(cities).forEach(([id, city]) => {
    const marker = new THREE.Group();
    marker.userData.city = id;

    const pin = new THREE.Mesh(new THREE.SphereGeometry(.045, 24, 24), new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
    marker.add(pin);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(.065, .10, 32),
      new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: .75, side: THREE.DoubleSide })
    );
    marker.add(halo);

    const label = makeCityLabel(`${city.emoji} ${city.label}`);
    label.position.set(.26, .15, 0);
    marker.add(label);

    placeOnGlobe(marker, city.lat, city.lon, 1.58);
    cityMarkers.push(marker);
    globeGroup.add(marker);
  });
}

function makeCityLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(8,8,12,.78)';
  roundRect(ctx, 12, 26, 488, 96, 38);
  ctx.fill();

  ctx.fillStyle = '#f8f1e7';
  ctx.font = '900 46px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 76);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(.72, .21, 1);
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function placeOnGlobe(obj, lat, lon, radius) {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lon + 180) * Math.PI / 180;
  obj.position.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  obj.lookAt(0,0,0);
  obj.rotateY(Math.PI);
}

function globeDown(e) {
  draggingGlobe = true;
  globePointer = { x: e.clientX, y: e.clientY };

  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);

  for (const marker of cityMarkers) {
    const hits = raycaster.intersectObjects(marker.children, true);
    if (hits.length) {
      selectCity(marker.userData.city);
      break;
    }
  }
}

function globeMove(e) {
  if (!draggingGlobe || !globeGroup) return;
  const dx = e.clientX - globePointer.x;
  const dy = e.clientY - globePointer.y;
  globeRot.y += dx * .006;
  globeRot.x = clamp(globeRot.x + dy * .004, -.8, .8);
  globePointer = { x: e.clientX, y: e.clientY };
}

function animateGlobe() {
  requestAnimationFrame(animateGlobe);
  if (!renderer) return;
  if (!draggingGlobe) globeRot.y += .0018;
  globeGroup.rotation.x = globeRot.x;
  globeGroup.rotation.y = globeRot.y;

  const clouds = globeGroup.getObjectByName('cloudLayer');
  if (clouds) clouds.rotation.y += .0005;

  cityMarkers.forEach(marker => {
    marker.children.forEach(child => {
      if (child.geometry && child.geometry.type === 'RingGeometry') {
        child.scale.setScalar(1 + Math.sin(performance.now() * .004) * .18);
      }
    });
  });

  renderer.render(threeScene, camera);
}

function resizeGlobe() {
  const wrap = $('#globeWrap');
  if (!renderer) return;
  renderer.setSize(wrap.clientWidth || innerWidth, wrap.clientHeight || innerHeight);
  camera.aspect = (wrap.clientWidth || innerWidth) / (wrap.clientHeight || innerHeight);
  camera.updateProjectionMatrix();
}

function resizeCanvases() {
  const previous = document.createElement('canvas');
  previous.width = paintCanvas.width;
  previous.height = paintCanvas.height;
  if (previous.width) previous.getContext('2d').drawImage(paintCanvas, 0, 0);

  const dpr = Math.min(devicePixelRatio || 1, 1.25);
  [paintCanvas, guideCanvas, cursorCanvas].forEach(c => {
    c.width = Math.floor(innerWidth * dpr);
    c.height = Math.floor(innerHeight * dpr);
    c.style.width = innerWidth + 'px';
    c.style.height = innerHeight + 'px';
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  });

  paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  guideCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cursorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (previous.width) paintCtx.drawImage(previous, 0, 0, innerWidth, innerHeight);
}

function getPoint(e) {
  const r = paintCanvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function saveUndo() {
  try {
    undoStack.push(paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height));
    if (undoStack.length > 8) undoStack.shift();
  } catch(e) {
    undoStack = [];
  }
}

function undo() {
  const img = undoStack.pop();
  if (!img) return showToast('Nothing to undo.');
  paintCtx.save();
  paintCtx.setTransform(1,0,0,1,0,0);
  paintCtx.clearRect(0,0,paintCanvas.width,paintCanvas.height);
  paintCtx.putImageData(img,0,0);
  paintCtx.restore();
  drips = [];
  pools = [];
}

function startPaint(e) {
  e.preventDefault();
  paintCanvas.setPointerCapture(e.pointerId);
  unlockAudio();

  if (paintLevel <= 1 || canBlocked) {
    showLowNotice();
    canBlocked = true;
    stopSpraySound();
    return;
  }

  saveUndo();
  isPainting = true;
  lastPoint = getPoint(e);
  lastPoint.sx = lastPoint.x;
  lastPoint.sy = lastPoint.y;
  pointerPoint = lastPoint;
  holdStart = performance.now();
  lastMoveTime = performance.now();
  idleHold = 0;
  startSpraySound();
  sprayAt(lastPoint.x, lastPoint.y, 1.1, 0);
}

function movePaint(e) {
  pointerPoint = getPoint(e);
  if (!isPainting || !lastPoint) return;
  e.preventDefault();

  if (paintLevel <= 1) {
    stopPaint(e);
    canBlocked = true;
    showLowNotice();
    return;
  }

  const now = performance.now();
  const target = pointerPoint;

  const smoothX = lerp(lastPoint.sx, target.x, .42);
  const smoothY = lerp(lastPoint.sy, target.y, .42);

  const dx = smoothX - lastPoint.sx;
  const dy = smoothY - lastPoint.sy;
  const dist = Math.hypot(dx, dy);
  const dt = Math.max(12, now - lastMoveTime);
  const speed = dist / dt;

  const hold = Math.min((now - holdStart) / 1000, 3.2);
  const slowBoost = clamp(1.85 - speed * 6.2, .38, 1.85);
  const pressure = clamp(.48 + hold * .25 + slowBoost * .58 + parseFloat(pressureRange.value) * .45, .42, 3.25);

  const spacing = Math.max(1.6, 5.2 - pressure * .75);
  const steps = Math.min(14, Math.max(2, Math.ceil(dist / spacing)));

  let prevX = lastPoint.sx;
  let prevY = lastPoint.sy;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ease = t * t * (3 - 2 * t);
    const x = lerp(lastPoint.sx, smoothX, ease);
    const y = lerp(lastPoint.sy, smoothY, ease);
    const micro = Math.sin((now + i * 13) * .018) * .35;

    sprayAt(x + micro, y + micro * .35, pressure, speed);

    if (i % 5 === 0) mistBetween(prevX, prevY, x, y, pressure * .58);

    prevX = x;
    prevY = y;
  }

  drainPaint(caps[capSelect.value].drain * pressure * Math.max(1, steps / 2.5));

  lastPoint = { x: target.x, y: target.y, sx: smoothX, sy: smoothY };
  lastMoveTime = now;
}

function stopPaint(e) {
  if (!isPainting) return;
  isPainting = false;
  lastPoint = null;
  idleHold = 0;
  stopSpraySound();
  try { paintCanvas.releasePointerCapture(e.pointerId); } catch(err) {}
}

function drainPaint(amount) {
  paintLevel = clamp(paintLevel - amount, 0, 100);
  updateCanUI();
  if (paintLevel < 18 && paintLevel > 1 && Math.random() < .04) showLowNotice();
  if (paintLevel <= 1) {
    canBlocked = true;
    showLowNotice();
  }
}

function resetCan() {
  paintLevel = 100;
  canBlocked = false;
  updateCanUI();
}

function updateCanUI() {
  canPercent.textContent = `${Math.round(paintLevel)}%`;
  sprayCan.classList.toggle('empty', paintLevel < 18);
  document.documentElement.style.setProperty('--canColor', colorPicker.value);
}

function shakeCan() {
  paintLevel = 100;
  canBlocked = false;
  updateCanUI();
  sprayCan.classList.remove('shake');
  void sprayCan.offsetWidth;
  sprayCan.classList.add('shake');
  lowPaintNotice.classList.remove('show');
  shakeSound();
  showToast('Can pressure restored.');
}

function shakeSound() {
  if (!audioCtx) return;
  for (let i = 0; i < 5; i++) {
    setTimeout(() => beep(160 + Math.random() * 140, .035, 'square', .04), i * 48);
  }
}

function mistBetween(x1, y1, x2, y2, pressure) {
  const color = colorPicker.value;
  const preset = caps[capSelect.value];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.min(8, Math.max(1, Math.floor(dist / 4.5)));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(x1, x2, t) + gauss() * preset.r * .08;
    const y = lerp(y1, y2, t) + gauss() * preset.r * .08;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * preset.r * pressure * .55;
    paintCtx.fillStyle = rgba(color, .035 + Math.random() * .045);
    paintCtx.beginPath();
    paintCtx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.random() * 1.4 + .25, 0, Math.PI * 2);
    paintCtx.fill();
  }
}

function sprayAt(x, y, pressure, speed) {
  const preset = caps[capSelect.value];
  const color = colorPicker.value;
  const radius = preset.r * pressure;
  cursorRadius = radius;

  if (preset.glow) {
    paintCtx.save();
    paintCtx.globalCompositeOperation = 'lighter';
    const g = paintCtx.createRadialGradient(x, y, 0, x, y, radius * 1.15);
    g.addColorStop(0, rgba(color, .13));
    g.addColorStop(1, rgba(color, 0));
    paintCtx.fillStyle = g;
    paintCtx.beginPath();
    paintCtx.arc(x, y, radius * 1.15, 0, Math.PI * 2);
    paintCtx.fill();
    paintCtx.restore();
  }

  const count = Math.floor(preset.particles * clamp(pressure, .50, 2.4));
  const centerAlpha = preset.opacity * clamp(pressure / 1.8, .42, 1.18);

  paintCtx.save();
  paintCtx.globalCompositeOperation = 'source-over';

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const fall = Math.pow(Math.random(), preset.soft);
    const d = fall * radius;
    const px = x + Math.cos(a) * d + gauss() * .8;
    const py = y + Math.sin(a) * d + gauss() * .8;
    const size = clamp(Math.random() * pressure * 2.1 + .18, .18, 4.8);
    const edge = 1 - d / (radius * 1.15);
    const alpha = clamp(centerAlpha * edge * (.35 + Math.random() * .75), .028, .68);

    paintCtx.fillStyle = rgba(color, alpha);
    paintCtx.beginPath();
    paintCtx.arc(px, py, size, 0, Math.PI * 2);
    paintCtx.fill();
  }

  paintCtx.restore();

  if (Math.random() < .36 * pressure) {
    pools.push({
      x: x + gauss() * radius * .18,
      y: y + gauss() * radius * .14,
      color,
      radius: Math.random() * radius * .22 + 2,
      alpha: .035 + Math.random() * .055,
      life: 0
    });
  }

  const extra = speed < .025 ? .025 * pressure : 0;
  if (Math.random() < preset.drip * pressure * preset.boost + extra) {
    spawnDrip(x, y, color, radius, pressure, preset.boost);
  }
}

function spawnDrip(x, y, color, radius, pressure, boost) {
  drips.push({
    x: x + gauss() * radius * .28,
    y: y + gauss() * radius * .22,
    vx: gauss() * .08,
    vy: .35 + Math.random() * 1.15 + pressure * .10,
    width: clamp(Math.random() * pressure * 2.6 + .7, .7, 8),
    color,
    alpha: clamp(.22 + pressure * .12, .22, .72),
    length: (28 + Math.random() * 90) * boost * clamp(pressure / 1.6, .55, 1.8),
    traveled: 0,
    wiggle: Math.random() * Math.PI * 2,
    drying: 1
  });
}

function updateDrips() {
  if (isPainting && pointerPoint) {
    const now = performance.now();
    if (now - lastMoveTime > 120 && paintLevel > 1) {
      idleHold++;
      const p = clamp(1 + idleHold * .025 + parseFloat(pressureRange.value) * .45, 1, 3.3);
      sprayAt(pointerPoint.x, pointerPoint.y, p * .72, 0);
      drainPaint(caps[capSelect.value].drain * .7);
      if (idleHold % 10 === 0) spawnDrip(pointerPoint.x, pointerPoint.y, colorPicker.value, caps[capSelect.value].r * p, p, caps[capSelect.value].boost);
    } else {
      idleHold = 0;
    }
  }

  pools.forEach(pool => {
    if (pool.life < 24) {
      paintCtx.fillStyle = rgba(pool.color, pool.alpha * (1 - pool.life / 40));
      paintCtx.beginPath();
      paintCtx.arc(pool.x, pool.y, pool.radius + pool.life * .05, 0, Math.PI * 2);
      paintCtx.fill();
      pool.life++;
    }
  });
  pools = pools.filter(p => p.life < 24);

  drips.forEach(d => {
    d.vy += .018;
    d.vx += Math.sin(d.wiggle + d.traveled * .05) * .004;
    const nx = d.x + d.vx;
    const ny = d.y + d.vy;
    const fade = clamp(1 - d.traveled / d.length, 0, 1);

    paintCtx.save();
    paintCtx.lineCap = 'round';
    paintCtx.lineJoin = 'round';
    paintCtx.strokeStyle = rgba(d.color, d.alpha * fade * d.drying);
    paintCtx.lineWidth = d.width * (.45 + fade * .75);
    paintCtx.beginPath();
    paintCtx.moveTo(d.x, d.y);
    paintCtx.quadraticCurveTo(d.x + Math.sin(d.wiggle + d.traveled * .08) * 2, d.y + d.vy * .5, nx, ny);
    paintCtx.stroke();

    paintCtx.fillStyle = rgba(d.color, d.alpha * .65 * fade);
    paintCtx.beginPath();
    paintCtx.arc(nx, ny, d.width * (.42 + fade * .45), 0, Math.PI * 2);
    paintCtx.fill();
    paintCtx.restore();

    d.x = nx;
    d.y = ny;
    d.traveled += d.vy;
    d.drying *= .997;
  });

  drips = drips.filter(d => d.traveled < d.length && d.alpha * d.drying > .025);
  requestAnimationFrame(updateDrips);
}

function updateCursor() {
  cursorCtx.clearRect(0, 0, innerWidth, innerHeight);
  if (activeScene === 'paintScene' && pointerPoint) {
    cursorCtx.save();
    cursorCtx.strokeStyle = 'rgba(247,243,234,.55)';
    cursorCtx.lineWidth = 1;
    cursorCtx.setLineDash([5, 8]);
    cursorCtx.beginPath();
    cursorCtx.arc(pointerPoint.x, pointerPoint.y, cursorRadius, 0, Math.PI * 2);
    cursorCtx.stroke();
    cursorCtx.fillStyle = rgba(colorPicker.value, .18);
    cursorCtx.beginPath();
    cursorCtx.arc(pointerPoint.x, pointerPoint.y, cursorRadius * .45, 0, Math.PI * 2);
    cursorCtx.fill();
    cursorCtx.restore();
  }
  requestAnimationFrame(updateCursor);
}

function clearPainting(announce = true) {
  paintCtx.clearRect(0, 0, innerWidth, innerHeight);
  drips = [];
  pools = [];
  undoStack = [];
  if (announce) showToast('Wall cleared.');
}

function save() {
  const link = document.createElement('a');
  link.download = `the-world-is-your-wall-${selectedCity}.png`;
  link.href = paintCanvas.toDataURL('image/png');
  link.click();
  showToast('Saved PNG.');
}

function drawGuide(type) {
  activeGuide = type;
  clearGuide();

  const w = innerWidth;
  const h = innerHeight;
  const cx = w / 2;
  const cy = h / 2;

  guideCtx.save();
  guideCtx.lineCap = 'round';
  guideCtx.lineJoin = 'round';
  guideCtx.globalAlpha = .62;
  guideCtx.strokeStyle = 'rgba(255,255,255,.72)';
  guideCtx.fillStyle = 'rgba(255,255,255,.08)';
  guideCtx.lineWidth = 7;
  guideCtx.setLineDash([12, 12]);

  if (type === 'bubble') {
    guideCtx.font = `900 ${Math.min(w * .15, 132)}px Arial`;
    guideCtx.textAlign = 'center';
    guideCtx.strokeText('MARK', cx, cy);
    guideCtx.fillText('MARK', cx, cy);
  }

  if (type === 'wild') {
    guideCtx.beginPath();
    guideCtx.moveTo(cx - 260, cy + 40);
    guideCtx.lineTo(cx - 145, cy - 90);
    guideCtx.lineTo(cx - 40, cy - 20);
    guideCtx.lineTo(cx + 70, cy - 115);
    guideCtx.lineTo(cx + 190, cy + 20);
    guideCtx.lineTo(cx + 280, cy - 55);
    guideCtx.stroke();
    arrow(cx - 145, cy - 90, -35);
    arrow(cx + 70, cy - 115, 40);
    arrow(cx + 280, cy - 55, 10);
  }

  if (type === 'crown') {
    guideCtx.beginPath();
    guideCtx.moveTo(cx - 180, cy + 40);
    guideCtx.lineTo(cx - 120, cy - 90);
    guideCtx.lineTo(cx - 40, cy + 10);
    guideCtx.lineTo(cx + 40, cy - 110);
    guideCtx.lineTo(cx + 120, cy + 10);
    guideCtx.lineTo(cx + 180, cy - 80);
    guideCtx.lineTo(cx + 180, cy + 70);
    guideCtx.lineTo(cx - 180, cy + 70);
    guideCtx.closePath();
    guideCtx.stroke();
    guideCtx.fill();
  }

  if (type === 'drip') {
    guideCtx.font = `900 ${Math.min(w * .12, 112)}px Arial`;
    guideCtx.textAlign = 'center';
    guideCtx.strokeText('DRIP', cx, cy);
    for (let i = -2; i <= 2; i++) {
      const x = cx + i * 80 + Math.sin(i) * 20;
      guideCtx.beginPath();
      guideCtx.moveTo(x, cy + 25);
      guideCtx.quadraticCurveTo(x + 12, cy + 90, x - 8, cy + 150);
      guideCtx.stroke();
    }
  }

  if (type === 'star') {
    star(cx, cy, 190, 82, 5);
    guideCtx.stroke();
    guideCtx.fill();
  }

  guideCtx.restore();
  showToast('Practice guide added.');
}

function redrawGuide() {
  if (activeGuide) drawGuide(activeGuide);
}

function clearGuide() {
  guideCtx.clearRect(0, 0, innerWidth, innerHeight);
}

function arrow(x, y, deg) {
  guideCtx.save();
  guideCtx.translate(x, y);
  guideCtx.rotate(deg * Math.PI / 180);
  guideCtx.beginPath();
  guideCtx.moveTo(0, 0);
  guideCtx.lineTo(-42, -22);
  guideCtx.lineTo(-26, 0);
  guideCtx.lineTo(-42, 22);
  guideCtx.closePath();
  guideCtx.stroke();
  guideCtx.restore();
}

function star(cx, cy, outer, inner, points) {
  guideCtx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + i * Math.PI / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) guideCtx.moveTo(x, y);
    else guideCtx.lineTo(x, y);
  }
  guideCtx.closePath();
}

function rgba(hex, a) {
  const h = hex.replace('#','');
  return `rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`;
}

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
