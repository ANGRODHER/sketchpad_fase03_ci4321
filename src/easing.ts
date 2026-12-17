// Interpolaciones no lineales (funciones de suavizado, "easing"). Solo usan Math.
// Cada una recibe t en [0, 1] (avance de la transición) y devuelve el avance "curvado", también en [0, 1]
// (easeOutBack se pasa un poco de 1 a propósito: rebasa y vuelve). Con lerp(a, b, ease(t)) la
// transición de a a b ya no es a velocidad constante.

export type Easing = (t: number) => number;

export const linear: Easing = (t) => t;

/** Arranca lento y acelera (t²). */
export const easeInQuad: Easing = (t) => t * t;

/** Arranca lento y acelera mucho al final (t³): sirve para que algo se mantenga y desaparezca al final. */
export const easeInCubic: Easing = (t) => t * t * t;

/** Arranca rápido y frena (1 - (1-t)²): explosiones, golpes, cosas que "salen disparadas". */
export const easeOutQuad: Easing = (t) => 1 - (1 - t) * (1 - t);

/** Igual que easeOutQuad pero con un frenado más marcado. */
export const easeOutCubic: Easing = (t) => 1 - Math.pow(1 - t, 3);

/** Lento al principio y al final, rápido en el medio: transiciones de cámara. */
export const easeInOutCubic: Easing = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Curva en S suave (3t² - 2t³). */
export const smoothstep: Easing = (t) => t * t * (3 - 2 * t);

/** Se pasa un poco del destino y vuelve (rebasa ≈ 10 %): da sensación de elasticidad. */
export const easeOutBack: Easing = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const EASINGS = {
  linear,
  easeInQuad,
  easeInCubic,
  easeOutQuad,
  easeOutCubic,
  easeInOutCubic,
  smoothstep,
  easeOutBack,
} as const;

export type EasingName = keyof typeof EASINGS;

/** Interpolación lineal entre a y b. Combínala con un easing: lerp(a, b, easeOutQuad(t)). */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
