/* =========================================================================
   RESUMEN
   Primera sección de la app — vista de SOLO LECTURA que agrega información
   que ya existe en Agenda/Horario/Semestres: semana actual del semestre,
   clases de hoy, tareas de hoy, próximas tareas, exámenes próximos y el
   próximo evento. No tiene modelo de datos propio, ni entidades nuevas, ni
   toca storage-sync — es puramente de presentación, reutilizando funciones
   ya existentes de esos 3 módulos:
     - obtenerSemestresSeleccionadosAgenda / obtenerSemestreActivoAgenda
       (agenda-utils.js) — mismo criterio de "semestre(s) actual(es)" que ya
       usa el header de Agenda, para que Resumen nunca muestre algo distinto
       de lo que la persona ya tiene seleccionado ahí.
     - calcularNumeroSemanaSemestre (core/schema.js) — mismo cálculo de
       número de semana que usan Horario y Agenda.
     - construirSeccionMateriasDia (agenda-clases.js) — el mismo bloque
       "Materias" que arma Agenda para un día puntual, reutilizado tal cual.
     - construirItemEvento (agenda.js) — el mismo item de lista de Agenda
       (con su checkbox de completar y su click-to-tarjeta-de-info ya
       cableados), reutilizado para tareas/exámenes/eventos.
   Tocar cualquier ítem abre la misma tarjeta de solo-info que ya existe en
   Agenda/Horario para ese tipo — no hay edición posible desde acá.

   Fechas (2026-09-21): TODO ítem con fecha en Resumen lleva, justo antes de
   su tarjeta, una fila con la fecha real anclada a la izquierda y, a la
   derecha el texto relativo de
   formatearFechaRelativa (agenda-utils.js — única fuente de esa escala).
   Va POR ÍTEM: nunca como encabezado de grupo que reemplace la fecha real.
   ========================================================================= */

import { calcularNumeroSemanaSemestre, obtenerEstadoEfectivoSemestre } from "../core/schema.js";
import { estado } from "../core/storage/storage.js";
import { obtenerIdiomaActual, obtenerLocaleInterfaz, traducirTextoInterfaz } from "../core/i18n.js";
import { construirItemEvento } from "../agenda/agenda.js";
import { construirSeccionMateriasDia } from "../agenda/agenda-clases.js";
import {
  esTareaVencida,
  formatearFechaISO,
  formatearFechaRelativa,
  esEventoHuerfanoAgenda,
  obtenerCodigoDiaSemana,
  obtenerIdEtiquetaEventoAgenda,
  obtenerTiposEtiquetaAgenda,
  obtenerSemestreActivoAgenda,
  obtenerSemestresSeleccionadosAgenda,
  tareaVenceHoy,
} from "../agenda/agenda-utils.js";
import { fechaLocalDesdeISO } from "../horario/horario.js";
import { obtenerEstudioParaHoy, formatearHorasMin, formatearEstudioDeMeta } from "../tiempo-estudio/tiempo-estudio.js";

// Ventanas de tiempo de cada sección (ver prompt de diseño): exámenes hasta
// 2 semanas adelante, próximo evento hasta 7 días adelante.
const DIAS_EXAMENES_PROXIMOS = 14;
const DIAS_EVENTO_PROXIMO = 7;
// Cantidad de tareas futuras a mostrar en "Próximas tareas".
const CANTIDAD_PROXIMAS_TAREAS = 3;

/** "YYYY-MM-DD" de `fecha` + `dias` días, usando el mismo formateo local
 *  que el resto de Agenda (formatearFechaISO) para no reintroducir el bug
 *  de desfase de timezone que ya se resolvió ahí con toISOString(). */
function fechaISOMasDias(fecha, dias) {
  const d = new Date(fecha);
  d.setDate(d.getDate() + dias);
  return formatearFechaISO(d);
}

/** Arma un bloque de sección con título + contenido, mismo patrón visual
 *  (glass-card + texto-encabezado-seccion) que el resto de la app. */
function construirBloqueSeccion(titulo, contenidoEl) {
  const seccion = document.createElement("section");
  seccion.className = "glass-card stack resumen-bloque";
  const encabezado = document.createElement("h2");
  encabezado.className = "texto-encabezado-seccion";
  encabezado.textContent = traducirTextoInterfaz(titulo);
  seccion.appendChild(encabezado);
  seccion.appendChild(contenidoEl);
  return seccion;
}

const DIAS_SEMANA_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "Lun 15 sep" — fecha real de un ítem, con el año solo si NO es el actual
 *  ("Lun 15 sep 2027"). Armada a mano (no con Intl) para que el formato sea
 *  idéntico en cualquier navegador/idioma. Usa fechaLocalDesdeISO
 *  (horario.js), mismo criterio que el resto de la app, sin desfase de
 *  timezone. */
function formatearFechaRealItem(fechaISO) {
  const f = fechaLocalDesdeISO(fechaISO);
  if (Number.isNaN(f.getTime())) return String(fechaISO || "");
  if (obtenerIdiomaActual() !== "es") {
    return f.toLocaleDateString(obtenerLocaleInterfaz(), {
      weekday: "short", day: "numeric", month: "short",
      ...(f.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }),
    });
  }
  const base = `${DIAS_SEMANA_CORTOS[f.getDay()]} ${f.getDate()} ${MESES_CORTOS[f.getMonth()]}`;
  return f.getFullYear() === new Date().getFullYear() ? base : `${base} ${f.getFullYear()}`;
}

/** Fila que va ANTES de la tarjeta de cada ítem: fecha real a la izquierda
 *  (siempre visible, sin importar qué tan relativa sea) y a la derecha el
 *  texto relativo ("Hoy", "Mañana", "En 5 días", "Ayer", "Hace 3 días"…),
 *  sin etiqueta (se quitó "Faltante" por innecesaria). */
function construirFilaFechaItem(fechaISO) {
  const fila = document.createElement("div");
  fila.className = "resumen-fecha-item";
  fila.style.cssText = "display:flex; justify-content:space-between; align-items:baseline; gap:12px; padding:0 4px;";

  const real = document.createElement("span");
  real.className = "resumen-fecha-real";
  real.style.cssText = "font-size:0.85rem; font-weight:600;";
  real.textContent = formatearFechaRealItem(fechaISO);

  const relativo = document.createElement("span");
  relativo.className = "muted resumen-fecha-relativo";
  relativo.style.cssText = "font-size:0.82rem; white-space:nowrap; text-align:right;";
  relativo.textContent = formatearFechaRelativa(fechaISO);

  fila.appendChild(real);
  fila.appendChild(relativo);
  return fila;
}

/** Lista vertical de eventos ya renderizados con construirItemEvento
 *  (agenda.js) — mismo look, mismo checkbox funcional, mismo click-to-info —
 *  cada uno precedido de su propia fila de fecha (construirFilaFechaItem).
 *  Es la ÚNICA lista de ítems de Resumen: Exámenes próximos, Tareas de hoy,
 *  Tareas vencidas, Próximas tareas y Próximo evento pasan todas por acá,
 *  así ningún bloque puede quedar sin fecha relativa. */
function construirListaEventos(eventos) {
  const lista = document.createElement("div");
  lista.className = "stack";
  lista.style.gap = "14px";
  eventos.forEach((evento) => {
    const par = document.createElement("div");
    par.className = "stack resumen-item-con-fecha";
    par.style.gap = "4px";
    par.appendChild(construirFilaFechaItem(evento.fecha));
    par.appendChild(construirItemEvento(evento));
    lista.appendChild(par);
  });
  return lista;
}

/** Eventos de agenda que pertenecen a alguno de los semestres dados (o que
 *  no tienen semestre asignado, por compatibilidad con datos viejos) —
 *  mismo criterio de filtrado que ya usa construirBloqueDia en agenda.js. */
function obtenerEventosDeSemestres(semestres) {
  const ids = new Set(semestres.map((s) => s.id));
  return (estado.datos.agenda || []).filter((ev) => !ev.semestre_id || ids.has(ev.semestre_id));
}

function ordenarPorFechaYHora(a, b) {
  if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
  return String(a.hora || "99:99").localeCompare(String(b.hora || "99:99"));
}

function construirEstadoVacio() {
  const p = document.createElement("p");
  p.className = "muted resumen-vacio";
  p.textContent = "Todo tranquilo por hoy — no tenés nada pendiente en los próximos días. 🎉";
  return p;
}

/** Tarjeta "Semana X de Y" — mismo tamaño de título que usan "Clases de
 *  hoy" y "Próximas tareas" (texto-encabezado-seccion), pero acá centrado
 *  en una tarjeta propia con: barra de progreso del semestre a la
 *  izquierda (días transcurridos / días totales, en %) y "Faltan X días"
 *  anclado a la derecha (días hasta que termina el semestre, calculados
 *  desde fecha_inicio + duracion_semanas). Usa fechaLocalDesdeISO
 *  (horario.js) para leer fecha_inicio igual que el resto de la app, sin
 *  reintroducir el desfase de timezone que ya se resolvió en Agenda.
 *  El ancho final de la barra y el eventual acortado del texto central se
 *  resuelven en ajustarTarjetaSemana(), una vez que el elemento ya está
 *  en el DOM y se puede medir el ancho real de "Faltan X días". */
function construirTarjetaSemana(semestreActivo, numeroSemana, hoy) {
  const fechaInicio = fechaLocalDesdeISO(semestreActivo.fecha_inicio);
  const totalDias = semestreActivo.duracion_semanas * 7;
  const diasTranscurridos = Math.floor((hoy - fechaInicio) / 86400000);
  const porcentaje = Math.min(100, Math.max(0, Math.round((diasTranscurridos / totalDias) * 100)));

  const fechaFin = new Date(fechaInicio);
  fechaFin.setDate(fechaFin.getDate() + totalDias);
  const diasRestantes = Math.max(0, Math.ceil((fechaFin - hoy) / 86400000));

  const tarjeta = document.createElement("section");
  // 2026-11-03: referencia del encabezado unificado de la app (`.app-encabezado`, en una sola fila).
  tarjeta.className = "app-encabezado app-encabezado--fila resumen-semana-tarjeta";

  // Izquierda: barra de progreso del semestre. El ancho de partida (99px)
  // es solo un placeholder hasta que ajustarTarjetaSemana() la iguale al
  // ancho real de "Faltan X días".
  const barraCont = document.createElement("div");
  barraCont.className = "resumen-semana-barra";
  barraCont.title = `${porcentaje}% del semestre transcurrido`;
  barraCont.style.cssText =
    "flex:0 0 99px; height:8px; border-radius:999px; background:rgba(255,255,255,0.14); overflow:hidden;";
  const barraFill = document.createElement("div");
  barraFill.className = "resumen-semana-barra-fill";
  barraFill.style.cssText =
    "height:100%; width:" + porcentaje + "%; border-radius:999px; background:var(--color-primario, #7c9eff);";
  barraCont.appendChild(barraFill);

  // Centro: número de semana, mismo tamaño que los otros encabezados de
  // sección. Siempre en una sola línea (nowrap, sin "…") — si no entra,
  // ajustarTarjetaSemana() cambia a la versión corta guardada en dataset.
  const centro = document.createElement("h2");
  centro.className = "texto-encabezado-seccion resumen-semana-numero";
  centro.style.cssText =
    "flex:1; min-width:0; margin:0; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:clip;";
  centro.dataset.textoCompleto = `Semana ${numeroSemana} de ${semestreActivo.duracion_semanas}`;
  centro.dataset.textoCorto = `Semana ${numeroSemana}`;
  centro.textContent = traducirTextoInterfaz(centro.dataset.textoCompleto);

  // Derecha: días restantes, anclado.
  const faltan = document.createElement("span");
  faltan.className = "muted resumen-semana-faltan";
  faltan.style.cssText = "flex:0 0 auto; white-space:nowrap;";
  faltan.textContent = traducirTextoInterfaz(
    diasRestantes === 0 ? "Último día" : `Faltan ${diasRestantes} días`,
    diasRestantes === 0 ? "Last day" : `${diasRestantes} days left`
  );

  tarjeta.appendChild(barraCont);
  tarjeta.appendChild(centro);
  tarjeta.appendChild(faltan);
  // Versión angosta (<900px): estos mismos datos los muestra la barra superior (ver js/ui/topbar-contexto.js),
  // con la barra de progreso en su borde inferior. Candidatos de más largo a más corto: nunca se corta el texto.
  tarjeta._datosTopbar = {
    titulo: [
      traducirTextoInterfaz(centro.dataset.textoCompleto),
      traducirTextoInterfaz(centro.dataset.textoCorto),
    ],
    sub: diasRestantes === 0
      ? [traducirTextoInterfaz("Último día", "Last day")]
      : [
          traducirTextoInterfaz(`Faltan ${diasRestantes} días`, `${diasRestantes} days left`),
          traducirTextoInterfaz(`${diasRestantes} días`, `${diasRestantes} days`),
        ],
    progreso: porcentaje,
  };
  return tarjeta;
}

/** Ajustes que requieren el elemento ya insertado en el DOM (para medir
 *  anchos reales):
 *  1. La barra de progreso se iguala al ancho de "Faltan X días", como se
 *     pidió — ambos elementos miden lo mismo.
 *  2. Si con ese ancho de barra el texto central completo ("Semana X de
 *     Y") no entra en el espacio disponible, se reemplaza ENTERO por
 *     "Semana X" (sin " de Y") — nunca queda cortado a la mitad. Para
 *     evitar el recorte visual que daba overflow:hidden + scrollWidth
 *     (que a veces mostraba "Semana 5 de 1…" en vez de saltar limpio),
 *     acá se mide el ancho real del texto con un canvas usando la
 *     tipografía real del elemento, y se decide ANTES de pintar el texto
 *     final — así el usuario nunca ve una versión a medio cortar. */
function ajustarTarjetaSemana(tarjeta) {
  const barraCont = tarjeta.querySelector(".resumen-semana-barra");
  const centro = tarjeta.querySelector(".resumen-semana-numero");
  const faltan = tarjeta.querySelector(".resumen-semana-faltan");
  if (!barraCont || !centro || !faltan) return;

  // Idempotente: parte siempre del diseño en una sola fila.
  tarjeta.style.flexWrap = "nowrap";
  centro.style.order = "";
  centro.style.flex = "1";
  centro.style.minWidth = "0";

  const anchoFaltan = faltan.getBoundingClientRect().width;
  if (anchoFaltan > 0) barraCont.style.flex = `0 0 ${anchoFaltan}px`;

  const entra = (texto) => medirAnchoTexto(texto, centro) <= centro.getBoundingClientRect().width;
  if (entra(centro.dataset.textoCompleto)) {
    centro.textContent = traducirTextoInterfaz(centro.dataset.textoCompleto);
    return;
  }
  if (entra(centro.dataset.textoCorto)) {
    centro.textContent = traducirTextoInterfaz(centro.dataset.textoCorto);
    return;
  }

  // Ni "Semana X" cabe completa en la fila: la barra y "Faltan X días" se
  // quedan arriba (la barra ocupa el espacio libre) y "Semana" baja abajo.
  tarjeta.style.flexWrap = "wrap";
  barraCont.style.flex = "1 1 0";
  barraCont.style.minWidth = "40px";
  centro.style.order = "3";
  centro.style.flex = "1 0 100%";
  centro.textContent = traducirTextoInterfaz(
    entra(centro.dataset.textoCompleto) ? centro.dataset.textoCompleto : centro.dataset.textoCorto
  );
}

// Reajusta la tarjeta al cambiar el ancho de la ventana (una sola vez).
let escuchaRedimensionSemana = false;
function escucharRedimensionSemana() {
  if (escuchaRedimensionSemana) return;
  escuchaRedimensionSemana = true;
  let espera = null;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const t = document.querySelector(".resumen-semana-tarjeta");
      if (t && t.offsetParent) ajustarTarjetaSemana(t);
    }, 120);
  });
}

/** Ancho en píxeles que ocuparía `texto` si se pintara con la misma
 *  tipografía computada de `elementoReferencia` (font-weight/size/family).
 *  Usa un <canvas> descartable en vez de insertar/medir un nodo real, así
 *  no genera reflow extra ni parpadeo. */
function medirAnchoTexto(texto, elementoReferencia) {
  const canvas = medirAnchoTexto._canvas || (medirAnchoTexto._canvas = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  const estilo = getComputedStyle(elementoReferencia);
  ctx.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  return ctx.measureText(texto).width;
}

/** Cuadrícula de conteos (2026-10-05), reemplaza a la tarjeta única de
 *  "Tareas perdidas". Una tarjetita por cada filtro de Agenda que SÍ tenga
 *  elementos vinculados en los semestres seleccionados: Completado,
 *  Perdida, Pendiente (estados de tareas), cada etiqueta con eventos (en el
 *  orden de Agenda) y "Otros" si hay huérfanos. Nunca se muestra un 0 ni un
 *  filtro sin elementos. "Clase" no entra: no es un evento vinculado.
 *  Tres por fila; la última fila queda centrada (3-3-2). */
function construirCuadriculaConteos(eventos) {
  const colores = estado.datos?.configuracion?.agenda_colores_estado || {};
  const tareas = eventos.filter((ev) => ev.tipo === "tarea");
  const items = [
    { etiqueta: "Completado", color: colores.completado || "#3b82f6", cantidad: tareas.filter((t) => t.completada && !t.perdida).length },
    { etiqueta: "Perdida", color: colores.perdida || "#6b7280", cantidad: tareas.filter((t) => t.perdida).length },
    { etiqueta: "Pendiente", color: colores.pendiente || "#f59e0b", cantidad: tareas.filter((t) => !t.completada && !t.perdida).length },
  ];
  obtenerTiposEtiquetaAgenda().filter((t) => !t.eliminado).forEach((t) => {
    const cantidad = eventos.filter((ev) => !esEventoHuerfanoAgenda(ev) && obtenerIdEtiquetaEventoAgenda(ev) === t.id).length;
    items.push({ etiqueta: t.nombre, color: t.color || "#8b5cf6", cantidad });
  });
  items.push({ etiqueta: "Otros", color: "#94a3b8", cantidad: eventos.filter(esEventoHuerfanoAgenda).length });

  const visibles = items.filter((it) => it.cantidad > 0);
  if (visibles.length === 0) return null;

  const grilla = document.createElement("section");
  grilla.className = "resumen-conteos-grilla";
  grilla.style.cssText = "display:flex; flex-wrap:wrap; justify-content:center; gap:10px;";
  visibles.forEach(({ etiqueta, color, cantidad }) => {
    const tarjeta = document.createElement("div");
    tarjeta.className = "glass-card resumen-conteo-tarjeta";
    tarjeta.style.cssText = `flex:1 1 calc(33.333% - 10px); max-width:calc(33.333% - 7px); min-width:92px; box-sizing:border-box; padding:12px 8px; display:flex; flex-direction:column; align-items:center; gap:4px; text-align:center; border-top:3px solid ${color};`;
    const numero = document.createElement("span");
    numero.style.cssText = `font-size:1.5rem; font-weight:700; line-height:1.1; color:${color};`;
    numero.style.setProperty("--tipo-color", color); // enganche para css/disenos-base.css (cifra con contraste suficiente en modo claro)
    numero.textContent = String(cantidad);
    const nombre = document.createElement("span");
    nombre.className = "muted";
    nombre.style.cssText = "font-size:0.78rem; overflow-wrap:anywhere;";
    nombre.textContent = traducirTextoInterfaz(etiqueta);
    tarjeta.append(numero, nombre);
    grilla.appendChild(tarjeta);
  });
  return grilla;
}

/** Tarjeta compacta "Estudio de hoy" — total ya estudiado hoy vs. meta de
 *  hoy, sumando TODAS las materias que corresponde estudiar hoy (mismo
 *  criterio y misma fuente que la sección homónima de Agenda Lista,
 *  `obtenerEstudioParaHoy()` de tiempo-estudio.js — ya filtra por
 *  `dias_estudio` y ya reparte la meta real del día, no un `/7` parejo).
 *  Acá se agrega en un solo total en vez de una fila por materia (Resumen
 *  es de un vistazo, no el lugar para desglosar por materia — para eso
 *  está la propia sección de Tiempo de Estudio / Agenda). Misma paleta de
 *  color que ya usa `construirTarjetaSemana` en este archivo
 *  (`var(--color-primario, #7c9eff)`, fondo `rgba(255,255,255,0.14)`),
 *  para no mezclar 2 lenguajes visuales de barra de progreso en el mismo
 *  módulo. Si la meta de hoy ya está en 0 (se cumplió con lo estudiado en
 *  días anteriores de la semana), se muestra la barra llena y "Meta
 *  cumplida ✅" en vez de una cifra "x de 0". */
function construirTarjetaEstudioHoy(totalHechoMin, totalMetaMin, materias = []) {
  const cumplida = totalMetaMin <= 0;
  const porcentaje = cumplida
    ? 100
    : Math.max(0, Math.min(100, Math.round((totalHechoMin / totalMetaMin) * 100)));

  const tarjeta = document.createElement("section");
  tarjeta.className = "glass-card stack resumen-estudio-hoy-tarjeta";
  tarjeta.style.cssText = "gap:8px; padding:14px 18px;";

  const fila = document.createElement("div");
  fila.style.cssText = "display:flex; align-items:baseline; justify-content:space-between; gap:12px;";
  const titulo = document.createElement("h2");
  titulo.className = "texto-encabezado-seccion";
  titulo.style.margin = "0";
  titulo.textContent = "Estudio de hoy";
  const cifra = document.createElement("span");
  cifra.className = "muted";
  cifra.style.cssText = "font-size:0.85rem; white-space:nowrap;";
  cifra.textContent = cumplida
    ? `${formatearHorasMin(totalHechoMin)} · Meta cumplida ✅`
    : formatearEstudioDeMeta(totalHechoMin, totalMetaMin);
  fila.appendChild(titulo);
  fila.appendChild(cifra);

  const barraCont = document.createElement("div");
  barraCont.title = `${porcentaje}% de la meta de hoy`;
  barraCont.style.cssText = "height:8px; border-radius:999px; background:color-mix(in srgb, var(--accent-1) 18%, var(--bg-panel)); overflow:hidden;";
  const barraFill = document.createElement("div");
  barraFill.style.cssText =
    "height:100%; width:" + porcentaje + "%; border-radius:999px; background:var(--color-primario, #7c9eff); transition:width 0.25s ease;";
  barraCont.appendChild(barraFill);

  tarjeta.appendChild(fila);
  tarjeta.appendChild(barraCont);
  if (materias.length) {
    const detalle = document.createElement("div");
    detalle.className = "stack resumen-estudio-hoy-detalle";
    detalle.style.cssText = "gap:5px;margin-top:3px;";
    materias.slice(0, 3).forEach((item) => {
      const filaMateria = document.createElement("div");
      filaMateria.className = "resumen-estudio-materia";
      // Color propio de la materia (mismo criterio que Agenda: item.color).
      const colorMateria = item.color || "var(--accent-1)";
      filaMateria.style.borderLeftColor = colorMateria;
      const nombre = document.createElement("span");
      nombre.className = "resumen-estudio-materia-nombre";
      nombre.textContent = item.nombreMateriaCorto;
      const tiempo = document.createElement("span");
      tiempo.className = "muted";
      tiempo.className = "resumen-estudio-materia-tiempo muted";
      tiempo.textContent = item.metaMinutosHoy > 0
        ? `${formatearHorasMin(item.hechoMinutosHoy)} estudiados · meta ${formatearHorasMin(item.metaMinutosHoy)}`
        : `${formatearHorasMin(item.hechoMinutosHoy)} estudiados`;
      const progreso = document.createElement("div"); progreso.className="resumen-estudio-materia-barra";
      const avance = document.createElement("span"); avance.style.background = colorMateria; progreso.style.background = `color-mix(in srgb, ${colorMateria} 20%, var(--bg-panel))`; avance.style.width=`${item.metaMinutosHoy>0?Math.max(0,Math.min(100,item.hechoMinutosHoy/item.metaMinutosHoy*100)):100}%`; progreso.append(avance);
      filaMateria.append(nombre, tiempo, progreso);
      detalle.appendChild(filaMateria);
    });
    tarjeta.appendChild(detalle);
  }
  return tarjeta;
}

function renderizarResumen() {
  const cont = document.getElementById("seccion-resumen");
  if (!cont || !estado.datos) return;
  cont.innerHTML = "";

  const semestresSeleccionados = obtenerSemestresSeleccionadosAgenda();
  const semestreActivo = obtenerSemestreActivoAgenda();

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const hoyISO = formatearFechaISO(hoy);
  const diaCodigoHoy = obtenerCodigoDiaSemana(hoy);
  const limiteExamenesISO = fechaISOMasDias(hoy, DIAS_EXAMENES_PROXIMOS);
  const limiteEventoISO = fechaISOMasDias(hoy, DIAS_EVENTO_PROXIMO);

  let huboContenido = false;
  let datosTopbar = null; // sin tarjeta de semana → la barra superior conserva el logo

  // 1. Semana actual del semestre — tarjeta arriba de todo, con barra de
  // progreso del semestre y días restantes. Solo se muestra si el semestre
  // de referencia está realmente "actual" HOY (evita un "Semana -2 de 16"
  // o "Semana 40 de 16" si lo que está seleccionado en Agenda es un
  // semestre pasado o futuro).
  if (semestreActivo && obtenerEstadoEfectivoSemestre(semestreActivo) === "actual") {
    const numeroSemana = calcularNumeroSemanaSemestre(semestreActivo);
    if (numeroSemana >= 1 && numeroSemana <= semestreActivo.duracion_semanas) {
      const tarjetaSemana = construirTarjetaSemana(semestreActivo, numeroSemana, hoy);
      cont.appendChild(tarjetaSemana);
      datosTopbar = tarjetaSemana._datosTopbar || null;
      // Recién acá el elemento tiene layout real y se puede medir "Faltan
      // X días" para igualar el ancho de la barra y decidir si el texto
      // central entra completo o hay que acortarlo.
      ajustarTarjetaSemana(tarjetaSemana);
      escucharRedimensionSemana();
    }
  }
  window.actualizarTopbarCtx?.("resumen", datosTopbar);

  // 2. Estudio de hoy — mismo criterio y fuente que la sección homónima
  // de Agenda Lista (dias_estudio + meta diaria real ya resueltos ahí, ver
  // construirTarjetaEstudioHoy más arriba). No cuenta para huboContenido:
  // es un vistazo informativo, no una obligación pendiente — mismo criterio
  // que la tarjeta de Semana más arriba, que tampoco cuenta.
  const estudioHoy = obtenerEstudioParaHoy();
  if (estudioHoy.length > 0) {
    const totalHechoMin = estudioHoy.reduce((acc, item) => acc + item.hechoMinutosHoy, 0);
    const totalMetaMin = estudioHoy.reduce((acc, item) => acc + item.metaMinutosHoy, 0);
    cont.appendChild(construirTarjetaEstudioHoy(totalHechoMin, totalMetaMin, estudioHoy));
  }

  // 3. Clases de hoy — después de Estudio de hoy; se auto-oculta si no hay
  // clases programadas para la fecha actual.
  const seccionMaterias = construirSeccionMateriasDia(semestresSeleccionados, hoy, diaCodigoHoy);
  if (seccionMaterias) {
    cont.appendChild(construirBloqueSeccion("Clases de hoy", seccionMaterias));
    huboContenido = true;
  }

  const eventos = obtenerEventosDeSemestres(semestresSeleccionados);

  // 3. Exámenes próximos — dentro de las próximas 2 semanas desde hoy
  // (incluyendo hoy mismo).
  const examenesProximos = eventos
    .filter((ev) => ev.tipo === "examen" && ev.fecha >= hoyISO && ev.fecha <= limiteExamenesISO)
    .sort(ordenarPorFechaYHora);
  if (examenesProximos.length > 0) {
    cont.appendChild(construirBloqueSeccion("Exámenes próximos", construirListaEventos(examenesProximos)));
    huboContenido = true;
  }

  // 4. Tareas de hoy — sin completar, fecha === hoy Y todavía no vencida
  // (tareaVenceHoy de agenda-utils.js ya excluye las que vencen hoy con
  // hora puntual ya pasada — esas las cubre "Tareas vencidas" más abajo,
  // así no aparecen duplicadas en ambas secciones).
  const tareasHoy = eventos.filter((ev) => tareaVenceHoy(ev)).sort(ordenarPorFechaYHora);
  if (tareasHoy.length > 0) {
    cont.appendChild(construirBloqueSeccion("Tareas de hoy", construirListaEventos(tareasHoy)));
    huboContenido = true;
  }

  // 4.5. Tareas vencidas — reusa esTareaVencida (agenda-utils.js), la
  // misma fuente/lógica que ya usa el modelo de Agenda: fecha < hoy, O
  // fecha === hoy con hora puntual ya pasada. Sin tope de cantidad (a
  // diferencia de "Próximas tareas") porque ocultar vencidas por un límite
  // arbitrario sería contraproducente para el propósito de la sección.
  // Cada ítem lleva su propia fecha real + texto relativo (ya no hay encabezado
  // de grupo por día, que ocultaba la fecha real). Las tareas PERDIDAS no
  // llegan acá: esTareaVencida ya devuelve false para ellas.
  const tareasVencidas = eventos.filter((ev) => esTareaVencida(ev)).sort(ordenarPorFechaYHora);
  if (tareasVencidas.length > 0) {
    cont.appendChild(construirBloqueSeccion("Tareas vencidas", construirListaEventos(tareasVencidas)));
    huboContenido = true;
  }

  // 5. Próximas tareas — las 3 pendientes más próximas cronológicamente,
  // sin importar si vencen pronto o no. Decisión de diseño: se toman solo
  // las estrictamente FUTURAS (fecha > hoy) para no repetir acá los mismos
  // ítems que ya se muestran en "Tareas de hoy" arriba — si preferís que
  // cuenten como una sola bolsa de 3 (pudiendo repetir tareas de hoy acá
  // también), es una condición para sacar.
  const proximasTareas = eventos
    .filter((ev) => ev.tipo === "tarea" && !ev.completada && !ev.perdida && ev.fecha > hoyISO)
    .sort(ordenarPorFechaYHora)
    .slice(0, CANTIDAD_PROXIMAS_TAREAS);
  if (proximasTareas.length > 0) {
    cont.appendChild(construirBloqueSeccion("Próximas tareas", construirListaEventos(proximasTareas)));
    huboContenido = true;
  }

  // 6. Próximo evento (incluye feriados, que son tipo "evento" con
  // esFeriado:true) — el más próximo dentro de los próximos 7 días.
  const proximosEventos = eventos
    .filter((ev) => ev.tipo === "evento" && ev.fecha >= hoyISO && ev.fecha <= limiteEventoISO)
    .sort(ordenarPorFechaYHora)[0];
  if (proximosEventos) {
    const listaEventos = eventos
      .filter((ev) => ev.tipo === "evento" && ev.fecha >= hoyISO && ev.fecha <= limiteEventoISO)
      .sort(ordenarPorFechaYHora)
      .slice(0, 3);
    cont.appendChild(construirBloqueSeccion("Próximos eventos", construirListaEventos(listaEventos)));
    huboContenido = true;
  }

  // Si NINGUNA sección de agenda tuvo contenido (más allá del chip de
  // semana, que no cuenta como "pendiente"), mensaje positivo en vez de
  // dejar la vista en blanco.
  if (!huboContenido) {
    cont.appendChild(construirEstadoVacio());
  }

  // 7. Conteos (antes solo "Tareas perdidas", 2026-09-21) — cómo se "reflejan" en Resumen: la app
  // no tiene ningún porcentaje de cumplimiento, así que solo se muestra el
  // total de tareas que la persona dio por perdidas en los semestres
  // seleccionados. Va DESPUÉS del mensaje de "todo tranquilo" y no cuenta
  // como contenido pendiente (una perdida ya no es una obligación abierta).
  // Solo aparece si hay al menos una.
  const conteos = construirCuadriculaConteos(eventos);
  if (conteos) cont.appendChild(conteos);
}

/** Sin wiring propio — Resumen no tiene controles ni modales, solo se
 *  repinta al entrar a la sección (ver mostrarSeccion en main.js) y cuando
 *  otros módulos llaman a window.renderizarResumen tras guardar algo (ver
 *  window.renderizarResumen más abajo). Se deja la función igual por
 *  consistencia con el patrón inicializarX()/renderizarX() que main.js ya
 *  espera de cada módulo de sección. */
function inicializarResumen() {}

// Mismo patrón que window.renderizarAgenda (agenda.js) y
// window.renderizarHorario (horario.js): se expone en window para que
// agenda-modal.js, horario-modal.js y storage-sync.js (aplicarDatosRemotosFrescos)
// puedan refrescar Resumen tras guardar/recibir datos frescos, sin crear un
// import circular nuevo.
window.renderizarResumen = renderizarResumen;

export { inicializarResumen, renderizarResumen };
