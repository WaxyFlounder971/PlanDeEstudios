# Progreso del rediseño
Versión actual: **v3.30.34** (base de partida v3.30.29, rama dev2)

| Fase | Estado | Versión | Notas |
|---|---|---|---|
| 0 Fundación | **hecha** | v3.30.30 | Tokens, escala de radios única, primitivas, scripts de barrido, archivos de trabajo. Tarjetas 274 → 0 desviaciones de radio. |
| 1 Resumen + encabezados | **hecha** | v3.30.31 | Encabezado común (`.app-encabezado`, todas las pantallas) y Resumen completos en los 7 diseños. Contraste de Resumen: 0 hallazgos en 3 modos × 13 paletas × 7 diseños. |
| 2 Agenda | **hecha** | v3.30.32 | Lista, Calendario (mensual/semanal), Cronograma, filtros y ventana en los 7 diseños + componentes comunes (segmentado, botones, campo, etiqueta, ventana). |
| 3 Horario | **hecha** | v3.30.33 | Cuadrícula, bloques de materia, franjas fijas, tarjeta de información, panel de Amigos y ventana de agregar en los 7 diseños. |
| 4 Notas rápidas | **hecha** | v3.30.34 | Lista, cuadrícula, editor, orden/vista, etiquetas; notas de aprobación (dentro de Configuración) comprobadas. |
| 5 Tiempo de estudio (A y B) | pendiente | | |
| 6 Semestres | pendiente | | |
| 7 Plan de Estudios (A y B) | pendiente | | |
| 8 Comunidad | pendiente | | |
| 9 Finanzas (A y B) | pendiente | | |
| 10 Asistente | pendiente | | Ver «Decisiones»: en el demo el botón Asistente abre Configuración. |
| 11 Secundarias y globales | pendiente | | |
| 12 Resto de Configuración + barrido final | pendiente | | Incluye retirar lo que quede duplicado y la cabecera de desplegables (24 px). |

**Fase en curso:** ninguna — falta empezar la Fase 5 (Tiempo de estudio, parte A).

## Qué dejó la Fase 0 (léelo antes de empezar cualquier fase)
- `css/disenos-base.css` (se carga después de `estilos-graficos.css`):
  1. **Escalas** en `<html>`: `--eg-ri` (caja dentro de caja = `--eg-rb` − 8 px), `--eg-ra` (avatar), alturas `--eg-h-1..3` (32/40/48), `--eg-touch` (30 px escritorio, 34 px celular), iconos `--eg-ico-1..4` (16/20/24/32), tipografía `--eg-fs-1..5`, espaciado por densidad: multiplicador `--eg-k` (0,5 · 0,75 · 1 · 1,3 · 1,6) y `--eg-pad-box` (24), `--eg-pad-row` (8), `--eg-gap` (14), `--eg-sec` (14), todos × `--eg-k`. **Regla de oro:** las pantallas escriben `calc(Npx * var(--eg-k))` con el valor de siempre, así Tarjetas no cambia en «Normal».
  2. **Radios, UNA regla**: controles → `--eg-r`; cajas → `var(--_rin, var(--eg-rb))`; cada caja pone `--_rin: var(--eg-ri)` a sus hijos, así toda caja anidada usa el radio interior sin listas de «anidadas». Opciones dentro de un segmentado: `--eg-r − 4px`. Avatar = círculo (cuadrado con «Rectas»). Piezas pegadas a su caja (`.materia-cuerpo`, `.nota-card-foot`, `.horario-barra-expandir`, `.te-pestanas-finales-materias`, `.horario-col-dia`) = 0 a propósito.
  3. **Área táctil**: lista de botones chicos con un `::after` invisible de `inset:-8px` (llega a 34 px). Utilidad `.eg-toque` para sumar más.
  4. **Primitivas** `--dp-*` por diseño (superficie `sf`, encabezado `hd`, fila `rw`, chip `ch`, segmentado `tb`, estadística `st`, barra `br`, vacío `em`, ventana `md`, campo `fd`, botón `bp/bs/bd`) y sus clases `.dp-sf .dp-hd .dp-rw .dp-ch .dp-tb .dp-st .dp-br .dp-em .dp-md .dp-fd .dp-b(--p|--d)`. Tarjetas = el aspecto de siempre.
- `css/disenos-secciones.css`: un bloque con banner por pantalla. **Cada fase** (a) agrega allí las cajas y controles propios de la pantalla (pareja de reglas «caja» + «hijos → `--_rin`») y (b) mapea sus componentes a `var(--dp-*)` para los diseños que no son Tarjetas.
- `work/galeria-primitivas.html`: galería de primitivas (`?d=plano&m=light&p=verde&e=rectas&n=amplia`). Sirve para ver una primitiva nueva en los 7 diseños antes de aplicarla a una pantalla.
- Se **retiró** de `estilos-graficos.css` el bloque «UNA sola medida de esquinas» (tres listas gigantes) y la línea «Cajas propias de cada pantalla»; `--eg-r` y `--eg-rb` siguen definidas allí.
- Herramientas nuevas (zip aparte `herramientas-auditoria-v2.zip`): `run.sh` (levanta el servidor y corre el script), `auditoria_app.py` (radios por nivel, anidados, alturas, iconos, táctil), `barrido.py` (desbordes, textos cortados, contraste, JS; anchos/diseños/esquinas/tipografías/modo/paleta), `galeria.py` (hoja de contacto + contraste de primitivas en 13 paletas × 3 modos × 7 diseños), `shots.py`.

## Decisiones tomadas
- **Radio interior = `--eg-rb` − 8 px** (no − 14 px): con el relleno completo (24 px) la fórmula pura daría 0 y las filas de Tarjetas perdían su forma. En Tarjetas: filas 14 px dentro de cajas de 22 px. Plano/Bloques/Gaceta/Video/Suaves quedan casi rectas dentro de la caja.
- Los **campos** (input, select) son controles: en Tarjetas pasan de 10 px a cápsula (igual que sus botones).
- Los activos de **Plano, Gaceta, Órbita, Bloques y Video** se invierten (texto del lienzo sobre `--text-primary`); **Chat** usa tinte + anillo; **Tarjetas** conserva su degradado. Ninguno depende de `--on-accent` salvo Tarjetas (como siempre).
- Botón con forma de caja (`.resumen-meta-mini`, `.agenda-estudio-hoy-card`, `.te-pestana-final-materias`): usan radio de caja, no de control (lista de exclusión en `disenos-base.css`, regla en `disenos-secciones.css`).
- **Estilos que se inyectan desde JS** (agenda.js, comunidad.js, notas*.js, tiempo-estudio*.js, plan-importacion.js, semestres-wrapped.js, onboarding.js, analitica.js, folder-intro.js) llegan DESPUÉS del CSS: ganarles con prefijo `html ` o `!important` en radios.
- En el **demo** el botón «Asistente» termina abriendo Configuración: la Fase 10 debe encontrar cómo ver la pantalla (forzar la sección visible por script en la prueba).
- Pruebas `tests/*.mjs`: pasan 23 de 24; `finanzas-S3-logica.mjs` falla igual en v3.30.29 (no es del rediseño).

## Cambios visibles en Tarjetas (Fase 0)
1. Encabezados de pantalla (`.app-encabezado`) y panel principal de Horario: esquina 16 → 22 px.
2. Filas dentro de una tarjeta (Agenda, Comunidad, Plan, Semestres…): 22 → 14 px (y en Resumen/Plan de nivel superior, 8/16 → 22 px).
3. Campos de búsqueda y de texto: 10 px → cápsula.
4. Botones de icono de Notas (32 px) y `.btn-icono-fantasma`: 8/10 px → círculo.
5. Opciones de los segmentados en celular: de 29 a 34 px de alto.
6. Zona táctil ampliada (invisible) en 9 tipos de botones chicos; no mueve nada.
Diferencia medida en 9 pantallas a 1440 px: entre 10 y 800 píxeles distintos por pantalla (de ~1,3 millones).

## Verificado en la Fase 0
Auditoría de radios: 7 diseños × 4 esquinas × 9 pantallas a 1440 px = 0 desviaciones; Tarjetas a 390 px = 0. Barrido de desbordes/cortes: 189 vistas (390, 768, 1920 px × 7 diseños) = 0. `battery.py` (Configuración) 1440 y 390 = 0. `big.py` (8 tipografías, letra grande) sin desbordes. `final.py` idéntico a v3.30.29. Galería: 13 paletas × 3 modos × 7 diseños, todas las primitivas ≥ 4,6:1. Sin errores de JavaScript.

## NO verificado
Fuentes de Google (Roboto, DM Sans, Marcador, Fancy, Archivo, Space Grotesk): en el demo caen a la de reserva. Datos reales con sesión y sincronización. Dev2 desplegado (service worker y caché). Pantalla Asistente real (ver Decisiones). Contraste del botón/pestaña activa de Tarjetas (degradado) se midió con su primer tono.

---
## Fase 1 — Resumen + encabezados comunes (v3.30.31)
**Qué hay.** `disenos-secciones.css`: bloque «COMÚN: encabezado de pantalla» (afecta a `.app-encabezado` de Resumen, Agenda, Horario, Tiempo, Comunidad, Finanzas y Notas) y bloque «PANTALLA: Resumen». Qué hace cada diseño en Resumen:
- **Plano:** sin cajas, línea fina entre secciones, cuadrito de color antes de cada título, filas sin relleno (conservan la franja de color).
- **Gaceta:** cajas sólidas con borde fino, barra de color a la izquierda del título, filas con relleno de papel.
- **Órbita:** toda la pantalla es una hoja redondeada sobre el fondo teñido, títulos grandes con punto de color, filas teñidas en cápsula.
- **Bloques:** bloques de color plano, títulos gruesos con cuadrito, esquinas casi rectas, encabezado con raya gruesa.
- **Video:** fondo liso, separadores finos, filas con relleno suave, títulos livianos.
- **Chat:** limpio y amplio, títulos medianos, filas redondeadas con relleno suave.
- **Tarjetas:** igual que siempre (solo coherencia de esquinas y contraste).
**Decisiones.**
- En diseños sin caja visible (Plano, Órbita, Video, Chat) las filas valen como caja de primer nivel (`--eg-rb`): el contenedor reinicia `--_rin: initial`. Cada pantalla que aplane sus tarjetas debe repetir esa línea.
- Las etiquetas conservan su color de significado; en Plano/Gaceta son contorno, en los demás relleno teñido. Hoy solo dentro de `#seccion-resumen`; la Fase 2 amplía el selector a Agenda.
- **Contraste (cambia también Tarjetas):** `.muted` ahora mezcla `--text-muted` con `--text-secondary` (25 % oscuro / 15 % claro) en TODA la app; las etiquetas de tipo y las cifras de conteo mezclan su color con el texto del tema. Para eso dos enganches de JS de una línea (`--badge-color` en `agenda.js`, `--tipo-color` en `resumen.js`), sin cambio de comportamiento.
- Los estilos en línea de `resumen.js` (relleno de «Estudio de hoy», barras) se vencen con `!important` solo en esos puntos.
**Cambios visibles en Tarjetas (Fase 1).** Texto atenuado (`.muted`) un poco más claro/legible; texto de las etiquetas de tipo (Examen, Tarea…) más claro; cifras de conteo con mejor contraste en modo claro. Medición en Resumen: ≈ 5.000 píxeles distintos de ~1,3 millones (esquinas de la Fase 0 + estos textos); alturas y espacios idénticos en «Normal».
**Verificado.** Radios Resumen y las 9 pantallas: 0 desviaciones (7 diseños × 3–4 esquinas). Contraste Resumen: 0 hallazgos (3 modos × 13 paletas × 7 diseños). Desbordes y cortes: 0 con 8 tipografías + letra «enorme» (390 y 1440 px), y con 5 densidades × 4 esquinas × 390/768/1920 px. Sin errores de JS. Pruebas `tests/`: 23 de 24 (igual que antes).
**No verificado.** Los mismos de la Fase 0, más: el encabezado en las pantallas que aún no se rediseñan se miró en Comunidad; las demás se verán en su fase. La tarjeta «Resumen» con datos reales (muchas materias/eventos) y la barra superior móvil (en celular el encabezado de la semana se oculta y lo reemplaza la barra superior de cada diseño, que viene de Configuración).

---
## Fase 2 — Agenda (v3.30.32)
**Qué hay.** `disenos-secciones.css` bloque «PANTALLA: Agenda»; `disenos-base.css` sección 5 «COMPONENTES COMUNES» (todos los diseños menos Tarjetas; Configuración no cambia porque sus reglas por ID son más específicas): segmentado `.pill-group`, botones `.btn-primary/-secondary/-discreto`, campos `.form-input/.form-select/.form-textarea` (foco con anillo), etiquetas `.badge` (variables `--_b-fill/--_b-line/--_b-bw` por diseño) y ventana `.modal-card` (fondo opaco, scrim por diseño). **Estas piezas ya se ven por diseño en TODAS las pantallas**; en las fases siguientes solo falta aplanar/vestir las tarjetas y listas propias de cada una.
**Decisiones.**
- **Celdas de rejilla** (calendario) usan el radio interior `--eg-ri` en todos los diseños (baldosas). La Fase 0 las había vuelto cápsulas en Tarjetas por error (eran 8 px): corregido. **Revisar lo mismo en las vistas ocultas de cada pantalla** (Horario, Plan, Tiempo…) con `radiff.py`-style antes/después.
- Las tarjetas de semana del cronograma son `section.glass-panel` (no `.glass-card`); la superficie de Agenda cubre ambas.
- Barra inferior de vistas en celular (`body.agenda-angosta`): navegación con iconos de color, se deja como estaba; solo se anula el relleno del segmentado común y se oscurecen sus 3 colores en modo claro.
- Ventanas: las columnas de una fila con campos (`flex:1`) llevan `min-width:0` (fecha y hora se salían con letra «enorme» en 390 px).
- Contraste (también en Tarjetas): `.form-label` igual que `.muted`; chips de filtro, botón «Estado», `.btn-discreto`, pestañas de tipo de la ventana y opciones inactivas del segmentado mezclan su color con el texto del tema.
- `.btn` tiene `min-height: var(--eg-touch)`: solo agranda los botones que quedaban bajo 30/34 px.
- Patrón para aplanar una pantalla (Plano, Órbita, Video, Chat): superficie transparente, `padding-inline:0`, y `> * { --_rin: initial }` para que las filas tomen el radio de caja.
**Cambios visibles en Tarjetas (Fase 2).** Celdas del calendario 8 → 14 px; etiqueta con el nombre del evento en la celda: 4 px → cápsula; campos de la ventana en cápsula y área de notas 14 px; rótulos de formulario, chips de filtro, «Estado», «II Ciclo…» y pestaña activa de tipo un poco más claros; botones chicos (p. ej. «Adjuntar») 25 → 30 px de alto. Medición a 1440 px: lista ≈ 5.200 px distintos, calendario ≈ 1.700–1.900, ventana ≈ 14.800 (de 1,3 millones).
**Verificado.** Esquinas: 0 desviaciones en 7 diseños × 3–4 esquinas para Lista, Mensual, Semanal, Cronograma y ventana. Desbordes/cortes: 0 con 4 anchos (390–1920), 3 densidades, 4 esquinas; con 8 tipografías + letra «enorme» en lista, mensual y ventana (390 y 1440). Contraste: 0 hallazgos en la lista con 3 modos × 13 paletas × 7 diseños; mensual, semanal, cronograma y ventana en oscuro/claro a 390 y 1440; barra inferior en celular con 9 paletas × 3 modos × 4 diseños. Táctil: 0 elementos bajo 30/34 px. Pruebas `tests/`: 23 de 24 (igual que antes). Configuración (`battery.py`): 0.
**No verificado.** Datos reales con muchas materias/eventos; el menú rápido y la selección múltiple de eventos; el modo semanal con eventos largos que se solapan; el cronograma de materias con adjuntos reales; fuentes de Google. El contraste del cronograma y del semanal se midió solo en 7 diseños × 2 modos × 2 anchos (no en las 13 paletas).

---
## Fase 3 — Horario (v3.30.33)
**Qué hay.** Bloque «PANTALLA: Horario» en `disenos-secciones.css`: superficie del panel por diseño (sin caja en Plano/Órbita/Video/Chat), franjas fijas (días y barra de expandir) del mismo fondo que el panel (`--dp-hdr-bg`), tipografía del diseño en rótulos y nombres, sombra y borde de los bloques por diseño (`--dp-blk-sh`, `--dp-blk-bd`; el relleno es el color de la materia y no se toca), botón destacado y atajos del panel de Amigos como botón principal/secundario, hoja de Órbita. Las ventanas (información, agregar, Amigos) salen del componente común «ventana».
**Decisiones.**
- **Contraste de los bloques (cambia también Tarjetas):** el texto era siempre blanco (2,1–4,5:1 según el color). `coloresBloque()` en `horario.js` y en la vista pública usa texto casi negro con los colores claros (ámbar, celeste, turquesa, rosa) y, si ninguno llega a 4,5:1 (índigo, violeta), oscurece el fondo un 7–14 %. Es el único cambio de JS (solo estilo).
- Los bloques son caja de primer nivel cuando el panel no se ve (Plano, Órbita, Video, Chat): `> * { --_rin: initial }` en el panel.
- Interruptor de Amigos (42×24): zona táctil con `::before` (su `::after` es la pieza deslizante).
- La sonda de contraste de `barrido.py` fallaba si algún ancestro tenía degradado (no veía los bloques): ahora para en el primer fondo opaco y omite emojis. Con la sonda corregida se repitió Resumen y Agenda: siguen en 0.
**Cambios visibles en Tarjetas (Fase 3).** Bloques: esquina 8 → 14 px; texto oscuro sobre turquesa, ámbar, celeste y rosa; índigo/violeta un poco más oscuros; panel 16 → 22 px; «Entrar a clase» sigue el color del texto. Medición a 1440 px: cuadrícula ≈ 15.000 px distintos, información ≈ 1.750, Amigos ≈ 900 (de 1,3 millones).
**Verificado.** Esquinas: 0 desviaciones (7 diseños × 3–4 esquinas) en cuadrícula, panel de Amigos e información; a 390 px también. Táctil 0. Contraste: 0 hallazgos en cuadrícula con 3 modos × 13 paletas × 7 diseños; Amigos/información/agregar en 3 modos (o claro/oscuro) a 390 y 1440 px. Desbordes y cortes: 0 con 8 tipografías + letra «enorme» (390 y 1440), 2 densidades extremas × 3 esquinas × 390/768/1920 px, y con Minecraft/Marcador/Comic + «enorme» en las tres ventanas. `tests/` 23 de 24 (igual).
**No verificado.** Modo pantalla completa (⛶), exportar/descargar el horario como imagen, la vista pública de amigos (`amigos.html`) con sesión cerrada, el cambio rápido de bloque flotante, las fuentes de Google y datos reales (bloques solapados, muchas materias). El contraste de las ventanas se midió en claro/oscuro, no en las 13 paletas.

---
## Fase 4 — Notas rápidas (v3.30.34)
**Qué hay.** Bloque «PANTALLA: Notas rápidas» en `disenos-secciones.css`. Los estilos base de Notas se inyectan desde `js/notas/notas-estilos.js` (llegan después del CSS): por eso se usa el prefijo `html #seccion-notas` o `!important` donde hace falta.
- **Texto de la nota:** los párrafos y vínculos heredan el color calculado para el papel (los `<p>` tomaban el gris del tema y medían 1,6:1: era el pendiente de gravedad alta).
- **Orden y vista (`.nt-seg`, `.nt-vista`):** en los diseños que no son Tarjetas la opción activa toma el estado activo del segmentado (`--dp-tb-*`); Tarjetas conserva el degradado morado de Notas.
- **Notas (papel de color):** sombra y borde por diseño (`--dp-blk-sh`, `--dp-blk-bd`); etiquetas dentro de una nota toman el color del texto del papel.
- **Editor:** ventana opaca con el estilo del diseño (en modo claro era 75 % transparente y las fechas medían 2,5:1); la hoja de escritura (`.notas-cuerpo`) es caja interior; botones de fecha y vencimiento al tamaño táctil.
- Hoja de Órbita también en Notas.
- **Notas de aprobación** no es una pantalla aparte: es una sección dentro de Configuración (`#seccion-notas-aprobacion`); se comprobó (esquinas y contraste, 7 diseños) y su vestido por diseño llega con los componentes comunes; el resto de Configuración es la Fase 12.
**Decisiones.** El color del papel es dato de la nota y no se toca. Los textos atenuados del editor (`.nt-tiempos`, `.nt-vencimiento-area`, `.nt-fecha-etq`) usan la misma mezcla que `.muted`.
**Cambios visibles en Tarjetas (Fase 4).** Texto del cuerpo de las notas oscuro y legible; vínculos subrayados con el color del texto; etiqueta «1/2» legible sobre el papel; editor en modo claro opaco; botones de fecha/vencimiento 24–27 → 30 px de alto. Medición a 1440 px: cuadrícula ≈ 7.200 px distintos, editor ≈ 3.400 (de 1,3 millones).
**Verificado.** Esquinas 0 desviaciones (7 diseños × 3 esquinas) en lista, cuadrícula, editor, vista de lista y notas de aprobación; a 390 px también. Contraste: 0 hallazgos en la lista con 3 modos × 13 paletas × 7 diseños; editor, vista de lista y notas de aprobación en claro/oscuro/true-dark a 390 y 1440 px. Desbordes y cortes: 0 con 8 tipografías + letra «enorme» (390 y 1440), 2 densidades extremas × 3 esquinas × 390/768/1920 px, y editor con Minecraft/Marcador/Comic/Times + «enorme». `tests/` 23 de 24 (igual).
**No verificado.** Dibujo a mano alzada (tinta), pegar imágenes/stickers, compartir nota, papelera y menú de la nota abiertos, nota flotante (PiP), notas con vencimiento y recordatorios, editor con muchos adjuntos, fuentes de Google, datos reales. El contraste del editor no se midió en las 13 paletas.
