// Efectos de partículas = datos. Todos usan el mismo ParticleSystem; solo cambian estos parámetros.
// Familia 1: ráfagas balísticas y de impulso (chispas, explosiones, escombros, fuegos artificiales, confeti).
import type { RGBA } from './constants';
import type { EffectConfig, ParticleSystem, Point } from './particles';
import type { Vec3 } from './physics';

export const UP: Vec3 = [0, 1, 0];
export const DOWN: Vec3 = [0, -1, 0];

// Capas que estos efectos necesitan (se crean en main.ts, con su textura):
//   'glow'   aditiva: destellos y bolas de fuego (círculo suave)
//   'spark'  aditiva: chispas (punto brillante estirable)
//   'debris' alfa:    escombros y confeti (cuadritos de pixel art)


// ---------------------------------------------------------------------------
// Lluvia: partículas continuas que se generan desde el cielo.
// ---------------------------------------------------------------------------

/** Lluvia artificial suave: gotas finas y espaciadas de blanco neón. */
export const RAIN_LIGHT: EffectConfig = {
  layer: 'spark',
  shape: { type: 'disc', radius: 22 },
  rate: 160,
  lifetime: [1.4, 1.8],
  speed:[14, 18],
  size: [0.04, 0.06],
  sizeEnd: 1.0,
  color: [0.85, 0.96, 1.0, 0.75],
  colorEnd: [0.85, 0.96, 1.0, 0.45],
  stretch: 0.35, // Estira la partícula verticalmente según su velocidad
};

/** Lluvia artificial intensa: mayor densidad, caída más rápida y trazos más largos. */
export const RAIN_HEAVY: EffectConfig = {
  layer: 'spark',
  shape: { type: 'disc', radius: 22 },
  rate: 550,
  lifetime: [1.1, 1.4],
  speed:[20, 26],
  size: [0.05, 0.08],
  sizeEnd: 1.0,
  color: [0.9, 0.98, 1.0, 0.95],
  colorEnd: [0.9, 0.98, 1.0, 0.65],
  stretch: 0.45,
};

// ---------------------------------------------------------------------------
// Chispas de impacto (el plasma contra el tanque, la bala contra el suelo o una pared)
// ---------------------------------------------------------------------------

/** Chispas rojizas del plasma: salen en un cono hacia atrás del rayo. */
const PLASMA_SPARKS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'cone', angle: 1.0 },
  burst: 16,
  lifetime: [0.25, 0.55],
  speed: [3, 9],
  size: [0.12, 0.2],
  sizeEnd: 0.2,
  color: [1, 0.55, 0.75, 1],
  colorEnd: [0.9, 0.1, 0.3, 0],
  gravity: 1.2,
  drag: 1.2,
  stretch: 0.1,
  fadeCurve: 'easeInQuad',
};

/** Destello breve y grande en el punto de impacto. */
const PLASMA_FLASH: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0 },
  burst: 1,
  lifetime: [0.16, 0.2],
  speed: [0, 0],
  size: [1.7, 1.7],
  sizeEnd: 0.25,
  color: [1, 0.55, 0.65, 0.9],
  colorEnd: [1, 0.2, 0.3, 0],
  sizeCurve: 'easeOutQuad',
  fadeCurve: 'easeOutQuad',
};

/** Chispas amarillas de la bala del jugador al chocar. */
const BULLET_SPARKS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'cone', angle: 0.9 },
  burst: 10,
  lifetime: [0.2, 0.45],
  speed: [2.5, 7],
  size: [0.1, 0.18],
  sizeEnd: 0.2,
  color: [1, 0.9, 0.5, 1],
  colorEnd: [1, 0.35, 0.1, 0],
  gravity: 1.2,
  drag: 1.2,
  stretch: 0.1,
  fadeCurve: 'easeInQuad',
};

// ---------------------------------------------------------------------------
// Fogonazo del cañón del jugador
// ---------------------------------------------------------------------------

const MUZZLE_SPARKS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'cone', angle: 0.3 },
  burst: 9,
  lifetime: [0.12, 0.28],
  speed: [6, 13],
  size: [0.1, 0.16],
  sizeEnd: 0.2,
  color: [1, 0.95, 0.65, 1],
  colorEnd: [1, 0.5, 0.15, 0],
  drag: 2,
  stretch: 0.1,
  fadeCurve: 'easeInQuad',
};

const MUZZLE_FLASH: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0 },
  burst: 1,
  lifetime: [0.09, 0.12],
  speed: [0, 0],
  size: [0.9, 0.9],
  sizeEnd: 0.3,
  color: [1, 0.9, 0.55, 0.9],
  colorEnd: [1, 0.55, 0.2, 0],
  sizeCurve: 'easeOutQuad',
};

// ---------------------------------------------------------------------------
// Explosión: destello + bola de fuego + chispas + escombros
// ---------------------------------------------------------------------------

const EXPLOSION_FLASH: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0 },
  burst: 1,
  lifetime: [0.2, 0.26],
  speed: [0, 0],
  size: [3.4, 3.4],
  sizeEnd: 0.5,
  color: [1, 0.95, 0.7, 0.95],
  colorEnd: [1, 0.55, 0.2, 0],
  sizeCurve: 'easeOutQuad',
  fadeCurve: 'easeOutQuad',
};

const EXPLOSION_FIREBALL: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0.35 },
  burst: 16,
  lifetime: [0.4, 0.85],
  speed: [0.5, 3.2],
  size: [0.9, 1.6],
  sizeEnd: 1.8,
  color: [1, 0.7, 0.25, 0.85],
  colorEnd: [0.7, 0.12, 0.05, 0],
  gravity: -0.25, // sube un poco, como el calor
  drag: 2,
  sizeCurve: 'easeOutQuad',
  fadeCurve: 'easeInQuad',
};

const EXPLOSION_SPARKS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'sphere', radius: 0.2 },
  burst: 42,
  lifetime: [0.5, 1.2],
  speed: [4, 12],
  size: [0.1, 0.2],
  sizeEnd: 0.15,
  color: [1, 0.85, 0.45, 1],
  colorEnd: [1, 0.25, 0.05, 0],
  gravity: 1.4,
  drag: 0.8,
  stretch: 0.08,
  fadeCurve: 'easeInQuad',
};

const EXPLOSION_DEBRIS: EffectConfig = {
  layer: 'debris',
  shape: { type: 'sphere', radius: 0.3 },
  burst: 16,
  lifetime: [1.4, 2.4],
  speed: [3, 8],
  size: [0.1, 0.24],
  color: [0.3, 0.27, 0.3, 1],
  colorEnd: [0.12, 0.1, 0.12, 0],
  spin: [-9, 9],
  gravity: 1.6,
  drag: 0.3,
  bounce: 0.4,
  fadeCurve: 'easeInCubic', // se mantienen opacos y se desvanecen al final
};

// ---------------------------------------------------------------------------
// Celebración: fuegos artificiales y confeti
// ---------------------------------------------------------------------------

const FIREWORK_COLORS: readonly RGBA[] = [
  [1, 0.3, 0.3, 1],
  [1, 0.8, 0.25, 1],
  [0.4, 1, 0.5, 1],
  [0.35, 0.7, 1, 1],
  [0.95, 0.4, 1, 1],
];

const fireworkSparks = (color: RGBA): EffectConfig => ({
  layer: 'spark',
  shape: { type: 'sphere', radius: 0.1 },
  burst: 70,
  lifetime: [1.1, 1.7],
  speed: [4, 7.5],
  size: [0.18, 0.26],
  sizeEnd: 0.3,
  color,
  colorEnd: [color[0], color[1], color[2], 0],
  gravity: 0.35,
  drag: 1.6,
  stretch: 0.05,
  fadeCurve: 'easeInQuad',
});

const FIREWORK_FLASH: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0 },
  burst: 1,
  lifetime: [0.3, 0.3],
  speed: [0, 0],
  size: [3, 3],
  sizeEnd: 0.6,
  color: [1, 1, 0.9, 0.7],
  colorEnd: [1, 1, 0.9, 0],
  sizeCurve: 'easeOutQuad',
  fadeCurve: 'easeOutQuad',
};

/** Una variante de fuego artificial por color. */
export const FIREWORKS: readonly (readonly EffectConfig[])[] = FIREWORK_COLORS.map((c) => [FIREWORK_FLASH, fireworkSparks(c)]);

const CONFETTI: EffectConfig = {
  layer: 'debris',
  shape: { type: 'cone', angle: 1.0 },
  burst: 90,
  lifetime: [2.6, 4.2],
  speed: [4, 9],
  size: [0.12, 0.2],
  color: [1, 1, 1, 1],
  colorEnd: [1, 1, 1, 0],
  palette: FIREWORK_COLORS,
  spin: [-7, 7],
  gravity: 0.3,
  drag: 1.1,
  fadeCurve: 'easeInCubic',
};

// ---------------------------------------------------------------------------
// Familia 2: estelas (emisores continuos anclados a un proyectil en movimiento)
//   El emisor se mueve con el proyectil y reparte las partículas a lo largo del camino recorrido en cada
//   cuadro; cada una nace quieta y se apaga sola, así que la "cola" es la huella que va dejando.
// ---------------------------------------------------------------------------

/** Cola luminosa del rayo de plasma: una cadena de destellos que se encogen y se apagan. */
const PLASMA_TRAIL_GLOW: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0.04 },
  rate: 110,
  lifetime: [0.32, 0.44],
  speed: [0, 0.25],
  size: [0.34, 0.44],
  sizeEnd: 0.1,
  color: [1, 0.3, 0.45, 0.5],
  colorEnd: [0.9, 0.1, 0.35, 0],
};

/** Chispas que se sueltan del rayo y se quedan atrás. */
const PLASMA_TRAIL_SPARKS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'sphere', radius: 0.08 },
  rate: 32,
  lifetime: [0.25, 0.5],
  speed: [0.4, 1.8],
  size: [0.07, 0.12],
  sizeEnd: 0.2,
  color: [1, 0.75, 0.85, 1],
  colorEnd: [1, 0.2, 0.4, 0],
  gravity: 0.2,
  drag: 2,
  stretch: 0.06,
  fadeCurve: 'easeInQuad',
};

/** Cola cálida de la bala del jugador. */
const BULLET_TRAIL_GLOW: EffectConfig = {
  layer: 'glow',
  shape: { type: 'sphere', radius: 0.02 },
  rate: 85,
  lifetime: [0.25, 0.36],
  speed: [0, 0.12],
  size: [0.24, 0.3],
  sizeEnd: 0.05,
  color: [1, 0.85, 0.4, 0.55],
  colorEnd: [1, 0.4, 0.1, 0],
};

/** Brasas que se desprenden de la bala y caen: el efecto "balístico" de la estela. */
const BULLET_TRAIL_EMBERS: EffectConfig = {
  layer: 'spark',
  shape: { type: 'sphere', radius: 0.05 },
  rate: 26,
  lifetime: [0.3, 0.6],
  speed: [0.3, 1.1],
  size: [0.06, 0.1],
  sizeEnd: 0.2,
  color: [1, 0.8, 0.4, 1],
  colorEnd: [1, 0.3, 0.05, 0],
  gravity: 0.9,
  drag: 1.5,
  fadeCurve: 'easeInQuad',
};

export const PLASMA_TRAIL: readonly EffectConfig[] = [PLASMA_TRAIL_GLOW, PLASMA_TRAIL_SPARKS];
export const BULLET_TRAIL: readonly EffectConfig[] = [BULLET_TRAIL_GLOW, BULLET_TRAIL_EMBERS];

// ---------------------------------------------------------------------------
// Grupos: varios efectos que se lanzan juntos
// ---------------------------------------------------------------------------

export const PLASMA_IMPACT: readonly EffectConfig[] = [PLASMA_FLASH, PLASMA_SPARKS];
export const PLASMA_SURFACE_IMPACT: readonly EffectConfig[] = [PLASMA_SPARKS];
export const BULLET_IMPACT: readonly EffectConfig[] = [BULLET_SPARKS];
export const MUZZLE_BLAST: readonly EffectConfig[] = [MUZZLE_FLASH, MUZZLE_SPARKS];
export const EXPLOSION: readonly EffectConfig[] = [EXPLOSION_FLASH, EXPLOSION_FIREBALL, EXPLOSION_SPARKS, EXPLOSION_DEBRIS];
export const CONFETTI_BURST: readonly EffectConfig[] = [CONFETTI];

/**
 * Lanza todos los efectos de un grupo en position. `intensity` multiplica la cantidad de partículas de cada
 * ráfaga (1 = normal; 0.5 = mitad; 1.6 = explosión grande).
 */
export function burstGroup(
  system: ParticleSystem,
  group: readonly EffectConfig[],
  position: Point,
  direction: Point = UP,
  intensity = 1,
): void {
  for (const effect of group) system.burst(effect, position, direction, Math.max(1, Math.round((effect.burst ?? 0) * intensity)));
}
