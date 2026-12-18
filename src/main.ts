// Fase 2: tanque flotante futurista con árbol de escena jerárquico, movimiento completo y tres cámaras.
import './style.css';
import { mat3, mat4, vec3 } from 'gl-matrix';
import { ATTRIB, createFixedFunction, LIGHTING, TEXTURE_2D, TEXTURE_UNIT } from './vendor/ff/ff';
import {
  ARENA_LIMIT,
  BARREL_LENGTH,
  BARREL_PIVOT_Y,
  BARREL_RADIUS,
  BULLET_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CLEAR_COLOR,
  COLORS,
  CRATE_TILE,
  DOME_RADIUS,
  ELEVATION_INITIAL_DEG,
  ELEVATION_MAX_DEG,
  ELEVATION_MIN_DEG,
  ELEVATION_SPEED_DEG,
  ENEMY_BARREL_LENGTH,
  ENEMY_BASE_HEIGHT,
  ENEMY_BASE_RADIUS,
  ENEMY_HEAD_RADIUS,
  ENEMY_POSITIONS,
  ENEMY_TURN_SPEED_DEG,
  FAR,
  FIRST_PERSON_PREVIEW_SKIP,
  FLOOR_REPEAT,
  FOV,
  GROUND_SIZE,
  GROUND_Y,
  HOVER_AMPLITUDE,
  HOVER_FREQUENCY,
  HOVER_HEIGHT,
  HULL_SIZE,
  MUSIC_VOLUME,
  NEAR,
  NORMAL_OFFSET_BYTES,
  NOSE_LENGTH,
  OBSTACLES,
  PREVIEW_POINTS_COUNT,
  PREVIEW_RADIUS,
  RAIN_HEIGHT,
  RING_COUNTER_SPIN,
  RING_INNER,
  RING_LAG,
  RING_OUTER,
  RING_RESPONSE,
  RING_THICKNESS,
  RING_TILT_MAX_DEG,
  RING_TILT_PER_SPEED_DEG,
  RING_TILT_PER_TURN_DEG,
  SFX_VOLUME,
  SIM_STEP,
  SKYBOX_SIZE,
  SKY_REPEAT,
  STRIDE_BYTES,
  TANK_COLORS,
  TANK_HALF_EXTENT,
  TANK_SPEED,
  TANK_START,
  TANK_TURN_SPEED_DEG,
  TARGET_POSITIONS,
  TARGET_RADIUS,
  THIRD_PERSON_DISTANCE,
  THIRD_PERSON_HEIGHT,
  THRUSTER_RADIUS,
  TOP_DOWN_HEIGHT,
  TURRET_HEIGHT,
  TURRET_RADIUS,
  TURRET_TURN_SPEED_DEG,
  UV_OFFSET_BYTES,
  WALL_TILE,
} from './constants';
import {
  ENEMY_AIM_TOLERANCE_DEG,
  ENEMY_CHARGE_TIME,
  ENEMY_FIRE_INTERVAL,
  ENEMY_FIRE_RANGE,
  ENEMY_FIRST_SHOT_DELAYS,
  PLASMA_CHARGE_COLOR,
  PLASMA_CORE_COLOR,
  PLASMA_CORE_RADIUS,
  PLASMA_GLOW_COLOR,
  PLASMA_GLOW_RADIUS,
  PLASMA_LENGTH,
  PLASMA_LIGHT_COLOR,
  PLASMA_MAX_LIFETIME,
  PLASMA_POOL,
  PLASMA_RADIUS,
  PLASMA_SPEED,
  TANK_DESTROYED_COLOR,
  TANK_HIT_CENTER_Y,
  TANK_HIT_COLOR,
  TANK_HIT_FLASH,
  TANK_HIT_HALF_HEIGHT,
  TANK_MAX_HEALTH,
} from './constants';
import type { RGBA } from './constants';
import easterEggUrl from './textures/W&W - OIIA OIIA (Spinning Cat).mp4'; // Ajusta la ruta a tu archivo .mp4
import { createSphereData } from './spheres';
import { createCylinderData } from './cylinders';
import { createBoxData, createBillboardData, createSkyFaceData, createPlaneData, createQuadData, createTiledBoxData, createTriangleRingData, createWedgeData } from './meshes';
import { Hud } from './hud';
import type { MeshData } from './meshes';
import { SceneNode, collectDrawables, updateWorldMatrices } from './scene';
import type { Material, Mesh } from './scene';
import {
  aabbFromCenter,
  bulletBox,
  createFlight,
  flightPosition,
  GROUND_AXES,
  hitsTarget,
  intersectAABB,
  segmentIntersectsAABB,
  touchesGround,
  trajectoryPoints,
} from './physics';
import type { AABB, Flight, PowerLevel, Vec3 } from './physics';
import { brickPixels, cratePixels, createTexture, createTextureFromImage, loadImage } from './textures';
import skyboxUrl from './textures/skybox_bright.png?url';
import tankTextureUrl from './textures/tank.png?url';
import evilTowerUrl from './textures/evil_tower.png?url';
import evilTower2Url from './textures/evil_tower2.png?url';
import evilRootsUrl from './textures/evil_roots.png?url';
import evilRoots2Url from './textures/evil_roots2.png?url';
import floorAlienUrl from './textures/floor_alien.png?url';
import corruptedFloorUrl from './textures/corruption.png';
import triangleFloorUrl from './textures/floor1.png?url';
import energyVeinFloorUrl from './textures/floor2.png?url';
import diamondFloorUrl from './textures/floor3.png?url';
import bloomingFlowersUrl from './textures/floor4.png?url';
import tree1Url from './textures/tree1.png?url';
import tree2Url from './textures/tree2.png?url';
import flowerGood1Url from './textures/flower_good1.png?url';
import flowerGood2Url from './textures/flower_good2.png?url';
import flowerGood3Url from './textures/flower_good3.png?url';
import flowerBad1Url from './textures/flower_bad1.png?url';
import flowerBad2Url from './textures/flower_bad2.png?url';
import flowerBad3Url from './textures/flower_bad3.png?url';
import { ParticleSystem } from './particles';
import type { ParticleEmitter } from './particles';
import { debrisPixels, glowPixels, sparkPixels } from './particleTextures';
import { BULLET_IMPACT, BULLET_TRAIL, burstGroup, CONFETTI_BURST, DOWN, EXPLOSION, FIREWORKS, MUZZLE_BLAST, PLASMA_IMPACT, PLASMA_SURFACE_IMPACT, PLASMA_TRAIL, RAIN_HEAVY, RAIN_LIGHT, UP } from './effects';
import type { EffectConfig } from './particles';
import { MusicManager, SoundManager } from './audio';
import bgmUrl from './music/15. Artificial Rain.mp3?url'; // from Lorn's Lure Original Soundtrack, composed by PHRAKTURE. For non comercial use only.
import winUrl from './music/Persona 4 - Specialist.mp3?url'; // from Persona 4 Original Soundtrack, composed by Shoji Meguro. For non comercial use only.
import loseUrl from './music/Simon and Garfunkel - The Sound of Silence (1966).mp3?url'; // Composed by Simon and Garfunkel. For non comercial use only.
import tankShootUrl from './sound/AT-AT Blaster Cannon Sound Effect.mp3?url'; // from Star Wars: The Force Awakens. For non comercial use only.
import enemyShootUrl from './sound/Star Wars AAT Blaster Cannon Sound Effect.mp3?url'; // from Star Wars: The Clone Wars. For non comercial use only.
import destroyUrl from './sound/Electricity Blast - Sound Effect For Editing.mp3?url'; // from: https://www.youtube.com/watch?v=6g8k1z7x5sY. For non comercial use only.

type FF = ReturnType<typeof createFixedFunction>;

const MAX_DT = 0.1; // segundos
const DEG = Math.PI / 180;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

//** Manejador de música de fondo. Carga el audio y lo reproduce en bucle (o no).*/
const music = new MusicManager();
//** Manejador de efectos de sonido. Carga los efectos y los reproduce una sola vez. */
const sfx = new SoundManager();

// ---------------------------------------------------------------------------
let isPlayingEasterEgg = false;
function triggerEasterEgg(stage: HTMLElement): void {
  if (isPlayingEasterEgg) return;
  isPlayingEasterEgg = true;
  music.stop();
  keysDown.clear();
  keysPressed.clear();
  const video = document.createElement('video');
  video.src = easterEggUrl;
  video.muted = false;
  video.volume = 0.75;
  video.playsInline = true;
  video.controls = false; // Sin barra de progreso ni pausa
  video.disablePictureInPicture = true;
  Object.assign(video.style, {
    position: 'absolute',
    inset: '0',
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    backgroundColor: '#000',
    zIndex: '9999',
    pointerEvents: 'auto', // Bloquea clics hacia el canvas
  });
  video.addEventListener('contextmenu', (e) => e.preventDefault());
  video.addEventListener('pause', () => {
    if (!video.ended) void video.play();
  });
  video.addEventListener('ended', () => {
    video.remove();
    isPlayingEasterEgg = false;
    resetGame();
  });
  stage.append(video);
  void video.play().catch(() => {
    video.remove();
    isPlayingEasterEgg = false;
    resetGame();
  });
}
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// WebGL: contexto, mallas (VAO) y estado fijo
// ---------------------------------------------------------------------------

function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL2 is not available.');
  return gl;
}

/** Sube los datos de una malla y arma su VAO con posición, normal y UV en los slots de FF. */
function createMesh(gl: WebGL2RenderingContext, data: MeshData): Mesh {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(ATTRIB.POSITION);
  gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
  gl.enableVertexAttribArray(ATTRIB.NORMAL);
  gl.vertexAttribPointer(ATTRIB.NORMAL, 3, gl.FLOAT, false, STRIDE_BYTES, NORMAL_OFFSET_BYTES);
  gl.enableVertexAttribArray(ATTRIB.UV);
  gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, STRIDE_BYTES, UV_OFFSET_BYTES);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, indexCount: data.indices.length };
}

function setupState(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): void {
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...CLEAR_COLOR);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
}

/** Proyección en perspectiva de la escena 3D (la interfaz usa su propia proyección ortográfica). */
const projection = mat4.perspective(mat4.create(), FOV, CANVAS_WIDTH / CANVAS_HEIGHT, NEAR, FAR);

function setupLighting(ff: FF): void {
  ff.setGlobalAmbient([0.3, 0.3, 0.35, 1]);
  ff.setLight(0, { position: [1, 1.5, 0.7, 0], diffuse: [1, 1, 1, 1] });
  ff.enableLight(0);
  ff.setProjectionMatrix(projection);
}

// ---------------------------------------------------------------------------
// Estado del juego
// ---------------------------------------------------------------------------

/** 0 = tercera persona, 1 = cenital, 2 = primera persona. La tecla C las recorre en ese orden. */
type CameraMode = 0 | 1 | 2;
const CAMERA_NAMES = ['TERCERA PERSONA', 'CENITAL', 'PRIMERA PERSONA'] as const;
const MAX_SCORE = TARGET_POSITIONS.length + ENEMY_POSITIONS.length;

/** Sistema de partículas: se crea en run(), porque necesita el contexto WebGL. */
let particles!: ParticleSystem;
let bulletTrails: ParticleEmitter[] = []; // emisores de la estela de la bala del jugador
const CELEBRATION_SECONDS = 4; // duración de los fuegos artificiales al destruir los 8 objetivos

/**
 * Estado del anillo triangular, en coordenadas locales del tanque. Se suaviza hacia un objetivo que depende
 * de la velocidad del tanque, así se retrasa al arrancar y vuelve solo al centro al frenar.
 */
const ring = { spin: 0, offsetX: 0, offsetZ: 0, tiltX: 0, tiltZ: 0 };
/** Velocidad del tanque en sus ejes locales (unidades/s) y de giro (radianes/s), medidas en moveTank. */
const tankMotion = { velLocalX: 0, velLocalZ: 0, yawRate: 0 };

/** 0 = sin lluvia, 1 = lluvia ligera, 2 = lluvia intensa. */
type RainMode = 0 | 1 | 2;
let rainEmitter: ParticleEmitter | null = null;

/** Un rayo de plasma de una torreta enemiga. Hay un conjunto fijo (PLASMA_POOL): active = false significa libre. */
interface PlasmaBolt {
  active: boolean;
  pos: Vec3; // centro del rayo
  vel: Vec3;
  age: number; // segundos desde que salió de la torreta
  trails: ParticleEmitter[]; // emisores de su estela mientras vuela (vacío si no vuela)
  friendly: boolean; // true: rayo de prueba (tecla Y), no daña al tanque
}

const firstShotDelays = () => ENEMY_POSITIONS.map((_, i) => ENEMY_FIRST_SHOT_DELAYS[i] ?? 3);

const state = {
  tankX: TANK_START[0],
  tankZ: TANK_START[2],
  tankYaw: 0, // radianes; 0 = mirando hacia -Z
  turretYaw: 0, // relativo al casco
  elevationDeg: ELEVATION_INITIAL_DEG,
  powerLevel: 1 as PowerLevel,
  flight: null as Flight | null, // null = la bala reposa en la boca del cañón (disparo disponible)
  targetsAlive: TARGET_POSITIONS.map(() => true),
  enemiesAlive: ENEMY_POSITIONS.map(() => true),
  enemyYaw: ENEMY_POSITIONS.map(() => 0),
  score: 0, // objetivos y torretas destruidos; lo mostrará la interfaz 2D
  camera: 0 as CameraMode, // se conserva al reiniciar
  colorIndex: 0, // se conserva al reiniciar
  time: 0, // segundos de juego: anima la flotación y el anillo
  health: TANK_MAX_HEALTH, // integridad del tanque: cada rayo quita 1
  destroyed: false, // con health = 0 el tanque deja de responder hasta reiniciar con R
  hitFlash: 0, // segundos que le quedan al destello rojo del tanque
  celebration: 0, // segundos que le quedan a los fuegos artificiales y el confeti
  celebrationTimer: 0, // segundos hasta el próximo fuego artificial
  enemyTimer: firstShotDelays(), // segundos hasta que cada torreta vuelve a poder cargar
  enemyCharge: ENEMY_POSITIONS.map(() => 0), // 0 = en reposo; > 0 = segundos que lleva cargando
  enemyAimError: ENEMY_POSITIONS.map(() => 0), // radianes entre su cañón y el tanque
  plasma: Array.from({ length: PLASMA_POOL }, (): PlasmaBolt => ({ active: false, pos: [0, 0, 0], vel: [0, 0, 0], age: 0, trails: [], friendly: false })),
  rainMode: 1 as RainMode,
};

function resetGame(): void {
  state.camera = 0;
  state.tankX = TANK_START[0];
  state.tankZ = TANK_START[2];
  state.tankYaw = 0;
  state.turretYaw = 0;
  state.elevationDeg = ELEVATION_INITIAL_DEG;
  state.powerLevel = 1;
  state.flight = null;
  state.targetsAlive = TARGET_POSITIONS.map(() => true);
  state.enemiesAlive = ENEMY_POSITIONS.map(() => true);
  state.enemyYaw = ENEMY_POSITIONS.map(() => 0);
  state.score = 0;
  state.health = TANK_MAX_HEALTH;
  state.destroyed = false;
  state.hitFlash = 0;
  state.enemyTimer = firstShotDelays();
  state.enemyCharge = ENEMY_POSITIONS.map(() => 0);
  state.enemyAimError = ENEMY_POSITIONS.map(() => 0);
  for (const bolt of state.plasma) {
    bolt.active = false;
    bolt.trails = []; // particles.clear() ya eliminó los emisores
  }
  bulletTrails = [];
  state.celebration = 0;
  state.celebrationTimer = 0;
  particles.clear();
  rainEmitter = null;
  void music.play('bgm', MUSIC_VOLUME, true);
  setRainMode(1);
  Object.assign(ring, { spin: 0, offsetX: 0, offsetZ: 0, tiltX: 0, tiltZ: 0 });
  Object.assign(tankMotion, { velLocalX: 0, velLocalZ: 0, yawRate: 0 });
}

// ---------------------------------------------------------------------------
// Entrada: teclas sostenidas (keysDown) y pulsaciones de un frame (keysPressed), por KeyboardEvent.code
// ---------------------------------------------------------------------------

const keysDown = new Set<string>();
const keysPressed = new Set<string>();
const PREVENT_DEFAULT_KEYS = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

// ---------------------------------------------------------------------------
const SECRET_SEQUENCE = ['KeyC', 'KeyA', 'KeyT'] as const;
const secretBuffer: string[] = [];
// ---------------------------------------------------------------------------

function setupInput(): void {
  window.addEventListener('keydown', (e) => {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return; // mantener una tecla cuenta como una pulsación
    keysDown.add(e.code);
    keysPressed.add(e.code);
    secretBuffer.push(e.code);
    if (secretBuffer.length > SECRET_SEQUENCE.length) {
      secretBuffer.shift();
    }
    if (
      secretBuffer.length === SECRET_SEQUENCE.length &&
      SECRET_SEQUENCE.every((code, i) => secretBuffer[i] === code)
    ) {
      secretBuffer.length = 0;
      const stage = document.getElementById('stage');
      if (stage) triggerEasterEgg(stage); // Se ejecuta en el mismo gesto de tecla
    }
  });
  window.addEventListener('keyup', (e) => keysDown.delete(e.code));
  // Si la ventana pierde el foco con una tecla presionada, el keyup nunca llega.
  window.addEventListener('blur', () => {
    keysDown.clear();
    secretBuffer.length = 0;
  });
}

/** Lo que el jugador quiere hacer en este frame, ya interpretado. */
const input = {
  move: 0, // W +1 avanza, S -1 retrocede
  turn: 0, // A +1 gira a la izquierda, D -1 a la derecha
  turretTurn: 0, // ← +1, → -1
  tilt: 0, // ↑ +1 sube el cañón, ↓ -1 lo baja
  fire: false,
  reset: false,
  selectPower: null as PowerLevel | null,
  cyclePower: false,
  nextCamera: false,
  nextColor: false,
  // Teclas de prueba de efectos: lanzan el efecto sin esperar a que ocurra en el juego.
  fxSparks: false, // Q
  fxExplosion: false, // E
  fxCelebrate: false, // T
  fxPlasma: false, // Y
  cycleRain: false, // Tecla L: ligera -> intensa -> apagada
  easterEgg: false, // algo algo
};

const axis = (positive: string, negative: string) => (keysDown.has(positive) ? 1 : 0) - (keysDown.has(negative) ? 1 : 0);

function processInput(): void {
  input.move = axis('KeyW', 'KeyS');
  input.turn = axis('KeyA', 'KeyD');
  input.turretTurn = axis('ArrowLeft', 'ArrowRight');
  input.tilt = axis('ArrowUp', 'ArrowDown');
  input.fire = keysPressed.has('Space');
  input.reset = keysPressed.has('KeyR');
  input.cyclePower = keysPressed.has('KeyF');
  input.nextCamera = keysPressed.has('KeyC');
  input.nextColor = keysPressed.has('KeyV');
  input.fxSparks = keysPressed.has('KeyQ');
  input.fxExplosion = keysPressed.has('KeyE');
  input.fxCelebrate = keysPressed.has('KeyT');
  input.fxPlasma = keysPressed.has('KeyY');
  input.cycleRain = keysPressed.has('KeyL');
  if (keysPressed.has('Digit1') || keysPressed.has('Numpad1')) input.selectPower = 1;
  else if (keysPressed.has('Digit2') || keysPressed.has('Numpad2')) input.selectPower = 2;
  else if (keysPressed.has('Digit3') || keysPressed.has('Numpad3')) input.selectPower = 3;
  else input.selectPower = null;
  // Destruido: no se puede mover, apuntar ni disparar. R, C, V y la fuerza siguen funcionando.
  if (state.destroyed) {
    input.move = 0;
    input.turn = 0;
    input.turretTurn = 0;
    input.tilt = 0;
    input.fire = false;
  }
  keysPressed.clear();
}

// ---------------------------------------------------------------------------
// Árbol de escena
// ---------------------------------------------------------------------------

interface World {
  root: SceneNode;
  tank: SceneNode; // raíz del tanque: posición, flotación y rumbo
  ring: SceneNode; // anillo triangular: desplazamiento, inclinación y giro por inercia
  turret: SceneNode; // gira con ← →
  barrelPivot: SceneNode; // sube y baja con ↑ ↓
  muzzle: SceneNode; // punta del cañón: origen del disparo y de la cámara en primera persona
  bullet: SceneNode;
  previewDots: SceneNode[];
  targets: SceneNode[];
  enemies: { root: SceneNode; head: SceneNode; barrelPivot: SceneNode; charge: SceneNode }[];
  plasma: { core: SceneNode; halo: SceneNode }[]; // dos nodos por rayo: núcleo brillante y halo aditivo
  tankMaterial: Material;
  skybox: SceneNode;
  billboards: BillboardEntry[];
}

interface BillboardEntry {
  node: SceneNode;
  x: number;
  z: number;
  scaleX: number;
  scaleY: number;
}

interface BillboardSpec {
  x: number;
  z: number;
  texture: WebGLTexture;
  scaleX: number;
  scaleY: number;
}

interface Meshes {
  box: Mesh;
  wedge: Mesh;
  sphere: Mesh;
  cylinder: Mesh;
  plane: Mesh;
  ring: Mesh;
  skyFace: Mesh;
  billboard: Mesh;
  obstacles: Mesh[]; // una malla por obstáculo (de su tamaño real), en el orden de OBSTACLES
}

interface Textures {
  crate: WebGLTexture; // procedural (cratePixels)
  brick: WebGLTexture; // procedural (brickPixels)
  sky: WebGLTexture;
  tank: WebGLTexture;
  floor1: WebGLTexture;
  corruption1: WebGLTexture;
  triangleFloor: WebGLTexture;
  energyVeinFloor: WebGLTexture;
  diamondFloor: WebGLTexture;
  bloomingFlowers: WebGLTexture;
  evilRoots: WebGLTexture;
  evilRoots2: WebGLTexture;
  evilTower: WebGLTexture;
  evilTower2: WebGLTexture;
  tree1: WebGLTexture;
  tree2: WebGLTexture;
  flowerGood1: WebGLTexture;
  flowerGood2: WebGLTexture;
  flowerGood3: WebGLTexture;
  flowerBad1: WebGLTexture;
  flowerBad2: WebGLTexture;
  flowerBad3: WebGLTexture;
  flowerBad4: WebGLTexture;
  flowerBad5: WebGLTexture;
  flowerBad6: WebGLTexture;
  flowerBad7: WebGLTexture;
}

const lit = (color: RGBA): Material => ({ color, texture: null, lit: true });
const glow = (color: RGBA): Material => ({ color, texture: null, lit: false });

/** Crea un nodo con malla y una transformación local fija (la escala solo afecta a la malla, no a sus hermanos). */
function part(name: string, mesh: Mesh, material: Material, build: (m: mat4) => void): SceneNode {
  const node = new SceneNode(name, mesh, material);
  build(node.local);
  return node;
}

function buildSkybox(skyFaceMesh: Mesh, skyTexture: WebGLTexture): SceneNode {
  const skyMat: Material = { color: [1, 1, 1, 1], texture: skyTexture, lit: false };
  // Orden: +X, -X, +Y, -Y, +Z, -Z
  const rotations: readonly ((m: mat4) => void)[] = [
    (m) => mat4.rotateY(m, m, -Math.PI / 2), // +X
    (m) => mat4.rotateY(m, m, Math.PI / 2),  // -X
    (m) => mat4.rotateX(m, m, Math.PI / 2),  // +Y
    (m) => mat4.rotateX(m, m, -Math.PI / 2), // -Y
    () => {},                               // -Z base
    (m) => mat4.rotateY(m, m, Math.PI),     // +Z
  ];

  const skybox = new SceneNode('skybox');
  rotations.forEach((rot, idx) => {
    const face = new SceneNode(`sky-cara-${idx}`, skyFaceMesh, skyMat);
    mat4.scale(face.local, face.local, [SKYBOX_SIZE, SKYBOX_SIZE, SKYBOX_SIZE]);
    rot(face.local);
    skybox.add(face);
  });
  return skybox;
}

function buildTank(meshes: Meshes, tankMaterial: Material) {
  const dark = lit(COLORS.DARK_METAL);
  const glowMat = glow(COLORS.GLOW);
  const [hw, hh, hl] = HULL_SIZE;

  // Casco: caja + blindaje inclinado (cuña triangular) + propulsores circulares debajo.
  const hull = new SceneNode('casco').add(
    part('casco-malla', meshes.box, tankMaterial, (m) => mat4.scale(m, m, HULL_SIZE)),
    part('nariz', meshes.wedge, tankMaterial, (m) => {
      mat4.translate(m, m, [0, -hh / 2, -hl / 2]);
      mat4.scale(m, m, [hw, hh, NOSE_LENGTH]);
    }),
  );
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      hull.add(
        part('propulsor', meshes.cylinder, glowMat, (m) => {
          mat4.translate(m, m, [x * hw * 0.32, -hh / 2, z * hl * 0.32]);
          mat4.rotateX(m, m, -Math.PI / 2); // el eje del cilindro (-Z) pasa a apuntar hacia abajo
          mat4.scale(m, m, [THRUSTER_RADIUS, THRUSTER_RADIUS, 0.08]);
        }),
      );
    }
  }

  // Anillo triangular horizontal: su matriz local se recalcula cada frame según el movimiento del tanque.
  const ring = new SceneNode('anillo').add(
    new SceneNode('anillo-malla', meshes.ring, glow(COLORS.RING)),
  );

  // Cañón: pivote (elevación) -> tubo, boca y punta.
  const muzzle = new SceneNode('punta');
  mat4.translate(muzzle.local, muzzle.local, [0, 0, -BARREL_LENGTH]);
  const barrelPivot = new SceneNode('pivote-cañon').add(
    part('tubo', meshes.cylinder, dark, (m) => mat4.scale(m, m, [BARREL_RADIUS, BARREL_RADIUS, BARREL_LENGTH])),
    part('boca', meshes.cylinder, glowMat, (m) => {
      mat4.translate(m, m, [0, 0, -BARREL_LENGTH + 0.12]);
      mat4.scale(m, m, [BARREL_RADIUS * 1.5, BARREL_RADIUS * 1.5, 0.12]);
    }),
    muzzle,
  );

  // Torreta: base cilíndrica + cúpula + cañón. Su matriz local (giro) se recalcula cada frame.
  const turret = new SceneNode('torreta').add(
    part('torreta-base', meshes.cylinder, tankMaterial, (m) => {
      mat4.rotateX(m, m, Math.PI / 2); // eje del cilindro hacia arriba
      mat4.scale(m, m, [TURRET_RADIUS, TURRET_RADIUS, TURRET_HEIGHT]);
    }),
    part('cupula', meshes.sphere, tankMaterial, (m) => {
      mat4.translate(m, m, [0, TURRET_HEIGHT, 0.05]);
      mat4.scale(m, m, [DOME_RADIUS, DOME_RADIUS * 0.6, DOME_RADIUS]);
    }),
    barrelPivot,
  );

  const tank = new SceneNode('tanque').add(hull, ring, turret);
  return { tank, ring, turret, barrelPivot, muzzle };
}

function buildEnemy(meshes: Meshes, textures: Textures, position: readonly [number, number, number], index: number) {
  const baseTex = index % 2 === 0 ? textures.evilRoots : textures.evilRoots2;
  const bodyTex = index % 2 === 0 ? textures.evilTower : textures.evilTower2;

  // Color blanco [1, 1, 1, 1] con lit: true para que la luz ilumine la textura sin oscurecerla en exceso
  const baseMat: Material = { color: [1, 1, 1, 1], texture: baseTex, lit: true, uvRepeat: [6, 3] };
  const bodyMat: Material = { color: [1, 1, 1, 1], texture: bodyTex, lit: true, uvRepeat: [4, 4] };
  const dark = lit(COLORS.DARK_METAL);
  const glowMat = glow(COLORS.ENEMY_GLOW);

  // Esfera de energía que crece en la boca mientras la torreta carga el disparo (mezcla aditiva; la escala la fija update).
  const charge = new SceneNode('plasma-glow-carga', meshes.sphere, {
    color: PLASMA_CHARGE_COLOR,
    texture: null,
    lit: false,
    additive: true,
  });
  charge.visible = false;

  const barrelPivot = new SceneNode('enemigo-pivote');
  mat4.translate(barrelPivot.local, barrelPivot.local, [0, 0.1, 0]);
  barrelPivot.add(
    charge,
    part('enemigo-tubo', meshes.cylinder, dark, (m) => mat4.scale(m, m, [0.1, 0.1, ENEMY_BARREL_LENGTH])),
    part('enemigo-boca', meshes.cylinder, glowMat, (m) => {
      mat4.translate(m, m, [0, 0, -ENEMY_BARREL_LENGTH + 0.1]);
      mat4.scale(m, m, [0.14, 0.14, 0.1]);
    }),
  );
  const head = new SceneNode('enemigo-cabeza').add(
    part('enemigo-cabeza-malla', meshes.sphere, bodyMat, (m) =>
      mat4.scale(m, m, [ENEMY_HEAD_RADIUS, ENEMY_HEAD_RADIUS * 0.8, ENEMY_HEAD_RADIUS]),
    ),
    part('enemigo-ojo', meshes.sphere, glowMat, (m) => {
      mat4.translate(m, m, [0, 0.15, -ENEMY_HEAD_RADIUS * 0.85]);
      mat4.scale(m, m, [0.12, 0.08, 0.08]);
    }),
    barrelPivot,
  );
  const root = new SceneNode('torreta-enemiga').add(
    part('enemigo-base', meshes.cylinder, baseMat, (m) => {
      mat4.rotateX(m, m, Math.PI / 2);
      mat4.scale(m, m, [ENEMY_BASE_RADIUS, ENEMY_BASE_RADIUS, ENEMY_BASE_HEIGHT]);
    }),
    part('enemigo-franja', meshes.cylinder, glowMat, (m) => {
      mat4.translate(m, m, [0, ENEMY_BASE_HEIGHT * 0.6, 0]);
      mat4.rotateX(m, m, Math.PI / 2);
      mat4.scale(m, m, [ENEMY_BASE_RADIUS * 1.04, ENEMY_BASE_RADIUS * 1.04, 0.08]);
    }),
    head,
  );
  mat4.fromTranslation(root.local, position);
  mat4.fromTranslation(head.local, [0, ENEMY_BASE_HEIGHT + ENEMY_HEAD_RADIUS * 0.6, 0]);
  return { root, head, barrelPivot, charge };
}

function buildWorld(meshes: Meshes, textures: Textures): World {
  const root = new SceneNode('mundo');

  const skybox = buildSkybox(meshes.skyFace, textures.sky);
  root.add(skybox);

  const floorMat: Material = {
  color: [1, 1, 1, 1],
  texture: textures.floor1 ?? null,
  lit: false,
  uvRepeat: [FLOOR_REPEAT, FLOOR_REPEAT],
  };

  root.add(new SceneNode('suelo', meshes.plane, floorMat));
  const grid = new SceneNode('cuadricula');
  const gridMat = glow([0.2, 0.45, 0.6, 1]);
  for (let c = -GROUND_SIZE / 2; c <= GROUND_SIZE / 2; c += 4) {
    grid.add(
      part('linea-x', meshes.box, gridMat, (m) => {
        mat4.translate(m, m, [0, 0.005, c]);
        mat4.scale(m, m, [GROUND_SIZE, 0.01, 0.05]);
      }),
      part('linea-z', meshes.box, gridMat, (m) => {
        mat4.translate(m, m, [c, 0.005, 0]);
        mat4.scale(m, m, [0.05, 0.01, GROUND_SIZE]);
      }),
    );
  }
  root.add(grid);

  const billboards: BillboardEntry[] = [];

  const billboardSpecs: BillboardSpec[] = [
    // Árboles
    { x: 6, z: 10, texture: textures.tree1, scaleX: 4.4, scaleY: 6.0 },
    { x: -10, z: 8, texture: textures.tree2, scaleX: 4.0, scaleY: 6.0 },
    { x: 9, z: -13, texture: textures.tree2, scaleX: 3.6, scaleY: 7.2 },
    { x: -16, z: -7, texture: textures.tree1, scaleX: 3.6, scaleY: 4.2 },

    // Flores (más bajas y compactas que los árboles)
    { x: 3, z: 9, texture: textures.flowerGood1, scaleX: 0.5, scaleY: 0.5 },
    { x: -5, z: 5, texture: textures.flowerGood2, scaleX: 0.5, scaleY: 0.5 },
    { x: 8, z: 2, texture: textures.flowerGood3, scaleX: 0.5, scaleY: 0.5 },
    { x: -8, z: -3, texture: textures.flowerBad1, scaleX: 0.5, scaleY: 0.5 },
    { x: 4, z: -8, texture: textures.flowerBad2, scaleX: 0.5, scaleY: 0.5 },
    { x: -3, z: -12, texture: textures.flowerBad3, scaleX: 0.5, scaleY: 0.5 },
    { x: -2, z: -10, texture: textures.flowerBad4, scaleX: 0.5, scaleY: 0.5 },
    { x: -6, z: -4, texture: textures.flowerBad5, scaleX: 0.5, scaleY: 0.5 },
    { x: 1, z: -14, texture: textures.flowerBad6, scaleX: 0.5, scaleY: 0.5 },
    { x: -9, z: -14, texture: textures.flowerBad7, scaleX: 0.5, scaleY: 0.5 },
  ];

  billboardSpecs.forEach((spec, idx) => {
    const mat: Material = {
      color: [1, 1, 1, 1],
      texture: spec.texture,
      lit: false,
      transparent: true,
    };
    const node = part(`billboard-${idx}`, meshes.billboard, mat, (m) => {
      mat4.translate(m, m, [spec.x, 0.01, spec.z]);
      mat4.scale(m, m, [spec.scaleX, spec.scaleY, 1]);
    });
    root.add(node);
    billboards.push({
      node,
      x: spec.x,
      z: spec.z,
      scaleX: spec.scaleX,
      scaleY: spec.scaleY,
    });
  });

  const transitionMat: Material = {
  color: [1, 1, 1, 1],
  texture: textures.corruption1 ?? null,
  lit: false,
  };

  for (const [idx, pos] of ENEMY_POSITIONS.entries()) {
    const transitionPatch = part(`transicion-torre-${idx}`, meshes.box, transitionMat, (m) => {
      mat4.translate(m, m, [pos[0], 0.008, pos[2]]);
      mat4.rotateY(m, m, Math.PI);
      mat4.scale(m, m, [4.5, 0.01, 4.5]);
    });
    root.add(transitionPatch);
  }

  interface FloorPatchSpec {
    x: number;
    z: number;
    texture: WebGLTexture;
    sizeX: number;
    sizeZ: number;
    rotY?: number;
    uvRepeat?: readonly [number, number];
  }

  const floorPatches: FloorPatchSpec[] = [
    // Parches decorativos de flores (cerca de las flores buenas)
    { x: 3.5, z: 8.5, texture: textures.bloomingFlowers, sizeX: 2.5, sizeZ: 2.5 },
    { x: -5.5, z: 5.5, texture: textures.bloomingFlowers, sizeX: 2.2, sizeZ: 2.2, rotY: Math.PI / 2 },
    { x: 7.5, z: 2.5, texture: textures.bloomingFlowers, sizeX: 2.0, sizeZ: 2.0, rotY: Math.PI },

    // Veta de energía (se repite a lo largo de una franja)
    { x: 0, z: 4, texture: textures.energyVeinFloor, sizeX: 1.5, sizeZ: 8.0, uvRepeat: [1, 5] },

    // Baldosas triangulares y de diamante
    { x: 0, z: 10, texture: textures.triangleFloor, sizeX: 3.0, sizeZ: 3.0 },
    { x: -9, z: 9, texture: textures.diamondFloor, sizeX: 2.5, sizeZ: 2.5, rotY: Math.PI / 4 },
  ];

  floorPatches.forEach((patch, idx) => {
    const mat: Material = {
      color: [1, 1, 1, 1],
      texture: patch.texture,
      lit: false,
      uvRepeat: patch.uvRepeat,
    };
    const node = part(`parche-suelo-${idx}`, meshes.box, mat, (m) => {
      mat4.translate(m, m, [patch.x, 0.006, patch.z]);
      if (patch.rotY) mat4.rotateY(m, m, patch.rotY);
      mat4.scale(m, m, [patch.sizeX, 0.01, patch.sizeZ]);
    });
    root.add(node);
  });

  // Obstáculos (cobertura): cada uno es un nodo con su malla de tamaño real, apoyado en el suelo.
  // La textura es de ladrillo para las paredes y de madera para las cajas; con luz, para que tengan volumen.
  const obstacleGroup = new SceneNode('obstaculos');
  OBSTACLES.forEach((spec, i) => {
    const material: Material = {
      color: [1, 1, 1, 1],
      texture: spec.kind === 'crate' ? textures.crate : textures.brick,
      lit: true,
    };
    const node = new SceneNode(`${spec.kind}-${i}`, meshes.obstacles[i], material);
    mat4.fromTranslation(node.local, [spec.position[0], GROUND_Y + spec.size[1] / 2, spec.position[1]]);
    obstacleGroup.add(node);
  });
  root.add(obstacleGroup);

  const tankMaterial: Material = {
  color: TANK_COLORS[0],
  texture: textures.tank,
  lit: true,
  uvRepeat: [2, 2],
  transparent: true,
  };
  
  const tankParts = buildTank(meshes, tankMaterial);
  root.add(tankParts.tank);

  const enemies = ENEMY_POSITIONS.map((p, i) => buildEnemy(meshes, textures, p, i));
  root.add(...enemies.map((e) => e.root));

  const targets = TARGET_POSITIONS.map((p) =>
    part('objetivo', meshes.sphere, lit(COLORS.TARGET), (m) => {
      mat4.translate(m, m, p);
      mat4.scale(m, m, [TARGET_RADIUS, TARGET_RADIUS, TARGET_RADIUS]);
    }),
  );
  root.add(...targets);

  // La bala y la vista previa cuelgan de la raíz: su matriz local ya está en coordenadas de mundo.
  const bullet = new SceneNode('bala', meshes.sphere, glow(COLORS.BULLET));
  const previewDots = Array.from(
    { length: PREVIEW_POINTS_COUNT },
    () => new SceneNode('trayectoria', meshes.sphere, lit(COLORS.PREVIEW)),
  );
  root.add(bullet, ...previewDots);

  // Pool de rayos de plasma: núcleo opaco y brillante + halo aditivo. Se crean ocultos; update los coloca.
  const plasma = Array.from({ length: PLASMA_POOL }, (_, i) => {
    const core = new SceneNode(`plasma-nucleo-${i}`, meshes.cylinder, glow(PLASMA_CORE_COLOR));
    const halo = new SceneNode(`plasma-glow-${i}`, meshes.cylinder, {
      color: PLASMA_GLOW_COLOR,
      texture: null,
      lit: false,
      additive: true,
    });
    core.visible = false;
    halo.visible = false;
    root.add(core, halo);
    return { core, halo };
  });

  return { root, skybox, billboards, ...tankParts, bullet, previewDots, targets, enemies, plasma, tankMaterial };
}

// ---------------------------------------------------------------------------
// Simulación
// ---------------------------------------------------------------------------

/** Caja de colisión de cada torreta enemiga (su base cilíndrica envuelta en una AABB). */
const enemyBoxes: AABB[] = ENEMY_POSITIONS.map((p) =>
  aabbFromCenter([p[0], p[1] + ENEMY_BASE_HEIGHT / 2, p[2]], [ENEMY_BASE_RADIUS, ENEMY_BASE_HEIGHT / 2, ENEMY_BASE_RADIUS]),
);
const aliveEnemyBoxes = () => enemyBoxes.filter((_, i) => state.enemiesAlive[i]);

/** Caja de colisión de cada obstáculo (cajas y paredes). Son estáticas, así que se calculan una sola vez. */
const obstacleBoxes: AABB[] = OBSTACLES.map((o) =>
  aabbFromCenter([o.position[0], GROUND_Y + o.size[1] / 2, o.position[1]], [o.size[0] / 2, o.size[1] / 2, o.size[2] / 2]),
);

/** Vector "hacia adelante" (-Z local) para un rumbo en radianes. */
const forwardOf = (yaw: number): Vec3 => [-Math.sin(yaw), 0, -Math.cos(yaw)];

/** Diferencia angular en (-π, π]: para girar siempre por el camino más corto. */
function angleDelta(from: number, to: number): number {
  let d = (to - from) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

function moveTank(dt: number): void {
  const startX = state.tankX;
  const startZ = state.tankZ;
  const yawRate = input.turn * TANK_TURN_SPEED_DEG * DEG;
  state.tankYaw += yawRate * dt;
  const f = forwardOf(state.tankYaw);
  state.tankX += f[0] * input.move * TANK_SPEED * dt;
  state.tankZ += f[2] * input.move * TANK_SPEED * dt;

  // Colisión con las torretas enemigas y con los obstáculos. Se revisa solo el plano del suelo (GROUND_AXES):
  // el empuje es siempre en x o z. Como el empuje saca al tanque por el eje de menor solape y el otro eje
  // sigue avanzando, el tanque se desliza a lo largo de las paredes en vez de quedarse pegado.
  for (const box of [...aliveEnemyBoxes(), ...obstacleBoxes]) {
    const tankBox = aabbFromCenter([state.tankX, 0, state.tankZ], [TANK_HALF_EXTENT, 10, TANK_HALF_EXTENT]);
    const [hit, push] = intersectAABB(tankBox, box, GROUND_AXES);
    if (hit) {
      state.tankX += push[0];
      state.tankZ += push[2];
    }
  }
  state.tankX = clamp(state.tankX, -ARENA_LIMIT, ARENA_LIMIT);
  state.tankZ = clamp(state.tankZ, -ARENA_LIMIT, ARENA_LIMIT);

  // Velocidad real (incluye choques y bordes), pasada del mundo a los ejes locales del tanque: rotación por -yaw.
  if (dt > 0) {
    const vx = (state.tankX - startX) / dt;
    const vz = (state.tankZ - startZ) / dt;
    const c = Math.cos(state.tankYaw);
    const s = Math.sin(state.tankYaw);
    tankMotion.velLocalX = c * vx - s * vz;
    tankMotion.velLocalZ = s * vx + c * vz; // negativa al avanzar (el frente es -Z)
    tankMotion.yawRate = yawRate;
  }
}

/**
 * Inercia del anillo. Objetivos: desplazamiento opuesto a la velocidad local, inclinación opuesta al empuje
 * y giro opuesto al del tanque. El desplazamiento y la inclinación se acercan a su objetivo con un suavizado
 * exponencial (independiente de los FPS); sin movimiento el objetivo es 0 y el anillo vuelve al centro.
 */
function updateRing(dt: number): void {
  ring.spin -= RING_COUNTER_SPIN * tankMotion.yawRate * dt;
  const k = 1 - Math.exp(-RING_RESPONSE * dt);
  const maxTilt = RING_TILT_MAX_DEG * DEG;
  const targetX = -tankMotion.velLocalX * RING_LAG;
  const targetZ = -tankMotion.velLocalZ * RING_LAG;
  // Al avanzar (-Z) el frente del anillo se levanta; al girar se inclina hacia afuera de la curva.
  const targetTiltX = clamp(-tankMotion.velLocalZ * RING_TILT_PER_SPEED_DEG * DEG, -maxTilt, maxTilt);
  const targetTiltZ = clamp(
    (-tankMotion.yawRate / DEG) * RING_TILT_PER_TURN_DEG * DEG + tankMotion.velLocalX * RING_TILT_PER_SPEED_DEG * DEG,
    -maxTilt,
    maxTilt,
  );
  ring.offsetX += (targetX - ring.offsetX) * k;
  ring.offsetZ += (targetZ - ring.offsetZ) * k;
  ring.tiltX += (targetTiltX - ring.tiltX) * k;
  ring.tiltZ += (targetTiltZ - ring.tiltZ) * k;
}

function applyInput(dt: number): void {
  if (input.reset) {
    resetGame();
    return;
  }
  if (input.fxSparks || input.fxExplosion || input.fxCelebrate) {
    const f = forwardOf(state.tankYaw + state.turretYaw);
    const ahead = (distance: number, y: number): Vec3 => [state.tankX + f[0] * distance, y, state.tankZ + f[2] * distance];
    if (input.fxSparks) burstGroup(particles, BULLET_IMPACT, ahead(5, GROUND_Y + 0.05), UP);
    if (input.fxExplosion) burstGroup(particles, EXPLOSION, ahead(9, 0.9), UP);
    if (input.fxCelebrate) startCelebration();
  }
  if (input.nextCamera) state.camera = ((state.camera + 1) % 3) as CameraMode;
  if (input.nextColor) state.colorIndex = (state.colorIndex + 1) % TANK_COLORS.length;
  if (input.selectPower !== null) state.powerLevel = input.selectPower;
  if (input.cyclePower) state.powerLevel = ((state.powerLevel % 3) + 1) as PowerLevel;

  moveTank(dt);
  updateRing(dt);
  state.turretYaw += input.turretTurn * TURRET_TURN_SPEED_DEG * DEG * dt;
  state.elevationDeg = clamp(
    state.elevationDeg + input.tilt * ELEVATION_SPEED_DEG * dt,
    ELEVATION_MIN_DEG,
    ELEVATION_MAX_DEG,
  );
}

/** Las torretas enemigas giran hacia el tanque con una velocidad máxima. */
function aimEnemies(dt: number): void {
  ENEMY_POSITIONS.forEach((p, i) => {
    const desired = Math.atan2(-(state.tankX - p[0]), -(state.tankZ - p[2]));
    const step = ENEMY_TURN_SPEED_DEG * DEG * dt;
    state.enemyYaw[i] += clamp(angleDelta(state.enemyYaw[i], desired), -step, step);
    state.enemyAimError[i] = Math.abs(angleDelta(state.enemyYaw[i], desired)); // cuánto le falta para apuntar bien
  });
}

/** Origen y dirección del disparo, leídos de la matriz de mundo de la punta del cañón. */
function muzzleRay(world: World, origin: Vec3, direction: Vec3): void {
  const m = world.muzzle.world;
  const dir = vec3.normalize(vec3.create(), [-m[8], -m[9], -m[10]]); // -Z local en coordenadas de mundo
  direction[0] = dir[0];
  direction[1] = dir[1];
  direction[2] = dir[2];
  origin[0] = m[12] + dir[0] * BULLET_RADIUS;
  origin[1] = m[13] + dir[1] * BULLET_RADIUS;
  origin[2] = m[14] + dir[2] * BULLET_RADIUS;
}

// ---------------------------------------------------------------------------
// Ataque de plasma de las torretas enemigas
//   Cada torreta espera su turno, CARGA (la boca brilla: es la advertencia) y dispara un rayo en la dirección
//   en la que apunta su cañón. El rayo no se adelanta al tanque, así que moverse de lado lo esquiva. Los
//   obstáculos lo bloquean (cobertura), igual que a la bala del jugador.
// ---------------------------------------------------------------------------

/** Caja donde un rayo cuenta como impacto en el tanque. A diferencia de la de colisión del suelo, incluye la altura. */
const tankHitBox = (): AABB =>
  aabbFromCenter([state.tankX, TANK_HIT_CENTER_Y, state.tankZ], [TANK_HALF_EXTENT, TANK_HIT_HALF_HEIGHT, TANK_HALF_EXTENT]);

const randomBetween = (range: readonly [number, number]) => range[0] + Math.random() * (range[1] - range[0]);

/** Boca del cañón enemigo y dirección en la que apunta, leídas de la matriz de mundo de su pivote. */
function enemyMuzzle(world: World, i: number, origin: Vec3, direction: Vec3): void {
  const m = world.enemies[i].barrelPivot.world;
  const dir = vec3.normalize(vec3.create(), [-m[8], -m[9], -m[10]]);
  for (let k = 0; k < 3; k++) {
    direction[k] = dir[k];
    origin[k] = m[12 + k] + dir[k] * ENEMY_BARREL_LENGTH;
  }
}

/** Saca un rayo libre del conjunto. Su centro empieza medio rayo adelante de la boca: la cola sale justo del cañón. */
function fireEnemy(origin: Vec3, direction: Vec3, friendly = false): void {
  const bolt = state.plasma.find((b) => !b.active);
  if (!bolt) return; // todos en el aire: se pierde este disparo
  bolt.active = true;
  bolt.friendly = friendly;
  bolt.age = 0;
  for (let k = 0; k < 3; k++) {
    bolt.pos[k] = origin[k] + direction[k] * (PLASMA_LENGTH / 2);
    bolt.vel[k] = direction[k] * PLASMA_SPEED;
  }
  sfx.play('enemyShoot', SFX_VOLUME * 0.8, 0.08);
}

function updateEnemyFire(dt: number, world: World): void {
  const target: Vec3 = [state.tankX, TANK_HIT_CENTER_Y, state.tankZ];
  const origin: Vec3 = [0, 0, 0];
  const direction: Vec3 = [0, 0, 0];
  for (let i = 0; i < ENEMY_POSITIONS.length; i++) {
    if (!state.enemiesAlive[i] || state.destroyed) {
      state.enemyCharge[i] = 0;
      continue;
    }
    enemyMuzzle(world, i, origin, direction);
    const p = ENEMY_POSITIONS[i];
    const inRange = Math.hypot(state.tankX - p[0], state.tankZ - p[2]) <= ENEMY_FIRE_RANGE;
    // Línea de tiro: dispara solo si ninguna caja o pared se interpone entre su boca y el tanque.
    const clear = inRange && !obstacleBoxes.some((box) => segmentIntersectsAABB(origin, target, box));

    if (state.enemyCharge[i] > 0) {
      if (!clear) {
        // Perdió al tanque de vista mientras cargaba: cancela y espera un momento.
        state.enemyCharge[i] = 0;
        state.enemyTimer[i] = 0.5;
        continue;
      }
      state.enemyCharge[i] += dt;
      // Dispara cuando terminó de cargar Y su cañón ya apunta bien (si le falta girar, espera con la carga llena).
      if (state.enemyCharge[i] >= ENEMY_CHARGE_TIME && state.enemyAimError[i] <= ENEMY_AIM_TOLERANCE_DEG * DEG) {
        fireEnemy(origin, direction);
        state.enemyCharge[i] = 0;
        state.enemyTimer[i] = randomBetween(ENEMY_FIRE_INTERVAL);
      }
    } else {
      state.enemyTimer[i] -= dt;
      if (state.enemyTimer[i] <= 0 && clear) state.enemyCharge[i] = Math.max(dt, 1e-4); // empieza a cargar
    }
  }
}

type PlasmaEnd = 'tank' | 'wall' | 'ground' | 'expired';

/** Único lugar donde termina un rayo. Aquí se engancharán las partículas de impacto (chispas, humo) de la Fase 3. */
function endPlasma(bolt: PlasmaBolt, kind: PlasmaEnd): void {
  bolt.active = false;
  // Las chispas salen hacia donde vino el rayo (contra el tanque o una pared) o hacia arriba (contra el suelo).
  const speed = Math.hypot(bolt.vel[0], bolt.vel[1], bolt.vel[2]) || 1;
  const back: Vec3 = [-bolt.vel[0] / speed, -bolt.vel[1] / speed, -bolt.vel[2] / speed];
  if (kind === 'tank') {
    state.health = Math.max(0, state.health - 1);
    state.hitFlash = TANK_HIT_FLASH;
    burstGroup(particles, PLASMA_IMPACT, bolt.pos, back);
    if (state.health === 0) {
      state.destroyed = true;
      burstGroup(particles, EXPLOSION, [state.tankX, HOVER_HEIGHT + 0.3, state.tankZ], UP, 1.6);
      setRainMode(2);
      void music.play('lose', MUSIC_VOLUME * 2, false);
    }
  } else if (kind === 'wall') {
    burstGroup(particles, PLASMA_SURFACE_IMPACT, bolt.pos, back);
  } else if (kind === 'ground') {
    burstGroup(particles, PLASMA_SURFACE_IMPACT, [bolt.pos[0], GROUND_Y + 0.05, bolt.pos[2]], UP);
  }
}

// ---------------------------------------------------------------------------
// Efectos de partículas del juego (explosiones, celebración)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Estelas de los proyectiles (emisores continuos anclados)
// ---------------------------------------------------------------------------

const trailPosition: Vec3 = [0, 0, 0];

/** Crea un emisor continuo por cada efecto del grupo, todos en la misma posición. */
function attachTrails(group: readonly EffectConfig[], position: Vec3): ParticleEmitter[] {
  return group.map((effect) => particles.emitter(effect, position, UP));
}

/** Mueve los emisores a position. */
function moveTrails(trails: ParticleEmitter[], position: Vec3): void {
  for (const e of trails) e.moveTo(position);
}

/** Los emisores emiten su último tramo hasta position y se eliminan. Devuelve la lista vacía. */
function finishTrails(trails: ParticleEmitter[], position: Vec3): ParticleEmitter[] {
  for (const e of trails) {
    e.moveTo(position);
    e.finish();
  }
  return [];
}

/**
 * Una vez por cuadro, después de mover los proyectiles: crea la estela cuando un proyectil sale, la mueve
 * mientras vuela y la cierra cuando termina. La posición de la bala se calcula con su tiempo de vuelo
 * (no con ballPosition, que puede ser de un disparo anterior si este cuadro no corrió ningún paso).
 */
function syncTrails(): void {
  if (state.flight !== null) {
    flightPosition(state.flight, trailPosition);
    if (bulletTrails.length === 0) bulletTrails = attachTrails(BULLET_TRAIL, trailPosition);
    else moveTrails(bulletTrails, trailPosition);
  } else if (bulletTrails.length > 0) {
    bulletTrails = finishTrails(bulletTrails, ballPosition); // ballPosition: donde terminó el último paso
  }
  for (const bolt of state.plasma) {
    if (bolt.active) {
      if (bolt.trails.length === 0) bolt.trails = attachTrails(PLASMA_TRAIL, bolt.pos);
      else moveTrails(bolt.trails, bolt.pos);
    } else if (bolt.trails.length > 0) {
      bolt.trails = finishTrails(bolt.trails, bolt.pos);
    }
  }
}

/** Suma un punto y lanza la explosión en position. Con los 8 destruidos empieza la celebración. */
function registerKill(position: readonly [number, number, number], intensity: number): void {
  state.score++;
  burstGroup(particles, EXPLOSION, position, UP, intensity);
  sfx.play('destroy', SFX_VOLUME * Math.min(intensity, 1.2), 0.05);
  if (state.score === MAX_SCORE) startCelebration();
}

function startCelebration(): void {
  void music.play('win', MUSIC_VOLUME * 2, false);
  state.celebration = CELEBRATION_SECONDS;
  state.celebrationTimer = 0;
  burstGroup(particles, CONFETTI_BURST, [state.tankX, 1.5, state.tankZ], UP);
}

/** Mientras dura la celebración, lanza un fuego artificial cada 0.45 s, delante del tanque y en lo alto. */
function updateCelebration(dt: number): void {
  if (state.celebration <= 0) return;
  state.celebration -= dt;
  state.celebrationTimer -= dt;
  if (state.celebrationTimer > 0) return;
  state.celebrationTimer = 0.45;
  const f = forwardOf(state.tankYaw + state.turretYaw + (Math.random() - 0.5) * 1.6);
  const distance = 10 + Math.random() * 10;
  const firework = FIREWORKS[Math.floor(Math.random() * FIREWORKS.length)];
  burstGroup(particles, firework, [state.tankX + f[0] * distance, 6 + Math.random() * 4, state.tankZ + f[2] * distance], UP);
}

/** Dirección contraria a la velocidad de la bala del jugador: de donde vino. */
function backOf(flight: Flight): Vec3 {
  const v = flight.velocity;
  const s = Math.hypot(v[0], v[1], v[2]) || 1;
  return [-v[0] / s, -v[1] / s, -v[2] / s];
}

/** Avanza todos los rayos un paso fijo y resuelve sus colisiones. */
function stepPlasma(): void {
  for (const bolt of state.plasma) {
    if (!bolt.active) continue;
    bolt.age += SIM_STEP;
    for (let k = 0; k < 3; k++) bolt.pos[k] += bolt.vel[k] * SIM_STEP;

    const box = aabbFromCenter(bolt.pos, [PLASMA_RADIUS, PLASMA_RADIUS, PLASMA_RADIUS]);
    const outside = Math.abs(bolt.pos[0]) > ARENA_LIMIT + 4 || Math.abs(bolt.pos[2]) > ARENA_LIMIT + 4;
    if (bolt.age > PLASMA_MAX_LIFETIME || outside) {
      endPlasma(bolt, 'expired');
    } else if (obstacleBoxes.some((o) => intersectAABB(box, o)[0])) {
      endPlasma(bolt, 'wall');
    } else if (!bolt.friendly && !state.destroyed && intersectAABB(box, tankHitBox())[0]) {
      endPlasma(bolt, 'tank');
    } else if (bolt.pos[1] <= GROUND_Y + PLASMA_RADIUS) {
      endPlasma(bolt, 'ground');
    }
  }
}

const plasmaUp: Vec3 = [0, 1, 0];
const plasmaSide: Vec3 = [1, 0, 0];
const plasmaTail: Vec3 = [0, 0, 0];
const plasmaTip: Vec3 = [0, 0, 0];

/**
 * Coloca los dos nodos de cada rayo activo. targetTo(cola, punta) deja el eje -Z del cilindro apuntando a lo
 * largo de la velocidad; después se escala a [radio, radio, largo]. El halo es un poco más largo que el núcleo.
 */
function updatePlasmaTransforms(world: World): void {
  world.plasma.forEach(({ core, halo }, i) => {
    const bolt = state.plasma[i];
    core.visible = bolt.active;
    halo.visible = bolt.active;
    if (!bolt.active) return;
    const speed = Math.hypot(bolt.vel[0], bolt.vel[1], bolt.vel[2]);
    const d: Vec3 = [bolt.vel[0] / speed, bolt.vel[1] / speed, bolt.vel[2] / speed];
    const up = Math.abs(d[1]) > 0.99 ? plasmaSide : plasmaUp; // no puede ser paralelo a la dirección
    for (const [node, radius, length] of [
      [core, PLASMA_CORE_RADIUS, PLASMA_LENGTH],
      [halo, PLASMA_GLOW_RADIUS, PLASMA_LENGTH * 1.25],
    ] as const) {
      for (let k = 0; k < 3; k++) {
        plasmaTail[k] = bolt.pos[k] - d[k] * (length / 2);
        plasmaTip[k] = plasmaTail[k] + d[k];
      }
      mat4.targetTo(node.local, plasmaTail, plasmaTip, up);
      mat4.scale(node.local, node.local, [radius, radius, length]);
    }
  });
}

/** Luz puntual roja que acompaña al primer rayo en el aire: ilumina el suelo y el tanque al pasar. */
function updatePlasmaLight(ff: FF): void {
  const bolt = state.plasma.find((b) => b.active);
  if (!bolt) {
    ff.disableLight(1);
    return;
  }
  ff.setLight(1, {
    position: [bolt.pos[0], bolt.pos[1], bolt.pos[2], 1],
    diffuse: PLASMA_LIGHT_COLOR,
    constantAttenuation: 1,
    linearAttenuation: 0.35,
    quadraticAttenuation: 0.12,
  });
  ff.enableLight(1);
}

let accumulator = 0;
const ballPosition: Vec3 = [0, 0, 0];

function stepProjectile(world: World): void {
  const flight = state.flight;
  if (flight === null) return;
  flight.time += SIM_STEP;
  flightPosition(flight, ballPosition);

  // Los obstáculos bloquean el disparo: la bala se detiene y el disparo vuelve a estar disponible.
  // Se revisan primero: una caja o pared delante de un objetivo lo protege (cobertura).
  const bulletAabb = bulletBox(ballPosition);
  for (const obstacle of obstacleBoxes) {
    if (intersectAABB(bulletAabb, obstacle)[0]) {
      burstGroup(particles, BULLET_IMPACT, ballPosition, backOf(flight));
      state.flight = null;
      return;
    }
  }

  for (let i = 0; i < TARGET_POSITIONS.length; i++) {
    if (state.targetsAlive[i] && hitsTarget(ballPosition, TARGET_POSITIONS[i])) {
      state.targetsAlive[i] = false;
      registerKill(TARGET_POSITIONS[i], 0.6);
      state.flight = null;
      return;
    }
  }
  for (let i = 0; i < ENEMY_POSITIONS.length; i++) {
    if (!state.enemiesAlive[i]) continue;
    const head = world.enemies[i].head.world;
    const headHit = hitsTarget(ballPosition, [head[12], head[13], head[14]]);
    if (headHit || intersectAABB(bulletAabb, enemyBoxes[i])[0]) {
      state.enemiesAlive[i] = false;
      registerKill([head[12], head[13], head[14]], 1.2);
      state.flight = null;
      return;
    }
  }
  const out = Math.abs(ballPosition[0]) > GROUND_SIZE || Math.abs(ballPosition[2]) > GROUND_SIZE;
  if (touchesGround(ballPosition) || out) {
    if (!out) burstGroup(particles, BULLET_IMPACT, [ballPosition[0], GROUND_Y + 0.05, ballPosition[2]], UP);
    state.flight = null;
  }
}

/** Matrices locales que dependen del estado. El orden de cada una es traslación, rotación, escala. */
function updateLocalTransforms(world: World): void {
  const hover = HOVER_HEIGHT + HOVER_AMPLITUDE * Math.sin(2 * Math.PI * HOVER_FREQUENCY * state.time);
  const t = world.tank.local;
  mat4.fromTranslation(t, [state.tankX, hover, state.tankZ]);
  mat4.rotateY(t, t, state.tankYaw);

  // Anillo: traslación (retraso por inercia), inclinaciones y al final el giro sobre su eje vertical.
  const r = world.ring.local;
  mat4.fromTranslation(r, [ring.offsetX, 0, ring.offsetZ]);
  mat4.rotateX(r, r, ring.tiltX);
  mat4.rotateZ(r, r, ring.tiltZ);
  mat4.rotateY(r, r, ring.spin);

  const tu = world.turret.local;
  mat4.fromTranslation(tu, [0, HULL_SIZE[1] / 2, 0]);
  mat4.rotateY(tu, tu, state.turretYaw);

  const bp = world.barrelPivot.local;
  mat4.fromTranslation(bp, [0, BARREL_PIVOT_Y, -0.05]);
  mat4.rotateX(bp, bp, state.elevationDeg * DEG);

  // Color del tanque: el elegido con V; rojo que se apaga tras un impacto; gris oscuro si fue destruido.
  const base = TANK_COLORS[state.colorIndex];
  if (state.destroyed) {
    world.tankMaterial.color = TANK_DESTROYED_COLOR;
  } else if (state.hitFlash > 0) {
    const k = state.hitFlash / TANK_HIT_FLASH;
    const mix = (c: number) => base[c] + (TANK_HIT_COLOR[c] - base[c]) * k;
    world.tankMaterial.color = [mix(0), mix(1), mix(2), mix(3)];
  } else {
    world.tankMaterial.color = base;
  }

  world.enemies.forEach((enemy, i) => {
    enemy.root.visible = state.enemiesAlive[i];
    const h = enemy.head.local;
    mat4.fromTranslation(h, [0, ENEMY_BASE_HEIGHT + ENEMY_HEAD_RADIUS * 0.6, 0]);
    mat4.rotateY(h, h, state.enemyYaw[i]);
    // El cañón enemigo se inclina hacia la altura del tanque según la distancia.
    const p = ENEMY_POSITIONS[i];
    const distance = Math.hypot(state.tankX - p[0], state.tankZ - p[2]);
    const pitch = Math.atan2(HOVER_HEIGHT - (ENEMY_BASE_HEIGHT + 0.4), distance);
    const b = enemy.barrelPivot.local;
    mat4.fromTranslation(b, [0, 0.1, 0]);
    mat4.rotateX(b, b, pitch);

    // Esfera de carga: crece y titila durante la carga; oculta el resto del tiempo.
    const charging = state.enemyCharge[i] > 0;
    enemy.charge.visible = charging;
    if (charging) {
      const k = Math.min(state.enemyCharge[i] / ENEMY_CHARGE_TIME, 1);
      const s = 0.06 + 0.26 * k * (1 + 0.15 * Math.sin(state.time * 40));
      mat4.fromTranslation(enemy.charge.local, [0, 0, -ENEMY_BARREL_LENGTH]);
      mat4.scale(enemy.charge.local, enemy.charge.local, [s, s, s]);
    }
  });
  world.targets.forEach((target, i) => (target.visible = state.targetsAlive[i]));
}

/** La bala y los puntos de la trayectoria dependen de la punta del cañón ya actualizada. */
function updateProjectileTransforms(world: World): void {
  const b = world.bullet.local;
  if (state.flight !== null) {
    mat4.fromTranslation(b, flightPosition(state.flight, ballPosition));
    world.bullet.visible = true;
  } else {
    mat4.translate(b, world.muzzle.world, [0, 0, -BULLET_RADIUS]);
    world.bullet.visible = state.camera !== 2; // en primera persona taparía la vista
  }
  mat4.scale(b, b, [BULLET_RADIUS, BULLET_RADIUS, BULLET_RADIUS]);

  let points = state.flight === null ? previewPoints(world) : [];
  if (state.camera === 2) {
    // En primera persona los puntos pegados a la cámara se verían enormes: se omiten los del primer tramo.
    const m = world.muzzle.world;
    points = points.filter((p) => Math.hypot(p[0] - m[12], p[1] - m[13], p[2] - m[14]) > FIRST_PERSON_PREVIEW_SKIP);
  }
  world.previewDots.forEach((dot, i) => {
    dot.visible = i < points.length;
    if (!dot.visible) return;
    mat4.fromTranslation(dot.local, points[i]);
    mat4.scale(dot.local, dot.local, [PREVIEW_RADIUS, PREVIEW_RADIUS, PREVIEW_RADIUS]);
  });
}

function previewPoints(world: World): Vec3[] {
  const origin: Vec3 = [0, 0, 0];
  const direction: Vec3 = [0, 0, 0];
  muzzleRay(world, origin, direction);
  return trajectoryPoints(createFlight(origin, direction, state.powerLevel), PREVIEW_POINTS_COUNT, [...aliveEnemyBoxes(), ...obstacleBoxes]);
}

// ---------------------------------------------------------------------------
// Lluvia (llueve sobre mojado: partículas y emisores continuos)
// ---------------------------------------------------------------------------

function setRainMode(mode: RainMode): void {
  state.rainMode = mode;
  if (rainEmitter) {
    rainEmitter.stop(); // Deja que las gotas que ya están en el aire terminen de caer
    rainEmitter = null;
  }
  if (mode === 1) {
    rainEmitter = particles.emitter(RAIN_LIGHT, [state.tankX, RAIN_HEIGHT, state.tankZ], DOWN);
  } else if (mode === 2) {
    rainEmitter = particles.emitter(RAIN_HEAVY, [state.tankX, RAIN_HEIGHT, state.tankZ], DOWN);
  }
}

function updateRain(): void {
  if (input.cycleRain) {
    // Ciclo: 1 (ligera) -> 2 (intensa) -> 0 (sin lluvia) -> 1 (ligera)
    const nextMode = (state.rainMode === 1 ? 2 : state.rainMode === 2 ? 0 : 1) as RainMode;
    setRainMode(nextMode);
  }

  // Si hay lluvia activa (o tras un resetGame), asegura que el emisor exista y siga al tanque
  if (state.rainMode !== 0) {
    if (!rainEmitter) setRainMode(state.rainMode);
    else rainEmitter.moveTo([state.tankX, RAIN_HEIGHT, state.tankZ]);
  }
}

function update(dt: number, world: World): void {
  state.time += dt;
  applyInput(dt);
  aimEnemies(dt);
  updateLocalTransforms(world);
  updateWorldMatrices(world.root); // la punta del cañón ya tiene su posición de este frame
  updateEnemyFire(dt, world); // usa la boca de cada cañón enemigo, ya actualizada
  state.hitFlash = Math.max(0, state.hitFlash - dt);
  updateCelebration(dt);

  // Y: lanza un rayo de plasma desde tu cañón, hacia delante (para ver su estela sin esperar a las torretas).
  if (input.fxPlasma) {
    const origin: Vec3 = [0, 0, 0];
    const direction: Vec3 = [0, 0, 0];
    muzzleRay(world, origin, direction);
    fireEnemy(origin, direction, true); // amistoso: no te daña, aunque la boca quede dentro de tu propia caja
  }

  if (input.fire && state.flight === null) {
    const origin: Vec3 = [0, 0, 0];
    const direction: Vec3 = [0, 0, 0];
    muzzleRay(world, origin, direction);
    state.flight = createFlight(origin, direction, state.powerLevel);
    burstGroup(particles, MUZZLE_BLAST, origin, direction);
    sfx.play('tankShoot', SFX_VOLUME, 0.06);
  }
  accumulator += dt;
  while (accumulator >= SIM_STEP) {
    accumulator -= SIM_STEP;
    stepProjectile(world);
    stepPlasma();
  }
  syncTrails(); // las estelas siguen a los proyectiles ya movidos...
  updateRain(); // ...y la lluvia sigue al tanque ya movido
  particles.update(dt); // ...y las partículas se simulan al final, con los emisores en su posición de este cuadro
  updateProjectileTransforms(world);
  updatePlasmaTransforms(world);
  updateWorldMatrices(world.root);
}

// ---------------------------------------------------------------------------
// Cámaras
// ---------------------------------------------------------------------------

const view = mat4.create();

function updateCamera(ff: FF, world: World): void {
  const x = state.tankX;
  const z = state.tankZ;
  if (state.camera === 0) {
    // Tercera persona: detrás del tanque, en la dirección en la que apunta la torreta.
    const f = forwardOf(state.tankYaw + state.turretYaw);
    const eye: Vec3 = [x - f[0] * THIRD_PERSON_DISTANCE, THIRD_PERSON_HEIGHT, z - f[2] * THIRD_PERSON_DISTANCE];
    const center: Vec3 = [x + f[0] * 2, HOVER_HEIGHT + 0.5, z + f[2] * 2];
    mat4.lookAt(view, eye, center, [0, 1, 0]);
  } else if (state.camera === 1) {
    // Vista cenital: encima del tanque mirando hacia abajo, con el norte (-Z) siempre arriba de la pantalla.
    mat4.lookAt(view, [x, TOP_DOWN_HEIGHT, z], [x, 0, z], [0, 0, -1]);
  } else {
    // Primera persona: desde la punta del cañón, mirando a lo largo del tubo. "Arriba" es el +Y del cañón.
    const m = world.muzzle.world;
    const eye: Vec3 = [m[12], m[13], m[14]];
    const center: Vec3 = [eye[0] - m[8], eye[1] - m[9], eye[2] - m[10]];
    mat4.lookAt(view, eye, center, [m[4], m[5], m[6]]);
  }
  ff.setViewMatrix(view);
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

const normalMatrix = mat3.create();
const drawList: SceneNode[] = [];
const texMatrix = mat3.create();

const skyDrawList: SceneNode[] = [];

function renderSkybox(gl: WebGL2RenderingContext, ff: FF, skybox: SceneNode): void {
  // Centra el skybox en la posición actual del tanque (o de la cámara) para no acercarse a sus bordes.
  mat4.fromTranslation(skybox.local, [state.tankX, 0, state.tankZ]);
  updateWorldMatrices(skybox);

  gl.depthMask(false);
  ff.disable(LIGHTING);
  ff.enable(TEXTURE_2D);
  ff.setTextureMatrix(mat3.create());
  // console.log(ff.getState().matrices.texture);
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);

  for (const node of collectDrawables(skybox, skyDrawList)) {
    const material = node.material!;
    gl.bindTexture(gl.TEXTURE_2D, material.texture);
    ff.setColor(material.color);
    ff.setModelMatrix(node.world);
    ff.setNormalMatrix(mat3.normalFromMat4(normalMatrix, node.world));
    gl.bindVertexArray(node.mesh!.vao);
    ff.drawElements(gl.TRIANGLES, node.mesh!.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  ff.disable(TEXTURE_2D);
  gl.depthMask(true);
}

const opaqueList: SceneNode[] = [];
const billboardList: SceneNode[] = [];
const glowList: SceneNode[] = []; // brillos aditivos: rayos de plasma y esferas de carga

/** Coordenada z del nodo en espacio de cámara: más negativa = más lejos. */
function viewDepth(node: SceneNode): number {
  const w = node.world;
  return view[2] * w[12] + view[6] * w[13] + view[10] * w[14] + view[14];
}

/** Dibuja un nodo con su material (textura, iluminación, transparencia y repetición de UV). */
function drawNode(gl: WebGL2RenderingContext, ff: FF, node: SceneNode): void {
  const material = node.material!;
  if (material.texture) {
    ff.enable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, material.texture);
  } else {
    ff.disable(TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  if (material.lit) {
    ff.enable(LIGHTING);
    ff.setMaterial({ ambient: material.color, diffuse: material.color });
  } else {
    ff.disable(LIGHTING);
    ff.setColor(material.color);
  }
  if (material.additive) {
    // Aditiva: el color (por su alfa) se SUMA a lo que hay detrás. El alfa del canvas se queda en 1.
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
  } else if (material.transparent) {
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  } else {
    gl.disable(gl.BLEND);
  }

  if (material.uvRepeat) {
    mat3.fromScaling(texMatrix, material.uvRepeat);
    ff.setTextureMatrix(texMatrix);
  } else {
    ff.setTextureMatrix(mat3.identity(texMatrix));
  }

  ff.setModelMatrix(node.world);
  ff.setNormalMatrix(mat3.normalFromMat4(normalMatrix, node.world));
  gl.bindVertexArray(node.mesh!.vao);
  ff.drawElements(gl.TRIANGLES, node.mesh!.indexCount, gl.UNSIGNED_SHORT, 0);
}

function render(gl: WebGL2RenderingContext, ff: FF, world: World, hud: Hud): void {
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  updateCamera(ff, world);

  renderSkybox(gl, ff, world.skybox);

  ff.setTextureMatrix(mat3.create());
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);

  // Orienta los billboards hacia el tanque. Se hace una vez por cuadro, antes de dibujar.
  for (const b of world.billboards) {
    const dx = state.tankX - b.x;
    const dz = state.tankZ - b.z;
    const yaw = Math.atan2(dx, dz);

    mat4.identity(b.node.local);
    mat4.translate(b.node.local, b.node.local, [b.x, 0.01, b.z]);
    mat4.rotateY(b.node.local, b.node.local, yaw);
    mat4.scale(b.node.local, b.node.local, [b.scaleX, b.scaleY, 1]);
    updateWorldMatrices(b.node);
  }

  // Separa los billboards del resto. El shader de FF no descarta píxeles por alfa, así que
  // los píxeles transparentes del PNG igual escriben en el depth buffer y tapan lo que se
  // dibuje después. Por eso: 1) todo lo demás primero, 2) billboards al final.
  opaqueList.length = 0;
  billboardList.length = 0;
  glowList.length = 0;
  for (const node of collectDrawables(world.root, drawList)) {
    if (node.name.startsWith('billboard-')) billboardList.push(node);
    else if (node.name.startsWith('plasma-glow')) glowList.push(node);
    else opaqueList.push(node);
  }
  updatePlasmaLight(ff);

  // 1. Objetos normales: con escritura de profundidad.
  gl.enable(gl.CULL_FACE);
  for (const node of opaqueList) drawNode(gl, ff, node);

  // 2. Billboards: de atrás hacia adelante (según la cámara), con mezcla alfa y SIN escribir
  //    profundidad. Siguen haciendo depth test, así que un objeto delante los tapa bien.
  billboardList.sort((a, b) => viewDepth(a) - viewDepth(b));
  gl.disable(gl.CULL_FACE);
  gl.depthMask(false);
  for (const node of billboardList) drawNode(gl, ff, node);
  gl.depthMask(true);
  gl.enable(gl.CULL_FACE);

  // 3. Brillos aditivos (rayos de plasma, carga de las torretas): al final, sin escribir profundidad.
  //    La suma es conmutativa, así que no hace falta ordenarlos.
  gl.depthMask(false);
  for (const node of glowList) drawNode(gl, ff, node);
  gl.depthMask(true);
  gl.disable(gl.BLEND);

  // 3b. Partículas: una llamada de dibujo por capa, billboards esféricos, sin escribir profundidad.
  particles.draw(ff, view);

  gl.bindVertexArray(null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  ff.disable(TEXTURE_2D);


  // 4. Interfaz 2D encima
  hud.update({
    cameraName: CAMERA_NAMES[state.camera],
    score: state.score,
    maxScore: MAX_SCORE,
    powerLevel: state.powerLevel,
    showCrosshair: state.camera === 2,
    health: state.health,
    maxHealth: TANK_MAX_HEALTH,
    destroyed: state.destroyed,
  });
  hud.render(ff, projection);
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

async function run(canvas: HTMLCanvasElement): Promise<void> {
  const gl = getContext(canvas);
  const ff = createFixedFunction(gl, { debug: true });
  setupState(gl, canvas);
  setupLighting(ff);
  setupInput();

  await Promise.all([
    music.load('bgm', bgmUrl),
    music.load('win', winUrl),
    music.load('lose', loseUrl),
    sfx.load('tankShoot', tankShootUrl),
    sfx.load('enemyShoot', enemyShootUrl),
    sfx.load('destroy', destroyUrl),
  ]);

  const skyImage = await loadImage(skyboxUrl);  // Carga de skybox
  const tankImage = await loadImage(tankTextureUrl);  // Carga de textura del tanque
  const [evilTowerImg, evilTower2Img, evilRootsImg, evilRoots2Img] = await Promise.all([  // Carga de texturas de enemigos
  loadImage(evilTowerUrl),
  loadImage(evilTower2Url),
  loadImage(evilRootsUrl),
  loadImage(evilRoots2Url),
  ]);
  const [floor1Img, transitionImg, triangleFloorImg, energyVeinImg, diamondFloorImg, bloomingFlowersImg] = await Promise.all([ // Carga de texturas de piso
    loadImage(floorAlienUrl),
    loadImage(corruptedFloorUrl),
    loadImage(triangleFloorUrl),
    loadImage(energyVeinFloorUrl),
    loadImage(diamondFloorUrl),
    loadImage(bloomingFlowersUrl),
  ]);
  const [tree1Img, tree2Img, flowerGood1Img, flowerGood2Img, flowerGood3Img, flowerBad1Img, flowerBad2Img, flowerBad3Img] = await Promise.all([ // Carga de texturas de árboles y flores
  loadImage(tree1Url),
  loadImage(tree2Url),
  loadImage(flowerGood1Url),
  loadImage(flowerGood2Url),
  loadImage(flowerGood3Url),
  loadImage(flowerBad1Url),
  loadImage(flowerBad2Url),
  loadImage(flowerBad3Url),
  ]);

  const textures: Textures = {
    // Texturas generadas en código (textures.ts). Con REPEAT, porque las mallas de los obstáculos repiten la textura.
    crate: createTexture(gl, cratePixels(), { repeat: true }),
    brick: createTexture(gl, brickPixels(), { repeat: true }),
    sky: createTextureFromImage(gl, skyImage, { nearest: true, flipY: false, repeat: true }),
    tank: createTextureFromImage(gl, tankImage, { nearest: true, repeat: true, flipY: false }),
    evilTower: createTextureFromImage(gl, evilTowerImg, { nearest: true, repeat: true, flipY: false }),
    evilTower2: createTextureFromImage(gl, evilTower2Img, { nearest: true, repeat: true, flipY: false }),
    evilRoots: createTextureFromImage(gl, evilRootsImg, { nearest: true, repeat: true, flipY: false }),
    evilRoots2: createTextureFromImage(gl, evilRoots2Img, { nearest: true, repeat: true, flipY: false }),
    floor1: createTextureFromImage(gl, floor1Img, { nearest: true, repeat: true, flipY: false }),
    corruption1: createTextureFromImage(gl, transitionImg, { nearest: true, repeat: true, flipY: false }),
    triangleFloor: createTextureFromImage(gl, triangleFloorImg, { nearest: true, repeat: true, flipY: false }),
    energyVeinFloor: createTextureFromImage(gl, energyVeinImg, { nearest: true, repeat: true, flipY: false }),
    diamondFloor: createTextureFromImage(gl, diamondFloorImg, { nearest: true, repeat: true, flipY: false }),
    bloomingFlowers: createTextureFromImage(gl, bloomingFlowersImg, { nearest: true, repeat: true, flipY: false }),
    tree1: createTextureFromImage(gl, tree1Img, { nearest: true, flipY: true, repeat: false }),
    tree2: createTextureFromImage(gl, tree2Img, { nearest: true, flipY: true, repeat: false }),
    flowerGood1: createTextureFromImage(gl, flowerGood1Img, { nearest: true, flipY: true, repeat: false }),
    flowerGood2: createTextureFromImage(gl, flowerGood2Img, { nearest: true, flipY: true, repeat: false }),
    flowerGood3: createTextureFromImage(gl, flowerGood3Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad1: createTextureFromImage(gl, flowerBad1Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad2: createTextureFromImage(gl, flowerBad2Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad3: createTextureFromImage(gl, flowerBad3Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad4: createTextureFromImage(gl, flowerBad1Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad5: createTextureFromImage(gl, flowerBad2Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad6: createTextureFromImage(gl, flowerBad3Img, { nearest: true, flipY: true, repeat: false }),
    flowerBad7: createTextureFromImage(gl, flowerBad3Img, { nearest: true, flipY: true, repeat: false }),
  };

  // Sistema de partículas: cada capa es una textura + un tipo de mezcla. Las de mezcla alfa (se ordenan
  // de lejos a cerca) van antes que las aditivas (la suma no necesita orden).
  particles = new ParticleSystem(gl, [
    { name: 'debris', blend: 'alpha', capacity: 800, sort: true },
    { name: 'glow', blend: 'additive', capacity: 1200 },
    { name: 'spark', blend: 'additive', capacity: 2500 },
  ]);
  particles.setTexture('glow', createTexture(gl, glowPixels()));
  particles.setTexture('spark', createTexture(gl, sparkPixels()));
  particles.setTexture('debris', createTexture(gl, debrisPixels(), { nearest: true }));

  const meshes: Meshes = {
    box: createMesh(gl, createBoxData()),
    wedge: createMesh(gl, createWedgeData()),
    sphere: createMesh(gl, createSphereData(1, 24, 24)),
    cylinder: createMesh(gl, createCylinderData(24)),
    plane: createMesh(gl, createPlaneData(GROUND_SIZE)),
    ring: createMesh(gl, createTriangleRingData(RING_OUTER, RING_INNER, RING_THICKNESS)),
    skyFace: createMesh(gl, createSkyFaceData(SKY_REPEAT)),
    billboard: createMesh(gl, createBillboardData()),
    obstacles: OBSTACLES.map((o) => createMesh(gl, createTiledBoxData(o.size, o.kind === 'crate' ? CRATE_TILE : WALL_TILE))),
  };
  const world = buildWorld(meshes, textures);
  const hud = new Hud(gl, createMesh(gl, createQuadData(false)));

  // La música de fondo no puede empezar a sonar hasta que el usuario haga click o toque la pantalla.
  const startAudio = () => {
    void music.unlockAndStart(MUSIC_VOLUME);
    void sfx.unlock();
    window.removeEventListener('pointerdown', startAudio);
    window.removeEventListener('keydown', startAudio);
  };
  window.addEventListener('pointerdown', startAudio);
  window.addEventListener('keydown', startAudio);

  let last: number | null = null;
  function frame(now: number): void {
    if (last === null) last = now;
    const dt = Math.min((now - last) / 1000, MAX_DT);
    last = now;
        if (isPlayingEasterEgg) {
      keysPressed.clear(); // Ignora cualquier tecla pulsada durante el video
      requestAnimationFrame(frame);
      return;
    }

    processInput();

    update(dt, world);
    render(gl, ff, world, hud);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const canvas = document.createElement('canvas');
document.getElementById('stage')!.append(canvas);
void run(canvas);