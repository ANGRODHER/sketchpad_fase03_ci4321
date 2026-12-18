// Sistema de partículas propio, al estilo de Shuriken (Unity), SIN shaders propios.
//
// Cómo funciona sin tocar FF:
//  - La simulación (mover, envejecer, rebotar) es JavaScript puro, en CPU.
//  - Cada partícula es un cuadrado que mira siempre a la cámara en los TRES ejes (billboard esférico): sus
//    cuatro esquinas se calculan con los ejes "derecha" y "arriba" de la matriz de vista.
//  - Todas las partículas de una capa se escriben en UN solo buffer dinámico y se dibujan con UNA llamada
//    (ff.drawElements). El color y el alfa viajan por vértice (ATTRIB.COLOR) y FF, sin iluminación, los
//    multiplica por la textura. La mezcla (aditiva o alfa) se configura con gl.blendFunc, fuera de FF.
//  - Un efecto (chispas, humo, explosión…) NO es código: es un objeto EffectConfig con parámetros.
import { ATTRIB, LIGHTING, TEXTURE_2D, TEXTURE_UNIT } from './vendor/ff/ff';
import type { FixedFunction } from './vendor/ff/ff';
import { GRAVITY, GROUND_Y } from './constants';
import type { RGBA } from './constants';
import { EASINGS } from './easing';
import type { EasingName } from './easing';
import type { Vec3 } from './physics';

export type BlendMode = 'additive' | 'alpha';
export type Range = readonly [number, number];
/** Punto o dirección de entrada: de solo lectura, porque el sistema solo los lee (copia lo que necesita). */
export type Point = readonly [number, number, number];

/** De dónde salen las partículas y hacia dónde van. */
export type EmitterShape =
  /** Desde un punto, dentro de un cono de semiángulo `angle` (radianes) alrededor de la dirección dada. */
  | { readonly type: 'cone'; readonly angle: number }
  /** Dentro de una esfera de radio `radius`, alejándose del centro en todas direcciones. */
  | { readonly type: 'sphere'; readonly radius: number }
  /** Sobre un disco horizontal de radio `radius`, en la dirección dada. */
  | { readonly type: 'disc'; readonly radius: number };

/** Parámetros de un efecto. Es lo único que cambia de un efecto a otro: el sistema es el mismo. */
export interface EffectConfig {
  /** Nombre de la capa (textura + tipo de mezcla) en la que se dibuja. */
  readonly layer: string;
  readonly shape: EmitterShape;
  /** Partículas de una ráfaga. */
  readonly burst?: number;
  /** Partículas por segundo de un emisor continuo. */
  readonly rate?: number;
  /** Segundos de vida (se sortea entre el mínimo y el máximo). */
  readonly lifetime: Range;
  /** Rapidez inicial, en unidades por segundo. */
  readonly speed: Range;
  /** Tamaño inicial: lado del cuadrado, en unidades de mundo. */
  readonly size: Range;
  /** Multiplicador del tamaño al final de la vida (1 = no cambia). */
  readonly sizeEnd?: number;
  readonly color: RGBA;
  /** Color al final de la vida (incluye el alfa). Si falta, el color no cambia. */
  readonly colorEnd?: RGBA;
  /** Si existe, cada partícula elige al azar uno de estos colores (el alfa final sale de colorEnd, 0 por defecto). */
  readonly palette?: readonly RGBA[];
  /** Velocidad de giro, en radianes por segundo (se sortea entre el mínimo y el máximo). */
  readonly spin?: Range;
  /** Multiplicador de la gravedad del juego (1 = cae como los proyectiles; negativo = sube). */
  readonly gravity?: number;
  /** Fricción del aire, en 1/s: la velocidad se multiplica por e^(-drag·dt). */
  readonly drag?: number;
  /** Si existe, la partícula rebota en el suelo con este coeficiente (0 a 1). Si no, desaparece al tocarlo. */
  readonly bounce?: number;
  /** Estira la partícula en la dirección de su velocidad (chispas): largo = tamaño · (1 + stretch · rapidez). */
  readonly stretch?: number;
  /** Cómo evoluciona el tamaño durante la vida (por defecto lineal). */
  readonly sizeCurve?: EasingName;
  /** Cómo evolucionan el color y el alfa durante la vida (por defecto lineal). */
  readonly fadeCurve?: EasingName;
}

/** Una capa agrupa las partículas que comparten textura y mezcla: es la unidad de dibujo (una llamada por capa). */
export interface LayerSpec {
  readonly name: string;
  readonly blend: BlendMode;
  /** Máximo de partículas vivas a la vez. Si se llena, las nuevas se ignoran. */
  readonly capacity: number;
  /** Ordenar de lejos a cerca antes de dibujar. Hace falta con mezcla alfa; la aditiva no lo necesita. */
  readonly sort?: boolean;
}

const FLOATS_PER_VERTEX = 9; // x y z · r g b a · u v
const BYTES_PER_VERTEX = FLOATS_PER_VERTEX * 4;
const TWO_PI = Math.PI * 2;

const IDENTITY4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const IDENTITY3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Estado de todas las partículas de una capa, como arreglos paralelos (estructura de arreglos): sin objetos por partícula. */
class Layer {
  count = 0;
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly age: Float32Array;
  readonly life: Float32Array;
  readonly size0: Float32Array;
  readonly size1: Float32Array;
  readonly rot: Float32Array;
  readonly spin: Float32Array;
  readonly c0: Float32Array;
  readonly c1: Float32Array;
  readonly cfg: (EffectConfig | null)[];
  readonly vertices: Float32Array;
  readonly depth: Float32Array;
  readonly order: number[] = [];
  texture: WebGLTexture | null = null;
  vao: WebGLVertexArrayObject | null = null;
  vbo: WebGLBuffer | null = null;

  constructor(readonly spec: LayerSpec) {
    const n = spec.capacity;
    if (n * 4 > 65536) throw new Error(`Capa "${spec.name}": ${n} partículas no caben en índices de 16 bits.`);
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.age = new Float32Array(n);
    this.life = new Float32Array(n);
    this.size0 = new Float32Array(n);
    this.size1 = new Float32Array(n);
    this.rot = new Float32Array(n);
    this.spin = new Float32Array(n);
    this.c0 = new Float32Array(n * 4);
    this.c1 = new Float32Array(n * 4);
    this.cfg = new Array<EffectConfig | null>(n).fill(null);
    this.vertices = new Float32Array(n * 4 * FLOATS_PER_VERTEX);
    this.depth = new Float32Array(n);
  }

  /** Borra la partícula i copiando encima la última (el orden dentro de la capa no importa). */
  remove(i: number): void {
    const last = this.count - 1;
    if (i !== last) {
      for (let k = 0; k < 3; k++) {
        this.pos[i * 3 + k] = this.pos[last * 3 + k];
        this.vel[i * 3 + k] = this.vel[last * 3 + k];
      }
      for (let k = 0; k < 4; k++) {
        this.c0[i * 4 + k] = this.c0[last * 4 + k];
        this.c1[i * 4 + k] = this.c1[last * 4 + k];
      }
      this.age[i] = this.age[last];
      this.life[i] = this.life[last];
      this.size0[i] = this.size0[last];
      this.size1[i] = this.size1[last];
      this.rot[i] = this.rot[last];
      this.spin[i] = this.spin[last];
      this.cfg[i] = this.cfg[last];
    }
    this.cfg[last] = null;
    this.count--;
  }
}

/** Emisor continuo: genera `effect.rate` partículas por segundo desde su posición, que puede moverse (estelas). */
export class ParticleEmitter {
  active = true;
  disposed = false;
  /** Emite una última vez hasta su posición actual y se elimina: así la estela llega hasta el punto de impacto. */
  finishing = false;
  readonly position: Vec3;
  readonly previous: Vec3;
  readonly direction: Vec3;
  /** Fracción de partícula pendiente entre cuadros: con 30 partículas/s y 60 FPS salen 1 cada 2 cuadros. */
  carry = 0;

  constructor(
    readonly effect: EffectConfig,
    position: Point,
    direction: Point,
  ) {
    this.position = [position[0], position[1], position[2]];
    this.previous = [position[0], position[1], position[2]];
    this.direction = [direction[0], direction[1], direction[2]];
  }

  moveTo(p: Point): void {
    this.position[0] = p[0];
    this.position[1] = p[1];
    this.position[2] = p[2];
  }

  setDirection(d: Point): void {
    this.direction[0] = d[0];
    this.direction[1] = d[1];
    this.direction[2] = d[2];
  }

  /** Deja de emitir; las partículas ya emitidas terminan su vida. */
  stop(): void {
    this.active = false;
  }

  /** Lo quita del sistema en el siguiente update, sin emitir más. */
  dispose(): void {
    this.disposed = true;
  }

  /** Emite el último tramo (de la posición anterior a la actual) en el siguiente update y luego se elimina. */
  finish(): void {
    this.finishing = true;
  }
}

// Vectores de trabajo, para no crear arreglos en cada partícula.
const scratchDir: Vec3 = [0, 0, 0];
const scratchPos: Vec3 = [0, 0, 0];
const scratchU: Vec3 = [0, 0, 0];
const scratchV: Vec3 = [0, 0, 0];
const scratchD: Vec3 = [0, 0, 0];

export class ParticleSystem {
  private readonly layers = new Map<string, Layer>();
  private readonly emitters = new Set<ParticleEmitter>();
  private seed: number;

  /** gl = null crea el sistema sin recursos de GPU: solo simula (para probarlo fuera del navegador). */
  constructor(
    private readonly gl: WebGL2RenderingContext | null,
    specs: readonly LayerSpec[],
    seed = 20260101,
  ) {
    this.seed = seed | 0;
    for (const spec of specs) {
      const layer = new Layer(spec);
      this.layers.set(spec.name, layer);
      if (gl) this.createGpuResources(gl, layer);
    }
  }

  /** Generador pseudoaleatorio con semilla (mulberry32): los mismos efectos se ven igual en cada partida. */
  private random(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private between(range: Range): number {
    return range[0] + this.random() * (range[1] - range[0]);
  }

  private createGpuResources(gl: WebGL2RenderingContext, layer: Layer): void {
    const capacity = layer.spec.capacity;
    const indices = new Uint16Array(capacity * 6);
    for (let q = 0; q < capacity; q++) {
      const v = q * 4;
      indices.set([v, v + 1, v + 2, v, v + 2, v + 3], q * 6);
    }
    layer.vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, layer.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, layer.vertices.byteLength, gl.DYNAMIC_DRAW);
    const ibo = gl.createBuffer()!;

    layer.vao = gl.createVertexArray()!;
    gl.bindVertexArray(layer.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, layer.vbo);
    gl.enableVertexAttribArray(ATTRIB.POSITION);
    gl.vertexAttribPointer(ATTRIB.POSITION, 3, gl.FLOAT, false, BYTES_PER_VERTEX, 0);
    gl.enableVertexAttribArray(ATTRIB.COLOR);
    gl.vertexAttribPointer(ATTRIB.COLOR, 4, gl.FLOAT, false, BYTES_PER_VERTEX, 3 * 4);
    gl.enableVertexAttribArray(ATTRIB.UV);
    gl.vertexAttribPointer(ATTRIB.UV, 2, gl.FLOAT, false, BYTES_PER_VERTEX, 7 * 4);
    // Sin normales: se dibuja sin iluminación.
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  setTexture(layerName: string, texture: WebGLTexture): void {
    this.layer(layerName).texture = texture;
  }

  private layer(name: string): Layer {
    const layer = this.layers.get(name);
    if (!layer) throw new Error(`Capa de partículas desconocida: "${name}"`);
    return layer;
  }

  /** Partículas vivas en total (útil para probar y para el video). */
  get activeCount(): number {
    let n = 0;
    for (const layer of this.layers.values()) n += layer.count;
    return n;
  }

  activeIn(layerName: string): number {
    return this.layer(layerName).count;
  }

  /** Emite de golpe `count` partículas (por defecto effect.burst) en position, con la dirección dada. */
  burst(effect: EffectConfig, position: Point, direction: Point, count = effect.burst ?? 0): void {
    this.normalize(direction, scratchD);
    for (let i = 0; i < count; i++) this.spawn(effect, position, scratchD);
  }

  /** Crea un emisor continuo (necesita effect.rate). Hay que llamar a stop() o dispose() cuando ya no haga falta. */
  emitter(effect: EffectConfig, position: Point, direction: Point): ParticleEmitter {
    const e = new ParticleEmitter(effect, position, direction);
    this.emitters.add(e);
    return e;
  }

  clear(): void {
    for (const layer of this.layers.values()) {
      layer.cfg.fill(null);
      layer.count = 0;
    }
    this.emitters.clear();
  }

  private normalize(v: Point, out: Vec3): void {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    out[0] = v[0] / len;
    out[1] = v[1] / len;
    out[2] = v[2] / len;
  }

  private spawn(effect: EffectConfig, origin: Point, direction: Point): void {
    const layer = this.layer(effect.layer);
    if (layer.count >= layer.spec.capacity) return;
    const i = layer.count++;

    // Posición y dirección según la forma del emisor.
    const shape = effect.shape;
    if (shape.type === 'cone') {
      this.sampleCone(direction, shape.angle, scratchDir);
      scratchPos[0] = origin[0];
      scratchPos[1] = origin[1];
      scratchPos[2] = origin[2];
    } else if (shape.type === 'sphere') {
      const z = 2 * this.random() - 1;
      const phi = this.random() * TWO_PI;
      const s = Math.sqrt(1 - z * z);
      scratchDir[0] = s * Math.cos(phi);
      scratchDir[1] = z;
      scratchDir[2] = s * Math.sin(phi);
      const r = shape.radius * Math.cbrt(this.random());
      scratchPos[0] = origin[0] + scratchDir[0] * r;
      scratchPos[1] = origin[1] + scratchDir[1] * r;
      scratchPos[2] = origin[2] + scratchDir[2] * r;
    } else {
      const phi = this.random() * TWO_PI;
      const r = shape.radius * Math.sqrt(this.random());
      scratchPos[0] = origin[0] + r * Math.cos(phi);
      scratchPos[1] = origin[1];
      scratchPos[2] = origin[2] + r * Math.sin(phi);
      scratchDir[0] = direction[0];
      scratchDir[1] = direction[1];
      scratchDir[2] = direction[2];
    }

    const speed = this.between(effect.speed);
    for (let k = 0; k < 3; k++) {
      layer.pos[i * 3 + k] = scratchPos[k];
      layer.vel[i * 3 + k] = scratchDir[k] * speed;
    }
    layer.age[i] = 0;
    layer.life[i] = Math.max(0.01, this.between(effect.lifetime));
    layer.size0[i] = this.between(effect.size);
    layer.size1[i] = layer.size0[i] * (effect.sizeEnd ?? 1);
    layer.rot[i] = this.random() * TWO_PI;
    layer.spin[i] = effect.spin ? this.between(effect.spin) : 0;
    layer.cfg[i] = effect;

    let start: RGBA = effect.color;
    let end: RGBA = effect.colorEnd ?? effect.color;
    if (effect.palette && effect.palette.length > 0) {
      start = effect.palette[Math.floor(this.random() * effect.palette.length)];
      end = [start[0], start[1], start[2], effect.colorEnd ? effect.colorEnd[3] : 0];
    }
    for (let k = 0; k < 4; k++) {
      layer.c0[i * 4 + k] = start[k];
      layer.c1[i * 4 + k] = end[k];
    }
  }

  /** Dirección al azar dentro de un cono de semiángulo `angle` alrededor de d (distribución uniforme sobre la casquete). */
  private sampleCone(d: Point, angle: number, out: Vec3): void {
    // Base ortonormal (u, v) perpendicular a d.
    const hx = Math.abs(d[1]) < 0.99 ? 0 : 1;
    const hy = Math.abs(d[1]) < 0.99 ? 1 : 0;
    scratchU[0] = hy * d[2];
    scratchU[1] = -hx * d[2];
    scratchU[2] = hx * d[1] - hy * d[0];
    const ul = Math.hypot(scratchU[0], scratchU[1], scratchU[2]) || 1;
    scratchU[0] /= ul;
    scratchU[1] /= ul;
    scratchU[2] /= ul;
    scratchV[0] = d[1] * scratchU[2] - d[2] * scratchU[1];
    scratchV[1] = d[2] * scratchU[0] - d[0] * scratchU[2];
    scratchV[2] = d[0] * scratchU[1] - d[1] * scratchU[0];

    const cosMax = Math.cos(angle);
    const cosT = 1 - this.random() * (1 - cosMax);
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const phi = this.random() * TWO_PI;
    const cu = Math.cos(phi) * sinT;
    const cv = Math.sin(phi) * sinT;
    for (let k = 0; k < 3; k++) out[k] = d[k] * cosT + scratchU[k] * cu + scratchV[k] * cv;
  }

  /** Avanza la simulación dt segundos: emisores, fuerzas, movimiento, rebotes y muerte de partículas. */
  update(dt: number): void {
    for (const e of this.emitters) {
      if (e.disposed) {
        this.emitters.delete(e);
        continue;
      }
      if (e.active && e.effect.rate) {
        const perFrame = e.effect.rate * dt;
        const carryBefore = e.carry;
        e.carry += perFrame;
        const n = Math.floor(e.carry);
        e.carry -= n;
        this.normalize(e.direction, scratchD);
        for (let k = 1; k <= n; k++) {
          // Cada partícula nace en el instante exacto en que se completó, dentro del cuadro: se reparten a lo largo
          // del camino recorrido (de la posición anterior a la actual) a la misma distancia entre sí a cualquier FPS.
          const t = (k - carryBefore) / perFrame;
          const p: Vec3 = [
            lerp(e.previous[0], e.position[0], t),
            lerp(e.previous[1], e.position[1], t),
            lerp(e.previous[2], e.position[2], t),
          ];
          this.spawn(e.effect, p, scratchD);
        }
      }
      e.previous[0] = e.position[0];
      e.previous[1] = e.position[1];
      e.previous[2] = e.position[2];
      if (e.finishing) this.emitters.delete(e);
    }

    for (const layer of this.layers.values()) {
      // De atrás hacia adelante: así borrar con remove() (que trae la última) no salta ninguna partícula.
      for (let i = layer.count - 1; i >= 0; i--) {
        layer.age[i] += dt;
        if (layer.age[i] >= layer.life[i]) {
          layer.remove(i);
          continue;
        }
        const cfg = layer.cfg[i]!;
        const p = i * 3;
        layer.vel[p + 1] -= GRAVITY * (cfg.gravity ?? 0) * dt;
        if (cfg.drag) {
          const f = Math.exp(-cfg.drag * dt);
          layer.vel[p] *= f;
          layer.vel[p + 1] *= f;
          layer.vel[p + 2] *= f;
        }
        layer.pos[p] += layer.vel[p] * dt;
        layer.pos[p + 1] += layer.vel[p + 1] * dt;
        layer.pos[p + 2] += layer.vel[p + 2] * dt;
        layer.rot[i] += layer.spin[i] * dt;

        // Las que rebotan descansan sobre el suelo (su centro a media diagonal del cuadrado); el resto lo atraviesa y muere.
        const floorY = GROUND_Y + 0.02 + (cfg.bounce === undefined ? 0 : layer.size0[i] * 0.71);
        if (layer.pos[p + 1] < floorY) {
          if (cfg.bounce === undefined) {
            layer.remove(i);
            continue;
          }
          layer.pos[p + 1] = floorY;
          if (layer.vel[p + 1] < 0) {
            layer.vel[p + 1] = -layer.vel[p + 1] * cfg.bounce;
            layer.vel[p] *= 0.7; // el suelo frena el deslizamiento
            layer.vel[p + 2] *= 0.7;
            if (layer.vel[p + 1] < 0.5) layer.vel[p + 1] = 0; // casi quieta: se asienta
          }
        }
      }
    }
  }

  /**
   * Escribe en cada capa los vértices de sus partículas (cuatro esquinas por partícula).
   * Billboard esférico: las esquinas salen del centro ± los ejes derecha y arriba de la cámara, que son
   * la primera y segunda FILA de la parte de rotación de la matriz de vista (view[0,4,8] y view[1,5,9]).
   */
  prepare(view: ArrayLike<number>): void {
    const rx = view[0];
    const ry = view[4];
    const rz = view[8];
    const ux = view[1];
    const uy = view[5];
    const uz = view[9];

    for (const layer of this.layers.values()) {
      const n = layer.count;
      if (n === 0) continue;

      let order: number[] | null = null;
      if (layer.spec.sort) {
        // Profundidad en el espacio de la cámara (negativa = delante): se dibuja primero lo más lejano.
        for (let i = 0; i < n; i++) {
          layer.depth[i] =
            view[2] * layer.pos[i * 3] + view[6] * layer.pos[i * 3 + 1] + view[10] * layer.pos[i * 3 + 2] + view[14];
        }
        order = layer.order;
        order.length = n;
        for (let i = 0; i < n; i++) order[i] = i;
        order.sort((a, b) => layer.depth[a] - layer.depth[b]);
      }

      const v = layer.vertices;
      let o = 0;
      for (let k = 0; k < n; k++) {
        const i = order ? order[k] : k;
        const cfg = layer.cfg[i]!;
        const t = Math.min(layer.age[i] / layer.life[i], 1);
        const sizeT = EASINGS[cfg.sizeCurve ?? 'linear'](t);
        const fadeT = EASINGS[cfg.fadeCurve ?? 'linear'](t);
        const half = lerp(layer.size0[i], layer.size1[i], sizeT) / 2;
        const r = lerp(layer.c0[i * 4], layer.c1[i * 4], fadeT);
        const g = lerp(layer.c0[i * 4 + 1], layer.c1[i * 4 + 1], fadeT);
        const b = lerp(layer.c0[i * 4 + 2], layer.c1[i * 4 + 2], fadeT);
        const a = lerp(layer.c0[i * 4 + 3], layer.c1[i * 4 + 3], fadeT);

        // Ejes del cuadrado: A (horizontal de la textura) y B (vertical), ya multiplicados por la mitad del lado.
        let ax: number, ay: number, az: number, bx: number, by: number, bz: number;
        const vx = layer.vel[i * 3];
        const vy = layer.vel[i * 3 + 1];
        const vz = layer.vel[i * 3 + 2];
        if (cfg.stretch) {
          // Estirado: A sigue la velocidad proyectada en la pantalla (sigue mirando a la cámara).
          const sx = vx * rx + vy * ry + vz * rz;
          const sy = vx * ux + vy * uy + vz * uz;
          const len = Math.hypot(sx, sy);
          const dx = len > 1e-4 ? sx / len : 1;
          const dy = len > 1e-4 ? sy / len : 0;
          const stretch = 1 + cfg.stretch * Math.hypot(vx, vy, vz);
          ax = (rx * dx + ux * dy) * half * stretch;
          ay = (ry * dx + uy * dy) * half * stretch;
          az = (rz * dx + uz * dy) * half * stretch;
          bx = (-rx * dy + ux * dx) * half;
          by = (-ry * dy + uy * dx) * half;
          bz = (-rz * dy + uz * dx) * half;
        } else {
          // Con giro: se rotan los ejes derecha y arriba alrededor de la mirada.
          const c = Math.cos(layer.rot[i]);
          const s = Math.sin(layer.rot[i]);
          ax = (rx * c + ux * s) * half;
          ay = (ry * c + uy * s) * half;
          az = (rz * c + uz * s) * half;
          bx = (-rx * s + ux * c) * half;
          by = (-ry * s + uy * c) * half;
          bz = (-rz * s + uz * c) * half;
        }

        const cx = layer.pos[i * 3];
        const cy = layer.pos[i * 3 + 1];
        const cz = layer.pos[i * 3 + 2];
        // Esquinas en sentido antihorario vista desde la cámara: (0,0) (1,0) (1,1) (0,1).
        o = putVertex(v, o, cx - ax - bx, cy - ay - by, cz - az - bz, r, g, b, a, 0, 0);
        o = putVertex(v, o, cx + ax - bx, cy + ay - by, cz + az - bz, r, g, b, a, 1, 0);
        o = putVertex(v, o, cx + ax + bx, cy + ay + by, cz + az + bz, r, g, b, a, 1, 1);
        o = putVertex(v, o, cx - ax + bx, cy - ay + by, cz - az + bz, r, g, b, a, 0, 1);
      }
    }
  }

  /** Dibuja todas las capas con partículas: una llamada por capa. Va después de la escena y antes de la interfaz. */
  draw(ff: FixedFunction, view: ArrayLike<number>): void {
    const gl = this.gl;
    if (!gl) return;
    this.prepare(view);
    if (this.activeCount === 0) return;

    ff.disable(LIGHTING); // sin luz: el color es el del vértice
    ff.enable(TEXTURE_2D);
    ff.setModelMatrix(IDENTITY4); // las posiciones ya están en coordenadas de mundo
    ff.setNormalMatrix(IDENTITY3);
    ff.setTextureMatrix(IDENTITY3);
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);
    gl.enable(gl.BLEND);
    gl.depthMask(false); // hacen depth test (un muro las tapa), pero no escriben profundidad
    gl.disable(gl.CULL_FACE);

    for (const layer of this.layers.values()) {
      if (layer.count === 0 || !layer.texture || !layer.vao || !layer.vbo) continue;
      if (layer.spec.blend === 'additive') gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      gl.bindVertexArray(layer.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, layer.vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, layer.vertices, 0, layer.count * 4 * FLOATS_PER_VERTEX);
      ff.drawElements(gl.TRIANGLES, layer.count * 6, gl.UNSIGNED_SHORT, 0);
    }

    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    ff.disable(TEXTURE_2D);
  }

  /** Vértices ya preparados de una capa (para pruebas). */
  verticesOf(layerName: string): Float32Array {
    const layer = this.layer(layerName);
    return layer.vertices.subarray(0, layer.count * 4 * FLOATS_PER_VERTEX);
  }
}

function putVertex(
  v: Float32Array,
  o: number,
  x: number,
  y: number,
  z: number,
  r: number,
  g: number,
  b: number,
  a: number,
  u: number,
  w: number,
): number {
  v[o] = x;
  v[o + 1] = y;
  v[o + 2] = z;
  v[o + 3] = r;
  v[o + 4] = g;
  v[o + 5] = b;
  v[o + 6] = a;
  v[o + 7] = u;
  v[o + 8] = w;
  return o + FLOATS_PER_VERTEX;
}
