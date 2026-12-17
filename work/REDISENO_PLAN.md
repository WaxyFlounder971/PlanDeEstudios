# REDISEÑO POR SECCIONES — Plan de ejecución (Sprint 2)

Proyecto: **WaxyFlounder971/PlanDeEstudios**, rama **dev2**. Base de partida: **v3.30.29**.
Este archivo es el contrato del trabajo. Se guarda en el repo como `work/REDISENO_PLAN.md`, junto a `work/REDISENO_PROGRESO.md` (estado) y `work/PENDIENTES_SPRINT3.md` (errores y mejoras de flujo que se encuentren y NO se arreglan ahora).

---

## 0. Mensaje para pegar al iniciar el chat nuevo

> Lee `work/REDISENO_PLAN.md` y `work/REDISENO_PROGRESO.md` (si existe) del repo WaxyFlounder971/PlanDeEstudios, rama dev2. Clona dev2, verifica que `service-worker.js` diga v3.30.29 o superior (si dice menos, avísame y espera mi zip). Empieza o continúa en la fase que indique el archivo de progreso. Sigue el plan al pie de la letra, sin hacerme preguntas salvo que algo bloquee. No hagas push. Entrégame solo zips acumulativos con los archivos editados en su carpeta.

Adjuntar al chat nuevo: este `.md` y `herramientas-auditoria.zip` (scripts de verificación).
Después de «continuar»: leer siempre el archivo de progreso y seguir donde quedó.

---

## 1. Objetivo

Rediseñar **cada pantalla** de la app para que respete **todo lo personalizable**: los 7 diseños, esquinas, espaciado, tipografía, tamaño de letra, etiquetas, ancho del contenido, enlaces rápidos, paletas (13 + personalizada), y los 3 modos (claro, color, oscuro).

Hoy los diseños solo cambian Configuración, el menú lateral y las esquinas globales. Las otras pantallas se ven igual en todos los diseños. El resultado buscado: que cambiar de diseño cambie **toda la app** de forma reconocible, pulida y coherente.

## 2. Reglas del trabajo

1. **Solo visual.** No cambiar lógica, datos, formato de guardado, flujos ni funciones. No rediseñar la navegación dentro de las pantallas.
2. Si se encuentra un **error, mejora de flujo o idea**, NO se arregla: se anota en `work/PENDIENTES_SPRINT3.md` con: pantalla, qué pasa, cómo reproducirlo, gravedad (alta/media/baja), propuesta. (Excepción: un error puramente visual causado por el rediseño sí se corrige.)
3. **CSS primero.** Tocar JS/HTML solo para agregar clases o atributos de enganche (`data-*`, clases) cuando el CSS no alcance. Sin cambiar comportamiento.
4. **No hacer push.** Trabajar en un clon local de dev2 y entregar zips.
5. Respetar finales de línea del archivo (varios usan CRLF): leer/escribir con `newline=''`.
6. Cada entrega sube la versión en `service-worker.js` (`const VERSION = "v3.30.NN"`) y el `?v=N` del CSS modificado en `index.html`. Actualizar `MAPA/MAPA_CSS.md` y `MAPA/MAPA_FUNCIONES-*.md` con una línea por fase.
7. Probar siempre en **modo demo**: `http://localhost:8123/index.html?demo=1` (servidor: `python3 -m http.server 8123` en la raíz).
8. **Honestidad:** en cada informe decir qué se verificó y qué NO se pudo verificar (fuentes de Google, datos reales con sesión, dev2 desplegado).

## 3. Estado actual (v3.30.29) — lo que ya existe y se reutiliza

Atributos en `<html>` que pone `js/ui/estilo-grafico.js` (función `pintar`):

| Atributo | Valores |
|---|---|
| `data-estilo-grafico` | `tarjetas` (por defecto), `plano`, `gaceta`, `orbita`, `bloques`, `video`, `chat` |
| `data-eg-esquinas` | `estilo` (según diseño), `rectas`, `suaves`, `redondas` |
| `data-eg-densidad` | `muy-compacta`, `compacta`, `comoda`, `amplia`, `muy-amplia` |
| `data-eg-tipo` | `estilo`, `roboto`, `times`, `minecraft`, `comic`, `maquina`, `fancy`, `marcador` |
| `data-eg-etiquetas` | `badge`, `texto` |
| `data-eg-enlaces` | `estilo`, `flotante`, `suelto`, `barra` |
| `data-eg-ancho` | `normal`, `amplio`, `completo` |
| `data-mode` / `data-palette` / `data-text-size` | modos `light`/`dark`/`true-dark`; 13 paletas + `personalizada`; 5 tamaños de letra |

Variables clave: `--eg-r` (esquina de **controles**) y `--eg-rb` (esquina de **cajas** = `min(--eg-r, 22px)`).
Escala por diseño: Tarjetas 999px · Plano/Bloques 4px · Gaceta/Video 8px · Órbita/Chat 999px · Rectas 0 · Suaves 10px · Redondas 999px.

Archivos relevantes:
- `css/design-system.css` (≈8.500 líneas): estilos base de TODA la app (Tarjetas es el «diseño de siempre»).
- `css/estilos-graficos.css` (≈1.400 líneas): diseños, controles de Personalizar y el bloque «UNA sola medida de esquinas» (listas de selectores de controles y cajas, con 3 ámbitos).
- `js/ui/estilo-grafico.js`: lista `ESTILOS_GRAFICOS`, ajustes y chips. Un diseño nuevo = una entrada + CSS + maqueta `.eg-maq-<id>`.
- Pantallas (`id` → carpeta JS): `seccion-resumen` → `js/resumen` · `seccion-agenda` → `js/agenda` · `seccion-horario` → `js/horario` · `seccion-tiempo-estudio` → `js/tiempo-estudio` · `seccion-semestres` → `js/semestres` · `seccion-comunidad` → `js/comunidad` · `seccion-finanzas` → `js/finanzas` · `seccion-plan-estudios` → `js/plan` · `seccion-asistente` → `js/asistente` · `seccion-notas` → `js/notas`. Secundarias: `seccion-datos-respaldo`, `seccion-notificaciones-recordatorios`, `seccion-liberar-espacio`, `seccion-notas-aprobacion`, onboarding y modales.
- Detalle importante: con Tarjetas + esquinas «estilo», la regla global de radios **no** se aplica (solo en Configuración y menú), para no tocar el aspecto histórico. Ver criterio de Tarjetas en la sección 4.

## 4. Criterios de aceptación (aplican a TODA fase y a los 7 diseños, Tarjetas incluido)

**Principal: COHERENCIA entre formas, radios, curvas y tamaños.**

1. **Radios.** Una sola escala por diseño. Todo control (botón, chip, etiqueta, campo, selector, interruptor, cuadro de color) usa `--eg-r` (limitado a la mitad de su alto). Toda caja (panel, tarjeta, modal, hoja) usa `--eg-rb`. Nunca conviven cuadrados y cápsulas en el mismo contexto sin razón de diseño.
2. **Radios anidados.** Un elemento dentro de una caja con padding tiene radio ≈ radio exterior − padding (mínimo 0), nunca mayor que su contenedor.
3. **Curvas y formas.** Avatares, iconos en contenedor, miniaturas, barras de progreso, indicadores y «thumbs» de interruptores siguen la misma lógica. Avatar circular salvo esquinas «Rectas» (entonces cuadrado). Barras de progreso: extremos acordes a `--eg-r`.
4. **Tamaños.** Alturas de control en escala (táctil ≥ 34 px en celular, ≥ 30 px en escritorio), iconos en pocos tamaños fijos (16/20/24/32), tipografía en pasos consistentes, espaciados derivados del espaciado elegido. Nada de valores sueltos «porque sí».
5. **Tarjetas** debe cumplir exactamente los mismos criterios. Se permite que cambie ligeramente donde hoy sea incoherente (ej.: cajas con 16px junto a controles de cápsula y cajas de 22px); **la identidad visual de Tarjetas se conserva** (paneles con relieve, cápsulas, degradados). Cualquier cambio visible en Tarjetas se anota en el informe de la fase.
6. **Diferenciación.** En cada pantalla los 7 diseños deben verse claramente distintos (comprobar con hoja de contacto).
7. **Contraste.** Texto normal ≥ 4,5:1 y texto grande ≥ 3:1 en las 13 paletas × 3 modos. Los estados activos legibles con cualquier paleta (amarillo, verde, cyan, blanco son los críticos).
8. **Sin desbordes ni textos cortados** a 390, 768, 1440 y 1920 px de ancho, con la letra más grande y las 8 tipografías (Monocraft y Marcador son las más anchas).
9. **Responden a todo:** esquinas (4), espaciado (5), ancho (3), etiquetas (2), tamaño de letra (5), modo (3).
10. **Rendimiento.** Sin listas de selectores gigantes repetidas, sin `!important` salvo para vencer reglas heredadas, sin animaciones nuevas pesadas; respetar `prefers-reduced-motion` y el modo de rendimiento reducido.
11. **Accesibilidad.** Foco visible, nombres accesibles, objetivos táctiles, no depender solo del color.
12. **Cero errores de JavaScript** en consola en todo el barrido.

## 5. Método de cada fase (la misma para todas)

1. **Inventario:** abrir la pantalla en demo, listar sus componentes y las clases que usa (cabecera, tarjetas, filas, chips/badges, pestañas, botones, indicadores, modales, estados vacíos).
2. **Mapeo a primitivas** (definidas en la Fase 0): cada componente de la pantalla se ata a una primitiva del diseño. Preferir reglas por primitiva, no por pantalla.
3. **Estilos por diseño:** escribir el aspecto de la pantalla para los 7 diseños en `css/disenos-secciones.css` (bloque con banner `/* ===== PANTALLA: X ===== */`).
4. **Verificación automática** (scripts en `herramientas-auditoria.zip`): barrido de desbordes/radios/contraste/errores JS en 7 diseños × 4 esquinas × 5 espaciados (adaptar `battery.py`/`r2.py`/`box.py` a la pantalla), 8 tipografías al tamaño máximo (`big.py`), 3 modos × 13 paletas (`final.py`), 390/768/1440/1920 px. Correr además las pruebas de `tests/` de esa pantalla si existen (`node tests/<archivo>.mjs`).
5. **Revisión visual:** generar la **hoja de contacto** de los 7 diseños de esa pantalla (claro y oscuro) y revisarla uno mismo antes de entregar. Corregir lo que se vea mal. Entregar también `vista-previa-faseN.png`.
6. **Pendientes:** todo lo no visual que se haya encontrado va a `work/PENDIENTES_SPRINT3.md`.
7. **Cierre:** actualizar `work/REDISENO_PROGRESO.md`, subir versiones, MAPA, y armar el zip.

### Entrega de cada fase
- Un zip **acumulativo** (todos los archivos cambiados desde v3.30.29, cada uno en su carpeta), `PlanDeEstudios-v3.30.NN.zip`, más la vista previa PNG.
- Informe corto en español: qué cambió, qué se probó, qué NO se pudo probar, cambios visibles en Tarjetas, pendientes nuevos. Terminar diciendo cómo subir (arrastrar carpetas `css`, `js`, `MAPA`, `work` completas más `index.html` y `service-worker.js`; Ctrl+F5).

## 6. Fases

| Fase | Contenido | Esfuerzo sugerido |
|---|---|---|
| **0** | **Fundación.** (a) Auditar **Tarjetas** app-wide contra los criterios 1–5 y listar incoherencias (radios mezclados, tamaños sueltos) con medición automática; corregirlas. (b) Definir **primitivas por diseño**: superficie (tarjeta/plana/rellena), encabezado de sección, fila de lista, chip/insignia, pestañas/segmentado, indicador/estadística, barra de progreso, estado vacío, ventana emergente/hoja, campo, botón (primario/secundario/discreto). Escala de tamaños y de espaciado. (c) Crear `css/disenos-base.css` y `css/disenos-secciones.css` (enlazar en `index.html`). (d) Adaptar los scripts a un barrido de **todas las pantallas** (reutilizable en cada fase). (e) Crear `work/REDISENO_PROGRESO.md` y `work/PENDIENTES_SPRINT3.md`. | Alto |
| 1 | **Resumen** + encabezados comunes (`.app-encabezado`, selector de semana) | Medio |
| 2 | **Agenda**: lista, calendario, cronograma, filtros, ventanas | Medio |
| 3 | **Horario** (cuadrícula, bloques de materia, barras) | Medio |
| 4 | **Notas rápidas** (+ editor, notas de aprobación) | Medio |
| 5 | **Tiempo de estudio**, parte A (inicio, temporizador, materias) y parte B (competencias, celebración, estadísticas, finales) | Alto |
| 6 | **Semestres** | Medio |
| 7 | **Plan de Estudios**, parte A y parte B | Medio |
| 8 | **Comunidad** (amigos, analítica) | Medio |
| 9 | **Finanzas**, parte A y parte B (tarjetas, hoja de ajustes, barra inferior en celular) | Medio |
| 10 | **Asistente** (chat) | Medio |
| 11 | **Pantallas secundarias y globales:** respaldo, notificaciones, liberar espacio, onboarding, diálogos, avisos, menú móvil | Medio |
| 12 | **Resto de Configuración** (Ajustes generales, Navegación, Logo) y **barrido final** de toda la app: matriz completa, rendimiento, accesibilidad, documentación | Alto |

Orden: de lo más visible a lo más complejo. Una fase puede partirse en 2 entregas si es grande.

## 7. Registro de progreso (`work/REDISENO_PROGRESO.md`)

Formato (se actualiza al final de cada fase y, en fases largas, al terminar cada pantalla):

```
# Progreso del rediseño
Versión actual: v3.30.NN
| Fase | Estado (pendiente / en curso / hecha) | Versión | Notas |
Fase en curso: N — falta: ...
Decisiones tomadas: ...
Cambios visibles en Tarjetas: ...
```

Si el límite de uso corta el trabajo a medias, la siguiente sesión empieza leyendo este archivo y revisando `git status` del clon para retomar.

## 8. Pendientes ya conocidos (copiar a `work/PENDIENTES_SPRINT3.md` en la Fase 0)

- **Menú activo de Órbita y Bloques:** con amarillo, verde y cyan (modo oscuro) y blanco (claro) el texto queda entre 2,9 y 3,7:1. Viene del `--on-accent` fijo de cada paleta en `design-system.css`.
- **Combinaciones guardadas antiguas** no guardan Ancho ni Enlaces rápidos; al aplicarlas esos dos ajustes quedan como estén. Decidir si se migran.
- **Enlaces rápidos «Barra» en columna angosta** (riel): resuelto en CSS en v3.30.27; verificar con datos reales.
- **Etiqueta «Asistente0»** en el menú del demo: parece un contador pegado al texto; revisar si es insignia sin estilo.
- **Horario:** los nombres largos de materia se parten a mitad de palabra («Macroeconomí-a») en los bloques; revisar ancho mínimo o corte.
- **Partes internas con esquina 0** (`horario-barra-expandir`, `te-pestanas-finales-materias`, `nota-card-foot`, `materia-cuerpo`): confirmar que es intencional (van pegadas a su caja).
- **Botones de opción de 29 px de alto en celular** en Tarjetas (en Personalizar ya se elevó a 34 px); revisar el resto de la app.
- **El demo siempre arranca en oscuro** (`MODO_DEMO` en `main.js`); no es error de la app real, pero conviene un modo demo que respete la preferencia.
- **Fuentes de Google** (Roboto, DM Sans, Marcador, Fancy): no se pueden verificar en el demo; confirmar en dev2.
- Datos reales con sesión iniciada y sincronización: no verificados en pruebas automáticas.

## 9. Fuera de alcance (anotar, no hacer)

Nuevas funciones, nuevos flujos, reorganizar menús o pantallas, cambios de datos o de sincronización, traducciones, cambios en el servidor, push al repositorio.

## 10. Recomendación de modelo y esfuerzo

- Modelo: **Sonnet 5.5**.
- Esfuerzo **Medio** para las fases repetitivas; **Alto** solo en las fases 0 y 12 (y 5 si se hace en una sola pasada).
- Con límite de uso por ventana de 5 horas, el proceso se detiene solo; basta con escribir «continuar» al reiniciarse.
- Chat nuevo para la ejecución (el historial largo encarece cada mensaje).
