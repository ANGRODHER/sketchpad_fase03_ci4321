// Texturas de las partículas, generadas por código (sin imágenes ni créditos de terceros).
// Cada función devuelve un arreglo RGBA como las de textures.ts; createTexture lo sube a la GPU.
// Todas son blancas: el color real de cada partícula lo pone su color de vértice (se multiplica).
import type { Pixels } from './textures';

/** Crea una textura cuadrada evaluando fn en el centro de cada pixel, con x e y en [-1, 1] (y arriba). */
function generate(size: number, fn: (x: number, y: number) => number): Pixels {
  const data = new Uint8Array(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = ((px + 0.5) / size) * 2 - 1;
      const y = ((py + 0.5) / size) * 2 - 1;
      const alpha = Math.min(1, Math.max(0, fn(x, y)));
      const i = (py * size + px) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(alpha * 255);
    }
  }
  return { width: size, height: size, data };
}

/** Círculo suave: brillo que se apaga hacia el borde (alfa = (1 - r)²). Destellos, energía, halos. */
export function glowPixels(): Pixels {
  return generate(64, (x, y) => {
    const r = Math.hypot(x, y);
    return r >= 1 ? 0 : (1 - r) * (1 - r);
  });
}

/** Punto brillante de núcleo muy concentrado. Al estirarlo en la dirección de la velocidad parece una chispa. */
export function sparkPixels(): Pixels {
  return generate(32, (x, y) => {
    const r = Math.hypot(x, y);
    return r >= 1 ? 0 : Math.pow(1 - r, 2.2) * 1.4;
  });
}

/** Cuadrito de 8 × 8 pixeles con borde más oscuro: escombros y confeti. Se usa con filtro NEAREST (pixel art). */
export function debrisPixels(): Pixels {
  const size = 8;
  const data = new Uint8Array(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const edge = px === 0 || py === 0 || px === size - 1 || py === size - 1;
      const shade = edge ? 170 : 255;
      const i = (py * size + px) * 4;
      data[i] = shade;
      data[i + 1] = shade;
      data[i + 2] = shade;
      data[i + 3] = 255;
    }
  }
  return { width: size, height: size, data };
}
