# Tanque flotante (Fase 3): partículas, efectos y audio
 
Un tanque futurista que flota sobre una arena con árboles, flores, cajas y paredes de ladrillo. Se mueve libremente, apunta con su torreta y dispara contra cinco objetivos flotantes y tres torretas enemigas. La escena 3D y el HUD del juego se dibujan con WebGL2 y el módulo FixedFunction (FF). Esta fase agrega un sistema propio de partículas, efectos visuales integrados al combate y música y sonidos.
 
## Team Sketchpad
 
Angel Rodriguez
 
Alejandro Zambrano
 
## Requisitos
 
- Node.js 18 o superior (probado con Node 24)
- npm
- Un navegador con soporte de WebGL2
 
## Ejecutar
 
1. Instalar las dependencias. 
 
```
npm install
```
 
2. Iniciar el servidor de desarrollo.
 
```
npm run dev
```
 
3. Abrir `http://localhost:5173` en el navegador.
 
## Controles
 
- `W` / `S`: avanzar y retroceder. `A` / `D`: girar el tanque.
- `←` / `→`: girar la torreta. `↑` / `↓`: subir o bajar el cañón.
- `1`, `2`, `3` o `F`: nivel de fuerza (`F` los recorre en ciclo).
- `Espacio`: disparar (solo si la bala está disponible).
- `C`: cambiar de cámara (tercera persona → cenital → primera persona).
- `V`: cambiar el color del tanque (plata, azul, morado, dorado, verde).
- `Q`: probar chispas delante del tanque.
- `E`: probar una explosión delante del tanque.
- `T`: iniciar la celebración de confeti y fuegos artificiales.
- `Y`: lanzar un rayo de plasma amistoso desde el cañón para ver su estela.
- `L`: cambiar la lluvia (ligera → intensa → apagada).
- `R`: reiniciar el juego.
 
Mantener una tecla de acción (`Espacio`, `R`, `C`, `V`, `1`, `2`, `3`, `F`, `Q`, `E`, `T`, `Y`, `L`) cuenta como una sola pulsación; las teclas de movimiento funcionan de forma continua.
 
## Fase 3: partículas y efectos

`src/particles.ts` implementa un sistema de partículas propio, simulado en CPU y dibujado con FF, sin shaders personalizados. Los efectos se describen con parámetros (`EffectConfig`) y pueden emitir desde un cono, una esfera o un disco. Cada partícula admite velocidad, duración, tamaño, color, gravedad, fricción, giro, estiramiento y rebote en el suelo.

- Las partículas son billboards que miran a la cámara. Se simulan por capa y se agrupan en buffers dinámicos; cada capa se dibuja con una llamada. Las partículas no escriben profundidad, pero sí respetan la profundidad de la escena.
- Hay tres capas: `debris` usa mezcla alfa y ordena de lejos a cerca; `glow` y `spark` usan mezcla aditiva. Sus capacidades son 800, 1200 y 2500 partículas, respectivamente.
- `src/particleTextures.ts` genera por código las texturas de resplandor, chispa y escombro. El generador aleatorio con semilla fija hace reproducibles las secuencias de partículas.
- Los emisores continuos generan lluvia y estelas de proyectiles. Las partículas de las estelas se distribuyen a lo largo del trayecto recorrido, aunque cambie la frecuencia de cuadros.

### Efectos durante la partida

- Al disparar, el cañón produce un fogonazo y la bala deja una estela de brillo y brasas. Los impactos de la bala producen chispas.
- Los rayos de plasma enemigos dejan una estela luminosa y generan chispas al impactar con el tanque, una pared o el suelo. Al recibir impactos, el tanque pierde salud; al ser destruido, explota y la lluvia pasa a intensidad alta.
- Destruir objetivos o torretas produce una explosión con destello, bola de fuego, chispas y escombros. Al destruir los ocho objetivos comienza una celebración de cuatro segundos con confeti y fuegos artificiales. `T` permite probarla en cualquier momento.
- `L` alterna entre lluvia ligera, intensa y apagada. La lluvia acompaña al tanque.

## Audio y secuencia secreta

`src/audio.ts` contiene los administradores de música y efectos de sonido con Web Audio API. El audio se desbloquea con la primera tecla o interacción del usuario: entonces comienza la música de fondo en bucle. Los disparos del tanque y de las torretas tienen sonidos; destruir objetivos reproduce otro efecto. Al completar la partida suena la pista de victoria y al ser destruido el tanque, la de derrota. Reiniciar vuelve a la música de fondo.

La secuencia `C`, `A`, `T` reproduce un video a pantalla completa dentro del área de juego. Al terminar, la partida se reinicia.

## La escena
 
- **Skybox:** un cubo de seis caras con textura que acompaña al tanque, se dibuja primero y sin escribir profundidad.
- **Suelo:** un plano texturizado de 40 × 40. El tanque no puede salir de la arena (±18.5).
- **Billboards cilíndricos:** 4 árboles y 6 flores, siempre de cara al jugador pero verticales (giran solo alrededor del eje Y). Son solo estéticos: no colisionan con el tanque ni con la bala. Como el shader de FF no descarta píxeles transparentes, se dibujan al final, ordenados de lejos a cerca, con mezcla alfa y sin escribir profundidad.
- **Obstáculos (cobertura):** 3 paredes de ladrillo y 6 cajas de madera. Bloquean al tanque y a la bala. Son cajas del tamaño real (`createTiledBoxData` en `src/meshes.ts`) con coordenadas de textura proporcionales a sus medidas, así los ladrillos y las tablas no se estiran. Sus posiciones y tamaños están en `OBSTACLES` (`src/constants.ts`).
- **Objetivos y combate:** 5 esferas flotantes y 3 torretas enemigas que giran hacia el tanque, cargan y disparan rayos de plasma. El tanque tiene una barra de salud; los impactos la reducen y, al agotarse, queda destruido hasta reiniciar. Destruir cada objetivo o torreta suma un punto (8 en total).
 
## Árbol de escena
 
`src/scene.ts` define un árbol n-ario de `SceneNode`. Cada nodo tiene una matriz local (relativa al padre) y una de mundo; `updateWorldMatrices` las calcula con una pila: `mundo(hijo) = mundo(padre) * local(hijo)`. En cada matriz local el orden es traslación, rotación y escala.
 
```
mundo
├─ skybox (6 caras), suelo, cuadrícula, parches bajo las torretas enemigas
├─ billboards ×10 (árboles y flores)
├─ tanque (posición, flotación, rumbo)
│  ├─ casco: caja, nariz (cuña triangular), 4 propulsores (círculos)
│  ├─ anillo (desplazamiento * inclinación * giro) ─ malla triangular
│  └─ torreta (giro ← →): base cilíndrica, cúpula
│     └─ pivote del cañón (elevación ↑ ↓): tubo, boca, punta (origen del disparo y de la cámara en primera persona)
├─ torreta enemiga ×3: base, franja ─ cabeza (gira hacia el tanque) ─ pivote ─ tubo, boca
├─ objetivos ×5
└─ bala, puntos de la trayectoria
```
 
## Anillo triangular
 
El anillo va horizontal, alineado con el casco, y reacciona al movimiento (`updateRing` en `src/main.ts`):
 
- Gira en sentido contrario al giro del tanque y conserva el ángulo al soltar la tecla.
- Se desplaza en sentido opuesto a la velocidad local del tanque (se retrasa al avanzar) y vuelve suavemente a (0, 0) al frenar.
- Se inclina un poco en contra del empuje: al avanzar se levanta su frente, al girar se inclina hacia afuera de la curva.
 
Las constantes `RING_*` de `src/constants.ts` ajustan cuánto se mueve y qué tan rápido responde.
 
## Disparo y física
 
- Mientras no haya un disparo en el aire, la bala reposa en la punta del cañón y lo acompaña. Solo hay una bala a la vez y los disparos son ilimitados.
- El disparo sale de la punta del cañón, en la dirección del tubo (en 3D, ya que el tanque y la torreta giran), con la rapidez del nivel de fuerza elegido: 6, 8 o 10. La elevación del cañón va de −5° a 60°.
- La trayectoria es una parábola con gravedad constante (`GRAVITY = 5`, un valor de juego): `posición(t) = origen + velocidad·t + ½·g·t²`, evaluada directamente en el tiempo de vuelo.
- La bala avanza en pasos fijos de 1/120 s (`SIM_STEP`) con un acumulador, así que un mismo disparo dura lo mismo y cae en el mismo lugar a 30 o a 144 FPS.
- Una línea de puntos muestra la trayectoria prevista y se detiene al chocar con una torreta enemiga o con un obstáculo.
- El disparo termina, y vuelve a estar disponible, cuando la bala toca un objetivo, una torreta enemiga, un obstáculo o el suelo.
 
## Colisiones
 
`intersectAABB(a, b, ejes)` en `src/physics.ts` devuelve la tupla `[colisión, vector]`: si las cajas se solapan en todos los ejes revisados, el vector es el desplazamiento mínimo para sacar `a` de `b` (se elige el eje de menor solape).
 
- **Tanque contra torretas enemigas y obstáculos:** se revisa solo el plano del suelo (`GROUND_AXES`), así que el empuje es siempre en x o z. Como el otro eje sigue avanzando, el tanque se desliza a lo largo de las paredes.
- **Bala contra obstáculos:** la bala se detiene. Contra las torretas enemigas, las destruye. Contra los objetivos esféricos, hay acierto si la distancia entre centros es menor que la suma de los radios.
- **Billboards:** no colisionan.
 
## Interfaz 2D
 
`src/hud.ts` arma un segundo árbol n-ario y lo dibuja después de la escena con una cámara ortográfica en pixeles (`mat4.ortho`), sin borrar el color, así la escena 3D se ve detrás. Muestra la cámara actual, el puntaje, el indicador de fuerza y la salud del tanque; en primera persona también muestra una mira. Todo usa texturas: los textos salen de un atlas de fuente de pixeles (`src/font.ts`) y cada letra elige su celda con la matriz de textura. La página HTML también muestra los atajos principales y las teclas de prueba de efectos.
 
## Cámaras
 
- **Tercera persona:** detrás y por encima del tanque, en la dirección en que apunta la torreta.
- **Cenital:** encima del tanque, mirando hacia abajo, con −Z siempre arriba de la pantalla.
- **Primera persona:** desde la punta del cañón, mirando a lo largo del tubo. La bala en reposo no se dibuja en esta cámara, para no tapar la vista.
 
## Game loop
 
Cada cuadro (`frame` en `run`) ejecuta tres pasos en este orden:
 
1. `processInput` convierte las teclas registradas desde el cuadro anterior en una sola estructura `Input`.
2. `update(dt, world)` aplica la entrada (movimiento, giros, fuerza, cámara, color y reinicio), actualiza torretas y rayos de plasma, atiende los disparos, avanza los proyectiles y simula emisores y partículas.
3. `render` dibuja el skybox, la escena opaca, los billboards, las partículas y, por último, la interfaz 2D con la cámara ortográfica.
 
`dt` es el tiempo desde el cuadro anterior, en segundos, limitado a 0.1 s: una pestaña oculta no provoca saltos al volver a mostrarse. Todo movimiento es velocidad por `dt`, así que el tanque avanza igual en una pantalla de 60 Hz que en una de 120 Hz.
 
## Otros comandos
 

| `npm run build`   | Revisa los tipos con `tsc` y compila en `dist/`     |

 
## Estructura del proyecto
 
```
index.html                 estructura de la página
src/main.ts                WebGL, construcción del árbol, entrada, simulación, cámaras y render
src/scene.ts               árbol de escena n-ario y recorrido con pila
src/hud.ts                 interfaz 2D: árbol propio y cámara ortográfica
src/font.ts                fuente de pixeles 5x7 en un atlas
src/particles.ts           simulación, emisores y renderizado de partículas
src/effects.ts             configuraciones y grupos de efectos visuales
src/particleTextures.ts     texturas procedurales de partículas
src/easing.ts              curvas de animación para tamaño y desvanecimiento
src/audio.ts               carga y reproducción de música y efectos de sonido
src/textures.ts            texturas generadas por código (caja, ladrillo e interfaz) y carga de imágenes
src/textures/              imágenes PNG: árboles, flores, suelo, tanque, torres enemigas y skybox
src/music/                 pistas de música
src/sound/                 efectos de sonido
src/meshes.ts              caja (también con UV por tamaño), cuña, plano, anillo triangular y cuadrados
src/spheres.ts             esferas (con UV)
src/cylinders.ts           cilindros cerrados (con UV)
src/physics.ts             tiro parabólico, colisiones esfera y AABB, trayectoria
src/constants.ts           medidas, colores, velocidades, posiciones y cámaras
src/vendor/ff/             FF v1.2.0 (solo lectura; no editar)
```
 
## Solución de problemas
 
- **Página en blanco o "WebGL2 is not available."** Activa la aceleración por hardware en el navegador o prueba con otro.
- **El puerto 5173 está en uso.** Cierra el otro proceso o ejecuta `npx vite --port 3000`.
 
## Créditos y recursos
 
### Texturas
 
- **Imágenes PNG de `src/textures/`** (árboles, flores, suelo, tanque, torres enemigas, corrupción y skybox)
- **Texturas de partículas:** generadas por código en `src/particleTextures.ts`.

### Audio

- `15. Artificial Rain.mp3`: tema de fondo de *Lorn's Lure*, compuesto por PHRAKTURE (uso no comercial).
- `Persona 4 - Specialist.mp3`: tema de victoria de la banda sonora de *Persona 4*, compuesto por Shoji Meguro (uso no comercial).
- `Simon and Garfunkel - The Sound of Silence (1966).mp3`: tema de derrota, compuesto por Simon and Garfunkel.
- Los sonidos de disparo y destrucción están en `src/sound/`; sus fuentes se indican junto a sus importaciones en `src/main.ts`.
 
### Código y herramientas
 
- **FixedFunction (FF) v1.2.0:** módulo del curso.
- **gl-matrix** (licencia MIT), **Vite** y **TypeScript**.
 
### Referencias de la física y del diseño
 
- OpenStax, *College Physics*, sección 3.4 "Projectile Motion": https://openstax.org/books/college-physics/pages/3-4-projectile-motion
- OpenStax, *University Physics Volume 1*, sección 4.3 "Projectile Motion".
- Glenn Fiedler, "Fix Your Timestep": https://new.gafferongames.com/post/fix_your_timestep/
- MDN, "3D collision detection": https://developer.mozilla.org/en-US/docs/Games/Techniques/3D_collision_detection
 
