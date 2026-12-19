# Pendientes para el Sprint 3
Formato: pantalla · qué pasa · cómo reproducirlo · gravedad · propuesta. No se arreglan en el Sprint 2 salvo error visual causado por el rediseño.

## Heredados del plan
- **Menú lateral · Órbita y Bloques** · con amarillo, verde y cyan (oscuro) y blanco (claro) el texto activo queda entre 2,9 y 3,7:1 (`final.py` lo confirma) · gravedad media · `--on-accent` fijo por paleta en `design-system.css`: calcular el color del texto según el fondo.
- **Combinaciones guardadas antiguas** no guardan Ancho ni Enlaces rápidos · baja · decidir si se migran.
- **Enlaces rápidos «Barra» en columna angosta** · resuelto en CSS en v3.30.27; verificar con datos reales.
- **Menú · «Asistente0»** · en el demo el nombre sale pegado a un 0 · baja · ¿contador sin estilo?
- **Horario** · nombres largos de materia se parten a mitad de palabra en los bloques («Macroeconomí-a») · media · ancho mínimo o corte con guion (sigue igual tras el rediseño).
- **Partes con esquina 0** (`horario-barra-expandir`, `te-pestanas-finales-materias`, `nota-card-foot`, `materia-cuerpo`, `horario-col-dia`) · confirmado en Fase 0: van pegadas a su caja; queda como regla explícita.
- **Demo** siempre arranca en oscuro (`MODO_DEMO` en `main.js`) · baja · que respete la preferencia.
- **Fuentes de Google** y **datos reales con sesión**: sin verificar en pruebas automáticas.

## Nuevos (Fase 0)
- (Resueltos en la Fase 4: texto y vínculos de la nota sobre el papel, etiqueta `badge-info` dentro de la nota.)
- **Plan · `button.badge`** 3,5:1 · media · subir contraste (colores fijos de `.badge-*`). (Etiqueta de tipo, filtro «Estado» y etiquetas de Agenda ya corregidos en las Fases 1–2.)
- **Configuración / Asistente** · la cabecera de los desplegables (`.ajuste-seccion-cabecera`) mide 24 px de alto (táctil < 30 px) en Tarjetas · media · Fase 12.
- **Asistente (demo)** · el botón del menú abre Configuración · media · confirmar si es por diseño del demo.
- **Plan de Estudios** · con las materias del demo hay ≈1.800 elementos en pantalla · baja (rendimiento) · virtualizar o colapsar el cuerpo no visible.
- **Barra de vistas** (`te-vistas-pista`, en Agenda/Tiempo/Comunidad) queda parcialmente fuera de pantalla a 1440 px en Tarjetas (ya pasaba en v3.30.29) · baja · confirmar que es un carril de desplazamiento.
- **Pruebas** · `tests/finanzas-S3-logica.mjs` falla también en v3.30.29 · baja.
- **Repositorio** · en la raíz hay copias sueltas: `estilo-grafico.js`, `estilos-graficos.css`, `MAPA_CSS.md`, `MAPA_FUNCIONES-ui.md` (la app usa las de `js/ui/`, `css/` y `MAPA/`) · baja · revisar y borrar si sobran.
- **Estilos inyectados por JS** (lista en `REDISENO_PROGRESO.md`) · media · cada fase los trata; a largo plazo moverlos a archivos CSS.
- **Herramienta `final.py`** · la medida «switch-activo» da ≈1,1:1 con y sin los cambios (lee mal la pieza deslizante); no es un defecto de la app · baja.

## Nuevos (Fase 1)
- **Resumen · barra superior móvil** · en celular (< 900 px) la tarjeta de «Semana N de M» se oculta y el dato pasa a la barra superior; confirmar que no se pierde el avance de la semana · baja.
- **Resumen · «Estudio de hoy»** · el relleno y los huecos se fijan con `style` en `resumen.js` (hay que usar `!important` para cambiarlos) · baja · pasar a clases CSS.
- **Contraste general** · `.muted` mezcla ahora con `--text-secondary`; revisar al final del Sprint 2 si conviene redefinir `--text-muted` por paleta (hay 13 definiciones en `design-system.css`) y quitar el parche · baja.

## Nuevos (Fase 2)
- **Agenda · ventana «Agregar»** · en 390 px con letra «enorme» la fecha y la hora se salían de la pantalla (ya pasaba en v3.30.29) · media · corregido por CSS en la Fase 2; queda anotado por si reaparece en otras ventanas con campos en fila.
- **Agenda · colores de etiquetas, chips y pestañas de tipo** van en línea desde JS (`color`, `background`, `border-color`) · baja · pasar a clases CSS con variables para poder temarlos sin `!important`.
- **Agenda · barra inferior en celular** · es navegación propia de la pantalla (iconos de color fijos): no entra en los diseños; evaluar en el Sprint 3 si debe hacerlo · baja.
- **Plan de pruebas** · `contacto.py`/`barrido.py` no recorren vistas ocultas por sí solos: usar `--pre`/`--root` (ver LEEME) para calendario, cronograma y ventanas · baja.

## Nuevos (Fase 3)
- **Horario · colores de los bloques** van en línea desde JS (`background`, `color`, `border`, `box-shadow`); obligan a `!important` para temarlos · baja · pasar a clases CSS con variable `--bloque-color`.
- **Horario · modo pantalla completa, exportar imagen y vista pública `amigos.html`** no se revisaron visualmente en los 7 diseños · media · probar con sesión y datos reales.
- **Horario · panel de Amigos** · el estilo base está inyectado desde `horario-amigos.js` (clases `fm2-*`) y también hay reglas `body.horario-angosto` en `design-system.css`; dos lugares para lo mismo · baja.

## Nuevos (Fase 4)
- **Notas · estilos inyectados** (`notas-estilos.js`, ≈ 400 reglas) llegan tras el CSS: cualquier ajuste de tema necesita prefijo `html #seccion-notas` o `!important` · media · pasarlos a un archivo CSS.
- **Notas · editor** · es una ventana a pantalla completa con su propia barra; solo se vistió el marco, la hoja y las fechas; las barras de herramientas siguen igual en los 7 diseños · baja.
- **Notas de aprobación** vive dentro de Configuración (no es pantalla): decidir en la Fase 12 si recibe un tratamiento propio.
- **Notas · «Fecha/Vencimiento»** mide 24–27 px de alto (táctil); se subió a 30/34 con `min-height` · baja.
