// Constantes de la escena: medidas, colores, velocidades y posiciones. main.ts tiene el código WebGL y el bucle del juego.

export type RGBA = readonly [number, number, number, number];
export type Vec3c = readonly [number, number, number];

/** Color de fondo (provisional hasta tener skybox): azul noche #141a33. */
export const CLEAR_COLOR: RGBA = [0x14 / 255, 0x1a / 255, 0x33 / 255, 1];
/** Skybox: 6 caras de 512x512, en el orden +X, -X, +Y, -Y, +Z, -Z. Se dibuja con UNPACK_FLIP_Y = false.*/
export const SKYBOX_SIZE = 120;
export const SKY_REPEAT = 8; // cuántas veces se repite la textura del cielo en cada cara del skybox
export const RAIN_HEIGHT = 18; // altura a la que se generan las gotas de lluvia (y donde desaparecen)

/** Tamaño del buffer de dibujo, 4:3. El CSS escala el canvas; el buffer queda fijo. */
export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

/** Formato de vértice intercalado: x, y, z, nx, ny, nz, u, v (las UV quedan listas para las texturas). */
export const STRIDE_BYTES = 8 * 4;
export const NORMAL_OFFSET_BYTES = 3 * 4;
export const UV_OFFSET_BYTES = 6 * 4;

export const MUSIC_VOLUME = 0.15;
export const SFX_VOLUME = 0.3;

// ---------------------------------------------------------------------------
// Escenario
// ---------------------------------------------------------------------------

export const GROUND_Y = 0;
/** El suelo mide GROUND_SIZE x GROUND_SIZE, centrado en el origen. */
export const GROUND_SIZE = 40;
/** El tanque no puede salir de [-ARENA_LIMIT, ARENA_LIMIT] en x y z. */
export const ARENA_LIMIT = 18.5;
export const FLOOR_REPEAT = 6; // cuántas veces se repite la textura del suelo en cada dirección

// ---------------------------------------------------------------------------
// Colores
// ---------------------------------------------------------------------------

export const COLORS = {
  GROUND: [0.16, 0.18, 0.24, 1],
  DARK_METAL: [0.12, 0.13, 0.16, 1],
  GLOW: [0.25, 0.95, 1.0, 1], // propulsores y anillo (sin iluminación: brillan siempre igual)
  RING: [0.3, 0.85, 1.0, 1],
  ENEMY: [0.45, 0.12, 0.14, 1],
  ENEMY_GLOW: [1.0, 0.3, 0.2, 1],
  TARGET: [1.0, 0.55, 0.1, 1],
  BULLET: [1.0, 1.0, 0.6, 1],
  PREVIEW: [1, 1, 1, 1],
  BAR_OFF: [0.1, 0.22, 0.28, 0.9],
  BAR_ON: [0.3, 0.95, 1.0, 1],
} as const satisfies Record<string, RGBA>;

/** Colores del casco que se recorren con la tecla V. */
export const TANK_COLORS: readonly RGBA[] = [
  [0.75, 0.78, 0.85, 1], // plata
  [0.15, 0.35, 0.75, 1], // azul
  [0.7, 0.2, 0.75, 1],   // morado
  [0.85, 0.6, 0.15, 1],  // dorado
  [0.2, 0.6, 0.35, 1],   // verde
];

// ---------------------------------------------------------------------------
// Tanque flotante. Se arma en su origen local (centro, a ras de suelo) mirando hacia -Z.
// ---------------------------------------------------------------------------

export const TANK_START: Vec3c = [0, 0, 10];
/** Altura de flotación y oscilación vertical (amplitud en unidades, frecuencia en Hz). */
export const HOVER_HEIGHT = 0.6;
export const HOVER_AMPLITUDE = 0.08;
export const HOVER_FREQUENCY = 0.6;

/** Velocidades: avance (unidades/s) y giros (grados/s). */
export const TANK_SPEED = 5.0;
export const TANK_TURN_SPEED_DEG = 90;
export const TURRET_TURN_SPEED_DEG = 70;

/** Casco: ancho, alto, largo. */
export const HULL_SIZE: Vec3c = [1.2, 0.35, 1.6];
/** Blindaje inclinado delante del casco: largo hacia adelante. */
export const NOSE_LENGTH = 0.4;
/** Propulsores: círculos bajo el casco. */
export const THRUSTER_RADIUS = 0.18;
/** Anillo triangular: radios exterior e interior y grosor. Va horizontal, alineado con el casco. */
export const RING_OUTER = 1.65;
export const RING_INNER = 1.45;
export const RING_THICKNESS = 0.05;
/**
 * Reacción del anillo al movimiento del tanque (sensación de inercia):
 * - COUNTER_SPIN: al girar el tanque, el anillo gira en sentido contrario. Con 2, en el mundo gira al revés
 *   a la misma velocidad que el tanque (relativo al casco gira el doble).
 * - LAG: unidades de retraso por cada unidad/s de velocidad (5 u/s -> 0.3 u hacia atrás).
 * - TILT: grados de inclinación por unidad/s de avance y por grado/s de giro, con un máximo.
 * - RESPONSE: rapidez (1/s) con la que el anillo alcanza su posición objetivo; más alto = más rígido.
 */
export const RING_COUNTER_SPIN = 2.0;
export const RING_LAG = 0.06;
export const RING_TILT_PER_SPEED_DEG = 1.4;
export const RING_TILT_PER_TURN_DEG = 0.07;
export const RING_TILT_MAX_DEG = 8;
export const RING_RESPONSE = 4.0;

/** Torreta del tanque. */
export const TURRET_RADIUS = 0.42;
export const TURRET_HEIGHT = 0.22;
export const DOME_RADIUS = 0.3;
export const BARREL_RADIUS = 0.07;
export const BARREL_LENGTH = 1.1;
/** Altura del pivote del cañón sobre la base de la torreta. */
export const BARREL_PIVOT_Y = 0.2;

/** Radio de colisión del tanque en el plano xz (mitad del lado de su AABB). */
export const TANK_HALF_EXTENT = 0.9;

/** Elevación del cañón, en grados desde la horizontal. */
export const ELEVATION_MIN_DEG = -5;
export const ELEVATION_MAX_DEG = 60;
export const ELEVATION_INITIAL_DEG = 10;
export const ELEVATION_SPEED_DEG = 45;


// ---------------------------------------------------------------------------
// Torretas enemigas
// ---------------------------------------------------------------------------

export const ENEMY_POSITIONS: readonly Vec3c[] = [
  [-12, 0, -10],
  [12, 0, -8],
  [0, 0, -16],
];
export const ENEMY_BASE_RADIUS = 0.8;
export const ENEMY_BASE_HEIGHT = 3.0;
export const ENEMY_HEAD_RADIUS = 1.0;
export const ENEMY_BARREL_LENGTH = 1.2;
/** Velocidad con la que la cabeza enemiga gira hacia el tanque (grados/s). */
export const ENEMY_TURN_SPEED_DEG = 50;

// ---------------------------------------------------------------------------
// Ataque de plasma de las torretas enemigas
// ---------------------------------------------------------------------------

/** Una torreta solo dispara si el tanque está a menos de esta distancia y no hay una pared de por medio. */
export const ENEMY_FIRE_RANGE = 22;
/** Segundos entre disparos de una misma torreta: se sortea entre el mínimo y el máximo. */
export const ENEMY_FIRE_INTERVAL: readonly [number, number] = [2.4, 3.8];
/** Segundos de carga antes de cada disparo: la boca brilla y crece. Es la advertencia para el jugador. */
export const ENEMY_CHARGE_TIME = 0.6;
/** Segundos antes del primer disparo de cada torreta, para que no disparen todas a la vez. */
export const ENEMY_FIRST_SHOT_DELAYS: readonly number[] = [2.5, 3.5, 4.5];
/** La torreta solo dispara si su cañón apunta al tanque con un error menor a este ángulo (grados). */
export const ENEMY_AIM_TOLERANCE_DEG = 6;

/**
 * Rapidez del rayo (unidades/s). El tanque avanza a 5: a 15 el rayo es rápido, pero cruzar de lado el
 * ancho del tanque (≈1 unidad) toma ~0.2 s y el rayo tarda más que eso en llegar si la torreta está a más de ~5.
 * El rayo apunta a donde está el tanque al disparar, sin adelantarse: moverse de lado lo esquiva.
 */
export const PLASMA_SPEED = 14;
export const PLASMA_RADIUS = 0.14; // radio de colisión
export const PLASMA_LENGTH = 1.3; // largo visible del rayo
export const PLASMA_CORE_RADIUS = 0.05;
export const PLASMA_GLOW_RADIUS = 0.17;
export const PLASMA_MAX_LIFETIME = 4; // segundos
export const PLASMA_POOL = 8; // rayos simultáneos como máximo
export const PLASMA_CORE_COLOR: RGBA = [1, 0.92, 0.95, 1];
export const PLASMA_GLOW_COLOR: RGBA = [1, 0.25, 0.4, 0.45];
export const PLASMA_CHARGE_COLOR: RGBA = [1, 0.45, 0.55, 0.75];
export const PLASMA_LIGHT_COLOR: RGBA = [1, 0.25, 0.35, 1];

// ---------------------------------------------------------------------------
// Integridad del tanque
// ---------------------------------------------------------------------------

export const TANK_MAX_HEALTH = 5;
/** Segundos que dura el destello rojo del tanque al recibir un rayo. */
export const TANK_HIT_FLASH = 0.25;
export const TANK_HIT_COLOR: RGBA = [1, 0.2, 0.1, 1];
export const TANK_DESTROYED_COLOR: RGBA = [0.1, 0.1, 0.11, 1];
/** Caja donde un rayo cuenta como impacto en el tanque: altura del centro y mitad de la altura. */
export const TANK_HIT_CENTER_Y = HOVER_HEIGHT + 0.15;
export const TANK_HIT_HALF_HEIGHT = 0.6;

// ---------------------------------------------------------------------------
// Física (unidades de mundo y segundos)
// ---------------------------------------------------------------------------

export const GRAVITY = 5.0;
/** Rapidez de salida para los niveles de fuerza 1, 2 y 3. */
export const LAUNCH_SPEEDS: readonly [number, number, number] = [6.0, 8.0, 10.0];
export const BULLET_RADIUS = 0.12;
export const PREVIEW_POINTS_COUNT = 40;
export const PREVIEW_RADIUS = 0.015;
export const SIM_STEP = 1 / 120;

// ---------------------------------------------------------------------------
// Objetivos flotantes (esferas de la fase 1)
// ---------------------------------------------------------------------------

export const TARGET_RADIUS = 0.6;
export const TARGET_POSITIONS: readonly Vec3c[] = [
  [-5, 1.5, -2],
  [6, 2.5, 0],
  [-8, 1.0, 8],
  [9, 1.8, 12],
  [0, 3.0, -8],
];

// ---------------------------------------------------------------------------
// Obstáculos: cajas y paredes que sirven de cobertura. Bloquean al tanque y al proyectil.
// ---------------------------------------------------------------------------

export interface ObstacleSpec {
  kind: 'crate' | 'wall';
  /** Centro de la base (x, z). El obstáculo se apoya en el suelo. */
  position: readonly [number, number];
  /** Ancho (x), alto (y) y fondo (z). No se rotan: así su AABB es exacta. Una pared a lo largo de z intercambia ancho y fondo. */
  size: Vec3c;
}

/** Unidades de mundo que ocupa una repetición de la textura: caja = una tabla completa por cara; pared = 8 hileras de ladrillo cada 2 unidades. */
export const CRATE_TILE = 1.4;
export const WALL_TILE = 2;

export const OBSTACLES: readonly ObstacleSpec[] = [
  // Paredes de ladrillo
  /**{ kind: 'wall', position: [-4, -6], size: [5, 2, 0.6] },
  { kind: 'wall', position: [7, -4], size: [0.6, 2, 5] },
  { kind: 'wall', position: [-8, 4], size: [0.6, 2, 4] },
  // Cajas de madera
  { kind: 'crate', position: [-2, -2.5], size: [1.4, 1.4, 1.4] },
  { kind: 'crate', position: [0.2, -3.2], size: [1.4, 1.4, 1.4] },
  { kind: 'crate', position: [3, 4], size: [1.4, 1.4, 1.4] },
  { kind: 'crate', position: [-3, 6.5], size: [1.4, 1.4, 1.4] },
  { kind: 'crate', position: [10, 6], size: [1.4, 1.4, 1.4] },
  { kind: 'crate', position: [-11, -3], size: [1.4, 1.4, 1.4] },*/
];

// ---------------------------------------------------------------------------
// Cámaras
// ---------------------------------------------------------------------------

export const FOV = Math.PI / 4;
export const NEAR = 0.05;
export const FAR = 200;
/** Tercera persona: distancia detrás del tanque y altura. */
export const THIRD_PERSON_DISTANCE = 6.0;
export const THIRD_PERSON_HEIGHT = 3.0;
/** Primera persona: los puntos de la trayectoria más cercanos que esto a la cámara no se dibujan. */
export const FIRST_PERSON_PREVIEW_SKIP = 1.5;
/** Cenital: altura de la cámara sobre el tanque. */
export const TOP_DOWN_HEIGHT = 26;

// ---------------------------------------------------------------------------
// Interfaz 2D (pixeles del canvas, origen abajo a la izquierda, y hacia arriba)
// ---------------------------------------------------------------------------

export const HUD_MARGIN = 16;
export const HUD_PANEL_HEIGHT = 74;
export const HUD_PANEL_COLOR: RGBA = [0.02, 0.05, 0.12, 0.6];
export const HUD_LABEL_COLOR: RGBA = [0.55, 0.8, 0.9, 1];
export const HUD_VALUE_COLOR: RGBA = [1, 1, 1, 1];
export const HUD_CROSSHAIR_SIZE = 64;
export const HUD_HEALTH_ON: RGBA = [0.95, 0.3, 0.25, 1];
export const HUD_HEALTH_OFF: RGBA = [0.25, 0.08, 0.08, 1];