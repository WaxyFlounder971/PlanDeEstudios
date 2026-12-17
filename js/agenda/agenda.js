/* =========================================================================
   AGENDA — Núcleo
   Pills Lista/Calendario arriba de todo, header fijo debajo (nombre del
   semestre mostrado — tocable, abre el selector — + Agregar/Ajustes
   compactos) con un bloque dinámico que cambia según modo/vista (semana
   navegable + rango + Hoy en Semanal; "Ver días anteriores" + Hoy en Todo;
   solo Hoy en Calendario) + despacho entre las dos vistas. Esta vista
   (Lista) es cronológica: los 7 días de la semana mostrada, cada uno con
   sus materias inline y sus eventos/tareas/exámenes agrupados por tipo, con
   los días ya pasados colapsados bajo una flecha. La vista Calendario vive
   en agenda-calendario.js.
   ========================================================================= */

import { obtenerEstadoEfectivoSemestre, sellarTimestamp } from "../core/schema.js";
import { marcarCambioPendiente } from "../core/storage/storage-sync.js";
import { estado } from "../core/storage/storage.js";
import { obtenerLocaleInterfaz, obtenerIdiomaActual, traducirTextoInterfaz } from "../core/i18n.js";
import { aplicarFormatoTexto } from "../core/utils.js";
import { abrirConfirmacion, desplazarYResaltarElemento } from "../ui/componentes.js";
import { obtenerSemestresOrdenCronologico } from "../semestres/semestres.js";
import { renderizarCalendarioAgenda } from "./agenda-calendario.js";
import { inicializarMateriaAgenda, renderizarMateriaAgenda } from "./agenda-materia.js";
import { construirSeccionMateriasDia, calcularNumeroSemanaParaFecha } from "./agenda-clases.js";
import { obtenerEstudioParaHoy, irADetalleMateriaTiempoEstudio, formatearHorasMin, formatearEstudioDeMeta } from "../tiempo-estudio/tiempo-estudio.js";
import {
  abrirModalEventoAgenda,
  abrirTarjetaInfoEventoAgenda,
  confirmarBorrarEventoAgenda,
  inicializarModalAgendaEvento,
  manejarToqueCheckTarea,
  obtenerNombreMateriaEvento,
} from "./agenda-modal.js";
// Sincronización con Google Calendar (2026-08-25, reemplaza Web Push): acá
// solo se usa al BORRAR en lote (modo selección). Completar/perder/restaurar
// una tarea desde el círculo ahora vive entero en agenda-modal.js
// (manejarToqueCheckTarea -> aplicarEstadoTarea), que ya sincroniza el
// espejo según el estado — ver core/notificaciones-calendario.js.
import { eliminarEventoCalendarizado } from "../core/notificaciones-calendario.js";
import {
  COLOR_PERDIDA_RAYA,
  esHoyFecha,
  esTareaVencida,
  formatearFechaISO,
  formatearFechaRelativa,
  formatearHoraAmPm,
  formatearRangoSemanaAgenda,
  formatearTiempoRestanteHoy,
  obtenerDiasSemanaAgenda,
  obtenerEstiloEvento,
  obtenerTiposEtiquetaAgenda,
  obtenerFechaInicioSemanaAgenda,
  agendaVenceHoyMuestraHora,
  agendaVenceHoyMuestraRestante,
  obtenerRangoDiasAgendaTodo,
  obtenerSemestreActivoAgenda,
  obtenerSemestresSeleccionadosAgenda,
  tareaVenceHoy, ID_FILTRO_OTROS, esEventoHuerfanoAgenda, eventoPasaFiltroTiposAgenda } from "./agenda-utils.js";
import { eliminarAdjunto, obtenerAdjuntosActivosDe, obtenerAdjuntosDe } from "../core/storage/storage-adjuntos.js";

const ETIQUETA_TIPO = { evento: "Eventos", tarea: "Tareas", examen: "Exámenes" };
const ORDEN_TIPO = ["examen", "tarea", "evento"];
let idEtiquetaAgendaArrastrada = null;
let controladorPopoverEstadoAgenda = null;
let observadorAnchoFiltroAgenda = null;

/**
 * Feature "filtro por estado" — pedido nuevo: 7 badges (eran 6; se sumó
 * "Perdida" el 2026-09-21) debajo del encabezado de semana (Semanal y
 * Todo), en este orden exacto. "Clase" no
 * es un `tipo` real de EventoAgenda (ver TIPOS_EVENTO_AGENDA en schema.js)
 * — es la sección de materias inline (construirSeccionMateriasDia); se
 * incluye acá igual porque el pedido es "un vistazo de qué se lleva" y las
 * materias son parte de ese vistazo. Los 6 ids son arbitrarios (no vienen
 * del schema) — nacen y viven acá.
 */
const ESTADOS_FILTRO_AGENDA = [
  { id: "clase", etiqueta: "Clase" },
  { id: "completado", etiqueta: "Completado" },
  { id: "perdida", etiqueta: "Perdida" },
  { id: "pendiente", etiqueta: "Pendiente" },
];

function obtenerOpcionesFiltroAgenda() {
  const colores = estado.datos?.configuracion?.agenda_colores_estado || {};
  const estados = ESTADOS_FILTRO_AGENDA.map((e) => ({ ...e, color: colores[e.id] || ({ clase: "#ec4899", completado: "#3b82f6", perdida: "#6b7280", pendiente: "#f59e0b" })[e.id] }));
  const otros = (estado.datos?.agenda || []).some(esEventoHuerfanoAgenda) ? [{ id: ID_FILTRO_OTROS, etiqueta: "Otros", color: "#94a3b8" }] : [];
  return [...estados, ...obtenerTiposEtiquetaAgenda().filter((t) => t.activo !== false && !t.eliminado).map((t) => ({ id: `tag:${t.id}`, etiqueta: t.nombre, color: t.color, tipoId: t.id })), ...otros];
}

/** Set de ids activos ahora mismo — todos si `agendaFiltroEstados` sigue en
 * `null` ("en reposo"), o exactamente el array explícito ya tocado. */
function obtenerEstadosFiltroActivos() {
  if (Array.isArray(estado.agendaFiltroEstados)) return new Set(estado.agendaFiltroEstados);
  const activos = new Set(obtenerOpcionesFiltroAgenda().map((e) => e.id));
  // Los eventos con etiquetas desactivadas o borradas siguen visibles en la
  // lista, agrupados bajo "Otros" (ver esEventoHuerfanoAgenda).
  obtenerTiposEtiquetaAgenda().forEach((t) => activos.add(`tag:${t.id}`));
  activos.add(ID_FILTRO_OTROS);
  return activos;
}

function guardarConfiguracionTiposAgenda() {
  const cfg = estado.datos.configuracion;
  sellarTimestamp(cfg);
  marcarCambioPendiente();
  estado.agendaFiltroEstados = null;
  renderizarAgenda();
  renderizarEditorTiposAgenda();
}

function mostrarDialogoTipoAgenda({ tipo, cantidad, reemplazo, alMover, alConservar, alCancelar }) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.style.zIndex = "100000";
  const caja = document.createElement("div"); caja.className = "glass-card modal-card stack"; caja.style.maxWidth = "460px";
  const titulo = document.createElement("h2"); titulo.textContent = `${tipo.nombre}: ${cantidad} elemento(s) guardado(s)`;
  const mensaje = document.createElement("p"); mensaje.className = "muted";
  mensaje.textContent = `¿Quieres cambiar estas etiquetas a “${reemplazo?.nombre || tipo.base}”? Si las conservas, seguirán visibles en Agenda con su etiqueta, pero ya no tendrán filtro ni aparecerán para nuevas entradas.`;
  const botones = document.createElement("div"); botones.className = "row"; botones.style.cssText = "justify-content:flex-end;flex-wrap:wrap;gap:8px;";
  const crear = (texto, clase, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = `btn ${clase}`; b.textContent = texto; b.addEventListener("click", () => { overlay.remove(); fn(); }); botones.appendChild(b); };
  crear("Cancelar", "btn-secondary", alCancelar);
  crear("Conservar y desactivar", "btn-secondary", alConservar);
  if (reemplazo) crear(`Cambiar a ${reemplazo.nombre}`, "btn-primary", alMover);
  caja.append(titulo, mensaje, botones); overlay.appendChild(caja); document.body.appendChild(overlay);
}

function renderizarEditorTiposAgenda() {
  const cont = document.getElementById("agenda-tipos-config");
  if (!cont) return;
  cont.innerHTML = "";
  // Agenda se inicializa antes de que algunas rutas terminen de hidratar los
  // datos. Ajustes se vuelve a renderizar al abrirse, cuando ya hay estado.
  const cfg = estado.datos?.configuracion;
  if (!cfg) return;
  cfg.agenda_tipos = Array.isArray(cfg.agenda_tipos) ? cfg.agenda_tipos : [];
  cfg.agenda_colores_estado = cfg.agenda_colores_estado || {};
  const estadosDefault = { completado: ["Completado", "#3b82f6"], perdida: ["Perdida", "#6b7280"], pendiente: ["Pendiente", "#f59e0b"] };
  const crearControlColor = (valor, titulo) => {
    const envoltura = document.createElement("label");
    envoltura.className = "agenda-color-picker";
    envoltura.title = titulo;
    envoltura.style.setProperty("--color-selector-agenda", valor);
    const input = document.createElement("input"); input.type = "color"; input.value = valor; input.setAttribute("aria-label", titulo);
    input.addEventListener("input", () => envoltura.style.setProperty("--color-selector-agenda", input.value));
    envoltura.appendChild(input);
    return { envoltura, input };
  };
  Object.entries(estadosDefault).forEach(([id, [etiqueta, hex]]) => {
    const fila = document.createElement("div"); fila.className = "row agenda-estado-config-fila"; fila.style.cssText = "gap:8px;align-items:center;padding:6px 8px;border:1px solid var(--border-glass);border-radius:12px;";
    const texto = document.createElement("span"); texto.textContent = traducirTextoInterfaz(etiqueta); texto.style.flex = "1";
    const color = crearControlColor(cfg.agenda_colores_estado[id] || hex, `Color de ${etiqueta}`);
    color.input.addEventListener("change", () => { cfg.agenda_colores_estado[id] = color.input.value; guardarConfiguracionTiposAgenda(); });
    fila.append(color.envoltura, texto); cont.appendChild(fila);
  });
  cfg.agenda_tipos.filter((t) => !t.eliminado).forEach((tipo) => {
    tipo.ayuda_wapper = String(tipo.ayuda_wapper || "");
    const fila = document.createElement("div"); fila.className = "row agenda-tipo-config-fila"; fila.draggable=true; fila.dataset.tipoId=tipo.id; fila.title="Arrastra para cambiar el orden"; fila.style.cssText = "gap:8px;align-items:center;flex-wrap:wrap;padding:8px;border:1px solid var(--border-glass);border-radius:12px;";
    const nombre = document.createElement("input"); nombre.className = "form-input"; nombre.value = tipo.nombre; nombre.maxLength = 24; nombre.setAttribute("aria-label", `Nombre de ${tipo.nombre}`); nombre.style.cssText = "flex:1;min-width:110px;";
    nombre.addEventListener("change", () => { const v = nombre.value.trim(); if (!v) { nombre.value = tipo.nombre; return; } tipo.nombre = v; guardarConfiguracionTiposAgenda(); });
    const color = crearControlColor(/^#[0-9a-f]{6}$/i.test(tipo.color || "") ? tipo.color : "#8b5cf6", `Color de ${tipo.nombre}`);
    color.input.addEventListener("change", () => { tipo.color = color.input.value; const valor = nombre.value.trim(); if (valor) tipo.nombre = valor; guardarConfiguracionTiposAgenda(); });
    const etiquetaActiva = document.createElement("label"); etiquetaActiva.className = "agenda-toggle-activo";
    const chk = document.createElement("input"); chk.type = "checkbox"; chk.checked = tipo.activo !== false;
    const pistaActivo = document.createElement("span"); pistaActivo.className = "agenda-toggle-activo-pista";
    const textoActivo = document.createElement("span"); textoActivo.className = "agenda-toggle-activo-texto"; textoActivo.textContent = traducirTextoInterfaz("Activo");
    etiquetaActiva.append(chk, pistaActivo, textoActivo);
    chk.addEventListener("change", () => {
      const nuevoEstado = chk.checked;
      if (nuevoEstado) { tipo.activo = true; guardarConfiguracionTiposAgenda(); return; }
      if (!cfg.agenda_tipos.some((t) => t.id !== tipo.id && t.activo !== false && !t.eliminado && t.base === tipo.base)) {
        chk.checked = true;
        mostrarToast(`Agrega otra etiqueta con comportamiento “${tipo.base}” antes de desactivar la última.`);
        return;
      }
      const vinculados = (estado.datos.agenda || []).filter((ev) => (ev.tipo_etiqueta_id || ev.tipo) === tipo.id);
      const reemplazo = cfg.agenda_tipos.find((t) => t.id !== tipo.id && t.activo !== false && !t.eliminado && t.base === tipo.base);
      const conservar = () => { tipo.activo = false; guardarConfiguracionTiposAgenda(); };
      if (vinculados.length && reemplazo) mostrarDialogoTipoAgenda({ tipo, cantidad: vinculados.length, reemplazo,
        alMover: () => { vinculados.forEach((ev) => { ev.tipo_etiqueta_id = reemplazo.id; ev.tipo_etiqueta_nombre = reemplazo.nombre; ev.tipo_etiqueta_color = reemplazo.color; sellarTimestamp(ev); }); conservar(); },
        alConservar: conservar, alCancelar: () => { chk.checked = true; } });
      else conservar();
    });
    const borrar = document.createElement("button"); borrar.type = "button"; borrar.className = "btn btn-secondary agenda-etiqueta-eliminar"; borrar.textContent = "🗑️"; borrar.setAttribute("aria-label",`Eliminar etiqueta ${tipo.nombre}`); borrar.title = "Quitar esta etiqueta de las opciones";
    borrar.addEventListener("click", () => {
      if (!cfg.agenda_tipos.some((t) => t.id !== tipo.id && t.activo !== false && !t.eliminado && t.base === tipo.base)) {
        mostrarToast(`Agrega otra etiqueta con comportamiento “${tipo.base}” antes de eliminar la última.`);
        return;
      }
      const vinculados = (estado.datos.agenda || []).filter((ev) => (ev.tipo_etiqueta_id || ev.tipo) === tipo.id);
      const reemplazo = cfg.agenda_tipos.find((t) => t.id !== tipo.id && t.activo !== false && !t.eliminado && t.base === tipo.base);
      const quitar = () => { vinculados.forEach((ev) => { ev.tipo_etiqueta_nombre = tipo.nombre; ev.tipo_etiqueta_color = tipo.color; }); tipo.activo = false; tipo.eliminado = true; if (tipo.predeterminado) { cfg.agenda_tipos_eliminados = cfg.agenda_tipos_eliminados || []; if (!cfg.agenda_tipos_eliminados.includes(tipo.id)) cfg.agenda_tipos_eliminados.push(tipo.id); } guardarConfiguracionTiposAgenda(); };
      if (vinculados.length) mostrarDialogoTipoAgenda({ tipo, cantidad: vinculados.length, reemplazo,
        alMover: () => { if (reemplazo) vinculados.forEach((ev) => { ev.tipo_etiqueta_id = reemplazo.id; ev.tipo_etiqueta_nombre = reemplazo.nombre; ev.tipo_etiqueta_color = reemplazo.color; sellarTimestamp(ev); }); quitar(); },
        alConservar: quitar, alCancelar: () => {} });
      else quitar();
    });
    const base = document.createElement("span"); base.className = "muted"; base.style.fontSize = ".72rem"; base.textContent = `Como ${tipo.base}`;
    fila.classList.add("agenda-tipo-config-fila");
    fila.append(color.envoltura,nombre,etiquetaActiva,borrar,base); cont.appendChild(fila);
    const ayudaWapper = document.createElement("input");
    ayudaWapper.type = "text";
    ayudaWapper.className = "form-input";
    ayudaWapper.maxLength = 120;
    ayudaWapper.value = tipo.ayuda_wapper;
    ayudaWapper.placeholder = traducirTextoInterfaz("Ayuda para Wapper, opcional");
    ayudaWapper.setAttribute("aria-label", traducirTextoInterfaz("Ayuda para Wapper, opcional"));
    ayudaWapper.addEventListener("change", () => { tipo.ayuda_wapper = ayudaWapper.value.trim(); guardarConfiguracionTiposAgenda(); });
    cont.appendChild(ayudaWapper);
    fila.addEventListener("dragstart",(ev)=>{idEtiquetaAgendaArrastrada=tipo.id;fila.classList.add("arrastrando");ev.dataTransfer?.setData("text/plain",tipo.id);if(ev.dataTransfer)ev.dataTransfer.effectAllowed="move";});
    fila.addEventListener("dragend",()=>{idEtiquetaAgendaArrastrada=null;fila.classList.remove("arrastrando");cont.querySelectorAll(".agenda-tipo-config-fila").forEach((n)=>n.classList.remove("destino-arrastre"));});
    fila.addEventListener("dragover",(ev)=>{if(!idEtiquetaAgendaArrastrada||idEtiquetaAgendaArrastrada===tipo.id)return;ev.preventDefault();fila.classList.add("destino-arrastre");});
    fila.addEventListener("dragleave",()=>fila.classList.remove("destino-arrastre"));
    fila.addEventListener("drop",(ev)=>{ev.preventDefault();fila.classList.remove("destino-arrastre");const desde=idEtiquetaAgendaArrastrada||ev.dataTransfer?.getData("text/plain");if(!desde||desde===tipo.id)return;const activas=cfg.agenda_tipos.filter((t)=>!t.eliminado);const origen=activas.findIndex((t)=>t.id===desde),destino=activas.findIndex((t)=>t.id===tipo.id);if(origen<0||destino<0)return;const [movida]=activas.splice(origen,1);activas.splice(destino,0,movida);cfg.agenda_tipos=[...activas,...cfg.agenda_tipos.filter((t)=>t.eliminado)];guardarConfiguracionTiposAgenda();});
  });
}

function agregarTipoEtiquetaAgenda() {
  const nombreEl = document.getElementById("agenda-tipo-nuevo-nombre");
  const nombre = nombreEl?.value.trim();
  if (!nombre) return;
  const tipo = { id: `custom_${crypto.randomUUID()}`, nombre, base: document.getElementById("agenda-tipo-nuevo-base")?.value || "tarea", color: document.getElementById("agenda-tipo-nuevo-color")?.value || "#8b5cf6", activo: true, predeterminado: false };
  estado.datos.configuracion.agenda_tipos = [...obtenerTiposEtiquetaAgenda(), tipo];
  if (nombreEl) nombreEl.value = "";
  guardarConfiguracionTiposAgenda();
  document.getElementById("agenda-tipo-nuevo-form")?.classList.add("oculto");
}

function inicializarEditorTiposAgenda() {
  renderizarEditorTiposAgenda();
  document.getElementById("agenda-tipo-nuevo-abrir")?.addEventListener("click",()=>{
    const form=document.getElementById("agenda-tipo-nuevo-form");
    form?.classList.toggle("oculto");
    if(!form?.classList.contains("oculto"))document.getElementById("agenda-tipo-nuevo-nombre")?.focus();
  });
  document.getElementById("agenda-tipo-nuevo-agregar")?.addEventListener("click", agregarTipoEtiquetaAgenda);
  document.getElementById("agenda-tipo-nuevo-nombre")?.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") { ev.preventDefault(); agregarTipoEtiquetaAgenda(); }
  });
}

/**
 * `evento.completada`/`evento.perdida` solo existen en `tarea` (ver
 * comentario de los campos en schema.js) — Examen/Evento/Feriado no tienen
 * estado de completado, así que Completado/Perdida/Pendiente no les aplica:
 * se filtran únicamente por su propio badge (Examen/Evento/Feriado), sin
 * importar esos otros 3.
 */
function eventoPasaFiltroEstados(evento, activos) {
  return eventoPasaFiltroTiposAgenda(evento, activos);
}

/**
 * Primer toque mientras está "en reposo" (todos activos, nadie tocó nada
 * todavía) AÍSLA — deja solo ese badge activo. Cualquier toque posterior
 * (ya con un array explícito, así termine con los 6 marcados de nuevo a
 * mano) es un toggle independiente de siempre: no vuelve a aislar. Mismo
 * comportamiento pedido explícitamente para que "marcar todos y sacar uno"
 * no tire abajo al resto.
 */
function alternarFiltroEstadoAgenda(id) {
  if (!Array.isArray(estado.agendaFiltroEstados)) {
    estado.agendaFiltroEstados = [id];
  } else {
    const idx = estado.agendaFiltroEstados.indexOf(id);
    if (idx >= 0) estado.agendaFiltroEstados.splice(idx, 1);
    else estado.agendaFiltroEstados.push(id);
    // Pedido: "si desactivo todas, automáticamente se reinicia, se prenden
    // todas en estado inactivo [= reposo], apenas presione una solo va a
    // estar esa presionada". Sin esto, apagar el último badge activo dejaba
    // un array vacío (activos.has(...) siempre false) y ocultaba TODO en vez
    // de volver al estado de reposo.
    if (estado.agendaFiltroEstados.length === 0) estado.agendaFiltroEstados = null;
  }
  renderizarAgendaInterno();
}

/**
 * Los 7 badges, todos con el mismo ancho (el del más largo — "Completado"),
 * centrados. El ancho se ecualiza DESPUÉS de insertarse en el DOM (ver
 * llamador) porque necesita el ancho real ya renderizado de cada uno.
 * "Clase" lleva su propia clase (rosa, ver estilo inyectado en
 * inicializarAgenda) porque no comparte color con ningún tipo existente.
 */
/**
 * PRUEBA (2026-11-04): "Estado" se extiende a su derecha, en la misma fila, con una animación
 * ligera, y los demás filtros NO se mueven (ni se recentran) salvo que ya no quepa. Para volver al
 * menú desplegable de antes basta poner esta constante en `false`.
 */
const FILTRO_ESTADO_EXTENDIDO = true;
let filtroEstadoExtendidoAbierto = false;

function construirBarraFiltroEstadosAgenda() {
  controladorPopoverEstadoAgenda?.abort();
  observadorAnchoFiltroAgenda?.disconnect();
  controladorPopoverEstadoAgenda = new AbortController();
  const activos = obtenerEstadosFiltroActivos();
  const barra = document.createElement("div");
  barra.className = "agenda-filtro-estados" + (FILTRO_ESTADO_EXTENDIDO ? " agenda-filtro-estados--ext" : "");
  const opciones = obtenerOpcionesFiltroAgenda();
  const opcionesClase = opciones.filter((o) => o.id === "clase");
  const opcionesEstado = opciones.filter((o) => ["completado", "perdida", "pendiente"].includes(o.id));
  const ordenPreferidoCategorias = ["tag:tarea", "tag:examen", "tag:evento", "tag:feriado", "tag:proyecto", "tag:quiz"];
  const opcionesCategoria = opciones
    .filter((o) => o.id.startsWith("tag:") || o.id === ID_FILTRO_OTROS)
    .sort((a, b) => {
      const ia = ordenPreferidoCategorias.indexOf(a.id), ib = ordenPreferidoCategorias.indexOf(b.id);
      if (ia < 0 && ib < 0) return 0; // Las etiquetas personalizadas mantienen el orden que eligió el usuario.
      if (ia < 0) return 1;
      if (ib < 0) return -1;
      return ia - ib;
    });
  const agregarSeparador = (clase) => {
    const separador = document.createElement("span");
    separador.className = `agenda-filtro-separador ${clase}`;
    separador.setAttribute("aria-hidden", "true");
    barra.appendChild(separador);
  };
  const grupoClase = document.createElement("div"); grupoClase.className = "agenda-filtro-grupo agenda-filtro-clase";
  const grupoCategorias = document.createElement("div"); grupoCategorias.className = "agenda-filtro-grupo agenda-filtro-categorias";
  const crearChip = ({ id, etiqueta, color }, contenedor) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `agenda-filtro-estado-btn agenda-filtro-estado-${id}` + (activos.has(id) ? " active" : "");
    const texto = document.createElement("span");
    texto.textContent = traducirTextoInterfaz(etiqueta);
    btn.append(texto);
    if (color) {
      btn.style.setProperty("--tipo-agenda-color", color);
      btn.style.borderColor = activos.has(id) ? color : "";
      btn.style.color = activos.has(id) ? color : "";
      btn.style.background = activos.has(id) ? `color-mix(in srgb, ${color} 16%, transparent)` : "";
    }
    btn.addEventListener("click", () => alternarFiltroEstadoAgenda(id));
    btn.addEventListener("contextmenu",(ev)=>{
      ev.preventDefault();
      const todos=obtenerOpcionesFiltroAgenda().map((o)=>o.id);
      const seleccion=new Set(estado.agendaFiltroEstados===null?todos:estado.agendaFiltroEstados);
      seleccion.delete(id);estado.agendaFiltroEstados=[...seleccion];renderizarAgendaInterno();
    });
    contenedor.appendChild(btn);
    return btn;
  };
  opcionesClase.forEach((op) => crearChip(op, grupoClase));
  opcionesCategoria.forEach((op) => crearChip(op, grupoCategorias));
  barra.append(grupoClase);
  agregarSeparador("agenda-filtro-separador-principal");
  barra.append(grupoCategorias);
  agregarSeparador("agenda-filtro-separador-secundario");

  const grupoEstado = document.createElement("div");
  grupoEstado.className = "agenda-filtro-grupo agenda-filtro-estado-menu agenda-filtro-estado";
  const botonEstado = document.createElement("button");
  botonEstado.type = "button";
  botonEstado.className = "agenda-filtro-estado-btn agenda-filtro-estado-trigger" + (opcionesEstado.some((o) => activos.has(o.id)) ? " active" : "");
  botonEstado.textContent = traducirTextoInterfaz("Estado");
  botonEstado.setAttribute("aria-haspopup", "true");
  botonEstado.setAttribute("aria-expanded", "false");
  const menuEstado = document.createElement("div");
  menuEstado.className = "agenda-filtro-estado-popover oculto";
  menuEstado.setAttribute("role", "group");
  menuEstado.setAttribute("aria-label", traducirTextoInterfaz("Filtrar por estado"));
  opcionesEstado.forEach((op) => crearChip(op, menuEstado));
  // Modo extendido: el panel nunca usa `oculto`; se abre/cierra con `abierto` (transición CSS).
  // Si a su derecha no hay sitio, pasa a `--en-flujo` y la barra se reacomoda como antes.
  const ajustarEnFlujo = () => {
    menuEstado.classList.remove("agenda-filtro-estado-popover--en-flujo");
    const limite = barra.getBoundingClientRect().right;
    if (menuEstado.getBoundingClientRect().right > limite + 1) menuEstado.classList.add("agenda-filtro-estado-popover--en-flujo");
  };
  // Con los estados individuales a la vista, la palabra «Estado» desaparece y los chips ocupan su lugar (CSS: .estados-visibles).
  // Si con eso la barra queda en 2 líneas, el bloque Clase | Estado puede correrse a la izquierda (solo en ese caso).
  const marcarEstadosVisibles = (abierto) => {
    grupoEstado.classList.toggle("estados-visibles", abierto);
    barra.classList.toggle("agenda-filtro-estados--estados-abiertos", abierto);
    requestAnimationFrame(() => barra.actualizarLayoutMultilinea?.());
  };
  const cerrarMenu = () => {
    if (FILTRO_ESTADO_EXTENDIDO) {
      filtroEstadoExtendidoAbierto = false;
      menuEstado.classList.remove("abierto");
      marcarEstadosVisibles(false);
    } else {
      menuEstado.classList.add("oculto");
    }
    botonEstado.setAttribute("aria-expanded", "false");
  };
  if (FILTRO_ESTADO_EXTENDIDO) {
    menuEstado.classList.remove("oculto");
    if (filtroEstadoExtendidoAbierto) {
      // El filtro vuelve a pintarse tras cada toque: se conserva abierto, sin repetir la animación.
      menuEstado.classList.add("abierto", "agenda-filtro-estado-popover--sin-anim");
      botonEstado.setAttribute("aria-expanded", "true");
      grupoEstado.classList.add("estados-visibles");
      barra.classList.add("agenda-filtro-estados--estados-abiertos");
      requestAnimationFrame(ajustarEnFlujo);
    }
  }
  botonEstado.addEventListener("click", () => {
    if (FILTRO_ESTADO_EXTENDIDO) {
      const abrir = !menuEstado.classList.contains("abierto");
      filtroEstadoExtendidoAbierto = abrir;
      menuEstado.classList.remove("agenda-filtro-estado-popover--sin-anim");
      if (abrir) ajustarEnFlujo();
      menuEstado.classList.toggle("abierto", abrir);
      botonEstado.setAttribute("aria-expanded", String(abrir));
      marcarEstadosVisibles(abrir);
      return;
    }
    const abrir = menuEstado.classList.contains("oculto");
    menuEstado.classList.toggle("oculto", !abrir);
    botonEstado.setAttribute("aria-expanded", String(abrir));
  });
  // En modo extendido los chips de estado no cierran el panel: así se pueden combinar sin reabrirlo.
  if (!FILTRO_ESTADO_EXTENDIDO) menuEstado.querySelectorAll(".agenda-filtro-estado-btn").forEach((btn) => btn.addEventListener("click", cerrarMenu, { once: true }));
  document.addEventListener("pointerdown", (ev) => { if (!grupoEstado.contains(ev.target)) cerrarMenu(); }, { signal: controladorPopoverEstadoAgenda.signal });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") cerrarMenu(); }, { signal: controladorPopoverEstadoAgenda.signal });
  grupoEstado.append(botonEstado, menuEstado);
  barra.appendChild(grupoEstado);
  const medirMultilinea = () => {
    if (!barra.isConnected) return;
    barra.classList.remove("agenda-filtro-estados--multilinea");
    // Comprueba si la fila completa cabe sin permitir que flex envuelva ni
    // comprima las categorías. Así la segunda fila solo aparece cuando hace
    // falta; si cabe, conserva el orden lineal Clase | categorías | Estado.
    barra.classList.add("agenda-filtro-estados--midiendo");
    const seParte = barra.scrollWidth > barra.clientWidth + 1;
    barra.classList.remove("agenda-filtro-estados--midiendo");
    barra.classList.toggle("agenda-filtro-estados--multilinea", seParte);
    // 2026-11-04 (parche 6): con el panel de Estado abierto, también se reevalúa si cabe a la derecha.
    if (FILTRO_ESTADO_EXTENDIDO && menuEstado.classList.contains("abierto")) requestAnimationFrame(ajustarEnFlujo);
  };
  observadorAnchoFiltroAgenda = new ResizeObserver(medirMultilinea);
  observadorAnchoFiltroAgenda.observe(barra);
  barra.actualizarLayoutMultilinea = medirMultilinea;
  requestAnimationFrame(medirMultilinea);
  return barra;
}

/**
 * FIX (mismo bug de arranque "Cannot access 'estado' before initialization"
 * visto en el resto de la app — hermano del bug ya documentado arriba en
 * asegurarFiltroMostrarMateriasInicializado, pero ahí el problema era leer
 * `estado.datos` en null; acá es directamente `estado` en su zona muerta
 * temporal): estas 5 líneas estaban a nivel de módulo. Se mueven a una
 * función lazy más, con el mismo patrón — llamada desde renderizarAgenda.
 */
function asegurarEstadoAgendaBaseInicializado() {
  // "lista" | "calendario" — cuál de las 2 vistas está activa ahora mismo
  // (ver pills #pills-agenda-vista).
  if (typeof estado.agendaVistaActiva === "undefined") estado.agendaVistaActiva = "lista";
  // Semanas de offset respecto a la semana de hoy que Lista (y el submodo
  // "Semanal" del Calendario, que la comparte a propósito) está mostrando.
  if (typeof estado.agendaOffsetSemana === "undefined") estado.agendaOffsetSemana = 0;
  // Ronda de ajustes visuales — punto 2: estado de sesión de
  // expandido/colapsado del bloque "‹ N días anteriores" (punto 8).
  if (typeof estado.agendaDiasPasadosExpandido === "undefined") estado.agendaDiasPasadosExpandido = false;
  // Punto 4: días adicionales hacia atrás que el control "Ver días
  // anteriores" del subheader de modo Todo va sumando al rango.
  if (typeof estado.agendaTodoDiasAtras === "undefined") estado.agendaTodoDiasAtras = 0;
  // Idea "varios semestres a la vez": qué semestres está mostrando Agenda.
  // `null`/`undefined` = "automático". Un array (incluso vacío) es una
  // selección EXPLÍCITA.
  if (typeof estado.agendaSemestresSeleccionados === "undefined") estado.agendaSemestresSeleccionados = null;
  // Feature "filtro por estado" (Clase/Completado/Perdida/Pendiente/Examen/
  // Evento/Feriado, ver ESTADOS_FILTRO_AGENDA): `null` = "en reposo", todos
  // están activos y el PRÓXIMO toque sobre cualquier badge aísla ese uno solo
  // (ver alternarFiltroEstadoAgenda). Un array (incluso con todos los ids
  // adentro) es una selección explícita — a partir de ahí cada toque es un
  // toggle normal, independiente del resto (pedido: "si pongo todos
  // marcados y quito uno no deben quitarse los demás"). Mismo patrón de
  // sesión (no persistente) que el resto de estado.agenda* de este bloque.
  if (typeof estado.agendaFiltroEstados === "undefined") estado.agendaFiltroEstados = null;
  if (typeof estado.agendaBusquedaConsulta === "undefined") estado.agendaBusquedaConsulta = "";
  // Feature "modo selección" (mantener presionado para borrar varias):
  // `agendaModoSeleccion` es el interruptor general, `agendaSeleccionIds`
  // los ids de EventoAgenda marcados mientras dura. Viven en `estado` (no
  // en una variable de módulo) por consistencia con el resto del archivo,
  // aunque en la práctica solo los toca agenda.js.
  if (typeof estado.agendaModoSeleccion === "undefined") estado.agendaModoSeleccion = false;
  if (typeof estado.agendaSeleccionIds === "undefined") estado.agendaSeleccionIds = [];
}
// Punto 10 + 12: arranca en el valor PERSISTENTE de Ajustes → Agenda
// (`agenda_mostrar_clases`, punto 12) pero solo para esta sesión: togglear
// acá (ventana de Filtros) nunca reescribe ese ajuste permanente.
//
// FIX URGENTE: esto vivía suelto en el top-level del módulo, corriendo
// contra estado.datos.configuracion sin ningún guard. Los imports de ES
// modules se evalúan de forma EAGER — en cuanto main.js hacía `import` de
// este archivo, esta línea corría YA, antes del login, con
// estado.datos === null todavía (recién se llena después de cargar la
// sesión). Eso tiraba un TypeError no capturado durante la evaluación del
// módulo, que cortaba en seco TODO lo que main.js hace después de sus
// imports — incluido el registro del Service Worker — dejando la app sin
// SW en NINGUNA carga y por lo tanto sin poder instalarse en Android
// (bug reportado). Ahora es una función lazy, llamada recién en el primer
// render real de Agenda (ver renderizarAgenda), momento en el que
// estado.datos ya está garantizado no-null.
function asegurarFiltroMostrarMateriasInicializado() {
  if (estado.agendaFiltroMostrarMaterias === undefined) {
    estado.agendaFiltroMostrarMaterias = estado.datos?.configuracion?.agenda_mostrar_clases !== false;
  }
}

// Mismo patrón/motivo que la función de arriba — perezosa a propósito,
// llamada recién en el primer render real (ver renderizarAgenda), nunca en
// el top-level del módulo. Ahora "Semanal"/"Todo" persiste entre cargas
// via `configuracion.agenda_filtro_modo` (ver el pill-group de arriba, que
// ya escribe ahí al tocarlo) — "semanal" si nunca se guardó nada todavía.
function asegurarFiltroModoAgendaInicializado() {
  if (estado.agendaFiltroModo === undefined) {
    estado.agendaFiltroModo = estado.datos?.configuracion?.agenda_filtro_modo || "semanal";
  }
}

/**
 * Rediseño núcleo Agenda — punto 6: intervalos vivos de los timers "vence
 * hoy" actualmente en pantalla. Se limpian al arrancar cada render de Lista
 * (ver renderizarAgendaInterno) para no acumular setInterval huérfanos
 * apuntando a nodos DOM ya descartados cada vez que se navega de semana o
 * se togglea el checkbox de completada.
 */
let intervalosVenceHoy = [];
function limpiarIntervalosVenceHoy() {
  intervalosVenceHoy.forEach((id) => clearInterval(id));
  intervalosVenceHoy = [];
}

function buscarEventoAgendaVivo(id) {
  return (estado.datos.agenda || []).find((ev) => ev.id === id) || null;
}

function construirBadgeMateria(evento) {
  const semestre = (estado.datos.semestres || []).find((s) => s.id === evento.semestre_id);
  const mm = semestre && (semestre.materias_matriculadas || []).find((m) => m.id === evento.materia_matriculada_id);
  if (!mm) return "";
  const plan = (estado.datos.planes_estudio || []).find((p) => p.id === mm.plan_estudio_id);
  const materia = plan && (plan.materias || []).find((m) => m.id === mm.materia_id);
  return materia ? `<span class="muted" style="font-size:0.72rem;">${aplicarFormatoTexto(materia.nombre)}</span>` : "";
}

/**
 * Plan consolidado de Adjuntos — 📎 en la línea 2 de la tarjeta, junto al
 * badge de materia, visible sin tener que abrir el evento. Solo cuenta
 * ACTIVOS (obtenerAdjuntosActivosDe) — uno desactivado no debe generar
 * ruido acá, mismo criterio que ya usa la tarjeta de info del evento
 * (agenda-modal.js) para decidir qué pills mostrar.
 */
function construirBadgeAdjuntos(evento) {
  const cantidad = obtenerAdjuntosActivosDe("evento", evento.id).length;
  if (cantidad === 0) return "";
  return `<span class="muted" style="font-size:0.72rem;">📎 ${cantidad}</span>`;
}

/**
 * Ronda de ajustes visuales — punto 1: layout de tarjeta en 2 columnas
 * explícitas.
 *
 * Ronda de ajustes visuales #5: se saca el `align-items: flex-start` que
 * tenía este item — con la checkbox de "completada" ya centrada
 * verticalmente (align-self:center, ver .agenda-check-completada en
 * design-system.css), dejar el nombre anclado arriba contra una checkbox
 * centrada se notaba desalineado. Ahora usa el `align-items:center` por
 * defecto de `.agenda-item`, así checkbox, nombre y columna derecha quedan
 * todos centrados contra la misma línea media de la tarjeta.
 *
 * FIX bug reportado ("a veces no marca completada"): `item` (la tarjeta
 * entera) ERA un `<button>`, y el círculo de completada (otro `<button>`)
 * vivía anidado ADENTRO de ese botón. `<button>` dentro de `<button>` es
 * contenido inválido en HTML — acá no lo corregía el parser porque el árbol
 * se arma con createElement/appendChild, no parseando markup, así que
 * quedaba de verdad así en el DOM. Con 2 elementos interactivos superpuestos
 * el hit-testing táctil deja de ser confiable en todos los navegadores: en
 * la mayoría de los toques el dedo cae limpio sobre el círculo, pero un
 * toque cerca del borde (el círculo además es chico — de ahí el pedido de
 * agrandar el hitbox) a veces se resuelve contra el `<button>` ANCESTRO
 * (`item`) en vez del hijo (`check`). Ahí `check` nunca recibe el click,
 * nunca corre `manejarToqueCheckTarea`, y en cambio se dispara el click de
 * `item`, que abre la tarjeta de info sin haber completado nada — de ahí que
 * la persona tuviera que entrar al detalle y completarla desde ahí (ese
 * checkbox sí es 100% confiable: es un único botón fijo del modal, no
 * anidado). Encaja con que no sea 100% reproducible (depende del punto
 * exacto del toque y de cómo cada navegador arbitra la superposición).
 * Fix: `item` deja de ser un `<button>` — pasa a un `<div role="button"
 * tabindex="0">` (con su propio keydown Enter/Espacio para no perder
 * accesibilidad de teclado). El círculo sigue siendo un `<button>` real,
 * pero ahora es hijo de un DIV, no de otro botón — deja de haber anidamiento
 * inválido y el navegador ya no tiene que arbitrar nada.
 *
 * Pedido "aumentar el hitbox de la bolita, que se vea igual": el círculo
 * visual no cambia (mismo `.agenda-check-completada` de siempre); el área
 * táctil se agranda con un `::before` invisible más grande que el botón
 * (ver el `<style>` inyectado en inicializarAgenda) — técnica estándar para
 * esto: el pseudo-elemento cuenta como parte del botón a efectos de click,
 * pero no pinta nada, así que visualmente no se nota.
 *
 * Modo selección (mantener presionado): mismo `item`, mismo `check`, ambos
 * revisan `estado.agendaModoSeleccion` al toque — ver
 * registrarPresionLargaSeleccion/alternarSeleccionAgenda más abajo.
 */
/**
 * CSS inline del nombre de un ítem según su estado (2026-09-21):
 *   - completada: tachado normal + texto atenuado (como siempre);
 *   - perdida: tachado con raya roja gruesa y el texto SIN atenuar;
 *   - resto: sin decoración.
 */
function estiloNombreEvento(evento, estilo) {
  if (estilo.esPerdida) {
    return `text-decoration:line-through; text-decoration-color:${COLOR_PERDIDA_RAYA}; text-decoration-thickness:2px;`;
  }
  if (evento.completada) return "text-decoration:line-through; opacity:0.7;";
  return "";
}

function construirItemEvento(evento) {
  // FIX crash "Cannot read properties of undefined (reading 'includes')":
  // esta función se reutiliza desde Resumen (ver comentario más abajo,
  // "construirItemEvento reutilizado"), que puede renderizarse ANTES de que
  // Agenda se haya inicializado alguna vez en la sesión (p.ej. si Resumen es
  // la sección con la que arranca la app). asegurarEstadoAgendaBaseInicializado()
  // hasta ahora solo se llamaba desde renderizarAgenda(), así que
  // estado.agendaSeleccionIds/estado.agendaModoSeleccion podían no existir
  // todavía cuando Resumen construye sus items. Es idempotente (cada línea
  // de adentro ya revisa `typeof ... === "undefined"`), así que llamarla acá
  // también no pisa nada si Agenda ya se inicializó antes.
  asegurarEstadoAgendaBaseInicializado();

  const estilo = obtenerEstiloEvento(evento);

  const item = document.createElement("div");
  item.className = "agenda-item";
  item.setAttribute("role", "button");
  item.tabIndex = 0;
  item.style.borderLeft = `3px solid ${estilo.colorBorde}`;
  item.dataset.eventoId = evento.id;
  if (estado.agendaSeleccionIds.includes(evento.id)) item.classList.add("agenda-item-seleccionado");

  if (evento.tipo === "tarea") {
    const check = document.createElement("button");
    check.type = "button";
    // 3 estados (2026-09-21): pendiente | completada (.marcada, azul) |
    // perdida (.perdida, rojo muy oscuro con ✕ — ver el bloque "Estado
    // Perdido" de design-system.css).
    check.className =
      "agenda-check-completada" + (evento.completada ? " marcada" : "") + (evento.perdida ? " perdida" : "");
    check.title = evento.perdida
      ? "Perdida — tocar para restaurar a pendiente"
      : evento.completada
        ? "Marcar como pendiente"
        : esTareaVencida(evento)
          ? "Marcar como completada o perdida"
          : "Marcar como completada";
    check.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (estado.agendaModoSeleccion) {
        alternarSeleccionAgenda(evento.id);
        return;
      }
      // Punto 5 + "Perdido": el toggle (y la ventanita Completado/Perdido si
      // la tarea está vencida) vive en agenda-modal.js — lo comparte con la
      // tarjeta de info. Ya refresca Agenda, Resumen y el espejo de
      // Calendar; releer la entidad viva por id antes de mutar también se
      // hace allá. Refrescar Resumen ahí es el fix de "el check no responde
      // en Resumen" que antes estaba a mano en este archivo.
      manejarToqueCheckTarea(evento.id);
    });
    item.appendChild(check);
  }

  // Columna izquierda: nombre + materia vinculada (si tiene).
  const izquierda = document.createElement("span");
  izquierda.style.cssText = "flex:1; min-width:0; text-align:left; overflow-wrap:break-word;";
  izquierda.innerHTML = `
    <div style="font-weight:600; ${estiloNombreEvento(evento, estilo)}">${evento.nombre || "(sin nombre)"}</div>
    <div style="display:flex; align-items:center; gap:6px;">${construirBadgeMateria(evento)}${construirBadgeAdjuntos(evento)}</div>
  `;
  item.appendChild(izquierda);

  item.appendChild(construirColumnaDerechaEvento(evento, estilo));
  item.addEventListener("contextmenu",(ev)=>{if(!document.getElementById("seccion-agenda")?.contains(item))return;ev.preventDefault();ev.stopPropagation();mostrarMenuRapidoEvento(evento,ev.clientX,ev.clientY);});

  item.addEventListener("click", () => {
    if (estado.agendaModoSeleccion) {
      alternarSeleccionAgenda(evento.id);
      return;
    }
    abrirTarjetaInfoEventoAgenda(evento.id);
  });
  item.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      item.click();
    }
  });

  registrarPresionLargaSeleccion(item, evento.id);

  return item;
}

function mostrarMenuRapidoEvento(evento,x,y) {
  document.querySelectorAll(".agenda-menu-rapido-evento").forEach((n)=>n.remove());
  const menu=document.createElement("div");menu.className="agenda-menu-rapido-evento glass-panel";menu.setAttribute("role","menu");
  menu.style.left=`${Math.max(8,Math.min(x,innerWidth-158))}px`;menu.style.top=`${Math.max(8,Math.min(y,innerHeight-110))}px`;
  const crear=(texto,accion)=>{const b=document.createElement("button");b.type="button";b.className="btn-discreto";b.textContent=texto;b.setAttribute("role","menuitem");b.addEventListener("click",(ev)=>{ev.stopPropagation();menu.remove();accion();});menu.append(b);};
  crear("Editar",()=>abrirModalEventoAgenda({eventoId:evento.id}));
  crear("Borrar",()=>confirmarBorrarEventoAgenda(evento));document.body.append(menu);
  const tecla=(ev)=>{if(ev.key==="Escape"){menu.remove();limpiar();}};
  const fuera=(ev)=>{if(!menu.contains(ev.target)){menu.remove();limpiar();}};
  function limpiar(){document.removeEventListener("pointerdown",fuera,true);document.removeEventListener("keydown",tecla,true);}
  requestAnimationFrame(()=>{document.addEventListener("pointerdown",fuera,true);document.addEventListener("keydown",tecla,true);});
}

function distanciaEdicionAgenda(a,b) {
  if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;
  let anterior=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const actual=[i];for(let j=1;j<=b.length;j++)actual[j]=Math.min(actual[j-1]+1,anterior[j]+1,anterior[j-1]+(a[i-1]===b[j-1]?0:1));anterior=actual;}
  return anterior[b.length];
}
function normalizarBusquedaAgenda(t) { return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().trim(); }
function puntajeBusquedaAgenda(consulta,cadena) {
  const tokens=normalizarBusquedaAgenda(consulta).split(/\s+/).filter(Boolean), palabras=normalizarBusquedaAgenda(cadena).split(/[^a-z0-9]+/).filter(Boolean);
  if(!tokens.length||!palabras.length)return 0;
  return tokens.reduce((s,t)=>s+Math.max(...palabras.map((p)=>1-distanciaEdicionAgenda(t,p)/Math.max(t.length,p.length,1))),0)/tokens.length;
}
function obtenerTextoIndiceEventoAgenda(ev) {
  const tipo=obtenerTiposEtiquetaAgenda().find((t)=>t.id===(ev.tipo_etiqueta_id||ev.tipo))?.nombre||ev.tipo||"";
  const fecha=ev.fecha?new Date(`${ev.fecha}T12:00:00`).toLocaleDateString(obtenerLocaleInterfaz(),{weekday:"long",day:"numeric",month:"long",year:"numeric"}):"";
  const adjuntos=obtenerAdjuntosActivosDe("evento",ev.id).flatMap((a)=>[a.nombre,a.url,a.enlace,a.descripcion].filter(Boolean));
  return [tipo,ev.nombre,ev.notas,ev.fecha,fecha,ev.hora,obtenerNombreMateriaEvento(ev),...adjuntos].join(" ");
}
let temporizadorBusquedaAgenda = 0;

/**
 * v3.27.4 — Visibilidad de los 3 paneles de Agenda (Lista / Calendario /
 * Cronograma). Con la pista deslizante armada, los paneles NUNCA llevan
 * `.oculto` (display:none): si uno desaparece, la pista (3 columnas de
 * 33.33 %) se reacomoda y el `translate` deja la vista activa fuera de
 * pantalla — por eso Calendario y Cronograma se veían en blanco. Cuál vista
 * se ve lo decide el transform de la pista; al buscar se oculta el viewport
 * completo (la barra de búsqueda y sus resultados viven fuera de él).
 * Antes de que exista la pista (primer render) se conserva el ocultado
 * clásico, que asegurarPistaVistasAgenda limpia al armarla.
 */
function sincronizarVisibilidadPanelesAgenda(vista, buscando) {
  const ids = { lista: "agenda-lista-dias", calendario: "agenda-vista-calendario", materia: "agenda-vista-materia" };
  if (pistaAgenda) {
    Object.values(ids).forEach((id) => document.getElementById(id)?.classList.remove("oculto"));
    pistaAgenda.viewport.classList.toggle("oculto", buscando);
    return;
  }
  Object.entries(ids).forEach(([clave, id]) => document.getElementById(id)?.classList.toggle("oculto", buscando || clave !== vista));
}

function renderizarResultadosBusquedaAgenda() {
  const cont=document.getElementById("agenda-busqueda-resultados"),q=estado.agendaBusquedaConsulta||"";if(!cont)return;
  const buscando=Boolean(q.trim());sincronizarVisibilidadPanelesAgenda(estado.agendaVistaActiva||"lista",buscando);cont.classList.toggle("oculto",!buscando);cont.replaceChildren();if(!buscando)return;
  const lista=(estado.datos.agenda||[]).map((ev)=>({ev,puntaje:puntajeBusquedaAgenda(q,obtenerTextoIndiceEventoAgenda(ev))})).filter((x)=>x.puntaje>=.75).sort((a,b)=>b.puntaje-a.puntaje);
  const exactos=lista.filter((x)=>x.puntaje>=.9),posibles=lista.filter((x)=>x.puntaje<.9);
  const pintar=(titulo,items)=>{if(!items.length)return;const grupo=document.createElement("section");grupo.className="glass-panel stack agenda-busqueda-grupo";const h=document.createElement("h3");h.textContent=titulo;grupo.append(h);items.forEach(({ev})=>{const wrap=document.createElement("div");wrap.className="stack";const filaFecha=document.createElement("div");filaFecha.className="agenda-busqueda-fecha-fila";const fecha=document.createElement("span");fecha.className="muted agenda-busqueda-fecha";const fechaLocal=ev.fecha?new Date(`${ev.fecha}T12:00:00`):null;const textoFecha=fechaLocal&&!Number.isNaN(fechaLocal.getTime())?fechaLocal.toLocaleDateString(obtenerLocaleInterfaz(),{weekday:"long",day:"numeric",month:"short"}).replace(",",""):"";fecha.textContent=textoFecha?textoFecha.charAt(0).toLocaleUpperCase(obtenerLocaleInterfaz())+textoFecha.slice(1):"";const relativa=document.createElement("span");relativa.className="muted agenda-busqueda-fecha-relativa";relativa.textContent=formatearFechaRelativa(ev.fecha);filaFecha.append(fecha,relativa);wrap.append(filaFecha,construirItemEvento(ev));grupo.append(wrap);});cont.append(grupo);};
  pintar("Coincidencias",exactos);pintar("Tal vez buscabas",posibles);
  if(!lista.length){const p=document.createElement("p");p.className="muted";p.textContent="No se encontraron eventos parecidos.";cont.append(p);}
}

function asegurarBarraBusquedaAgenda() {
  let barra=document.getElementById("agenda-busqueda-cont");
  if(!barra){
    barra=document.createElement("div");barra.id="agenda-busqueda-cont";barra.className="agenda-busqueda-cont";
    const input=document.createElement("input");input.type="search";input.id="agenda-busqueda-input";input.className="form-input";input.placeholder="Buscar en toda la Agenda…";input.setAttribute("aria-label","Buscar en toda la Agenda");input.value=estado.agendaBusquedaConsulta||"";
    input.addEventListener("input",()=>{estado.agendaBusquedaConsulta=input.value;window.clearTimeout(temporizadorBusquedaAgenda);temporizadorBusquedaAgenda=window.setTimeout(renderizarResultadosBusquedaAgenda,100);});
    barra.append(input);
    const referencia=document.getElementById("pills-agenda-vista")||document.getElementById("agenda-header");
    referencia?.insertAdjacentElement("afterend",barra);
  }
  let resultados=document.getElementById("agenda-busqueda-resultados");
  if(!resultados){resultados=document.createElement("div");resultados.id="agenda-busqueda-resultados";resultados.className="agenda-busqueda-resultados oculto";barra.insertAdjacentElement("afterend",resultados);}
  return barra;
}

/**
 * Feature "modo selección": mantener presionado ~500ms sobre una tarjeta
 * (cualquier tipo — tarea/examen/evento/feriado) activa el modo y la marca
 * seleccionada; a partir de ahí CUALQUIER toque corto sobre cualquier
 * tarjeta (acá o en el checkbox) suma/saca esa tarjeta de la selección en
 * vez de abrir el detalle o togglear completada (ver los 2 click handlers
 * de construirItemEvento). `pointerdown/up/leave/cancel` en vez de
 * touchstart/mousedown para cubrir mouse y touch con el mismo código.
 *
 * El listener de `click` en fase de CAPTURA (`{capture:true}`) es lo que
 * evita que, justo al activarse la presión larga, el click sintético que el
 * navegador dispara al soltar el dedo termine además abriendo el detalle o
 * alternando la selección una segunda vez — captura siempre corre antes que
 * los listeners en fase de burbuja del mismo elemento (los de arriba en
 * construirItemEvento), así que puede frenarlo con stopImmediatePropagation
 * antes de que lleguen a ejecutarse.
 */
const DURACION_PRESION_LARGA_MS = 500;
function registrarPresionLargaSeleccion(item, eventoId) {
  let temporizador = null;
  let activadaPorEsteToque = false;

  const cancelarTemporizador = () => {
    if (temporizador) clearTimeout(temporizador);
    temporizador = null;
  };

  item.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    activadaPorEsteToque = false;
    cancelarTemporizador();
    temporizador = setTimeout(() => {
      activadaPorEsteToque = true;
      estado.agendaModoSeleccion = true;
      if (!estado.agendaSeleccionIds.includes(eventoId)) estado.agendaSeleccionIds.push(eventoId);
      if (navigator.vibrate) navigator.vibrate(15);
      renderizarAgenda();
    }, DURACION_PRESION_LARGA_MS);
  });
  item.addEventListener("pointerup", cancelarTemporizador);
  item.addEventListener("pointerleave", cancelarTemporizador);
  item.addEventListener("pointercancel", cancelarTemporizador);
  item.addEventListener(
    "click",
    (ev) => {
      if (activadaPorEsteToque) {
        ev.stopImmediatePropagation();
        activadaPorEsteToque = false;
      }
    },
    { capture: true }
  );
}

/** Suma/saca `eventoId` de la selección actual; si queda vacía, sale sola
 * del modo selección (mismo criterio que "Cancelar" en la barra flotante). */
function alternarSeleccionAgenda(eventoId) {
  const idx = estado.agendaSeleccionIds.indexOf(eventoId);
  if (idx >= 0) estado.agendaSeleccionIds.splice(idx, 1);
  else estado.agendaSeleccionIds.push(eventoId);
  if (estado.agendaSeleccionIds.length === 0) estado.agendaModoSeleccion = false;
  renderizarAgenda();
}

function cancelarSeleccionAgenda() {
  estado.agendaModoSeleccion = false;
  estado.agendaSeleccionIds = [];
  renderizarAgenda();
}

/**
 * Borra TODOS los eventos seleccionados — mismo patrón que
 * confirmarBorrarEventoAgenda (agenda-modal.js) para un solo evento: pide
 * confirmación, limpia sus adjuntos, deja el tombstone en
 * `_eliminados_agenda` (lo necesita el sondeo remoto para no revivir el
 * evento si el otro dispositivo todavía no bajó este borrado), saca el
 * espejo de Google Calendar si tenía, y recién ahí lo saca de
 * estado.datos.agenda. Se re-lee cada evento por id vivo antes de tocarlo
 * (mismo criterio de "por si un sondeo remoto reemplazó estado.datos
 * mientras tanto" que usa el resto del proyecto).
 */
function confirmarEliminarSeleccionAgenda() {
  const ids = [...estado.agendaSeleccionIds];
  if (ids.length === 0) return;
  abrirConfirmacion({
    titulo: `¿Borrar ${ids.length} ${ids.length === 1 ? "elemento" : "elementos"}?`,
    mensaje: "Esta acción no se puede deshacer.",
    textoConfirmar: "Borrar",
    onConfirmar: () => {
      ids.forEach((id) => {
        const viva = buscarEventoAgendaVivo(id);
        if (!viva) return;
        obtenerAdjuntosDe("evento", viva.id).forEach((a) => eliminarAdjunto(a.id));
        estado.datos._eliminados_agenda = estado.datos._eliminados_agenda || [];
        estado.datos._eliminados_agenda.push({ id: viva.id, eliminadoEn: Date.now() });
        eliminarEventoCalendarizado(viva);
      });
      estado.datos.agenda = (estado.datos.agenda || []).filter((ev) => !ids.includes(ev.id));
      marcarCambioPendiente();
      estado.agendaModoSeleccion = false;
      estado.agendaSeleccionIds = [];
      renderizarAgenda();
    },
  });
}

/**
 * Barra flotante inferior (contador + Cancelar + Eliminar) — un solo nodo
 * fijo creado una vez (ver inicializarAgenda), no algo que cada render de
 * Lista/Calendario/Materia tenga que reconstruir; renderizarAgenda() la
 * sincroniza al final de CADA render, sea cual sea la vista activa, para
 * que sobreviva a cambiar de vista mientras hay una selección en curso.
 */
function inicializarBarraSeleccionAgenda() {
  if (document.getElementById("agenda-barra-seleccion")) return;
  const barra = document.createElement("div");
  barra.id = "agenda-barra-seleccion";
  barra.className = "agenda-barra-seleccion oculto";
  barra.innerHTML = `
    <span id="agenda-seleccion-contador" class="agenda-seleccion-contador"></span>
    <span style="flex:1;"></span>
    <button type="button" id="agenda-seleccion-cancelar" class="btn-discreto">Cancelar</button>
    <button type="button" id="agenda-seleccion-eliminar" class="agenda-btn-eliminar-seleccion">🗑 Eliminar</button>
  `;
  document.body.appendChild(barra);
  document.getElementById("agenda-seleccion-cancelar").addEventListener("click", cancelarSeleccionAgenda);
  document.getElementById("agenda-seleccion-eliminar").addEventListener("click", confirmarEliminarSeleccionAgenda);
}

function sincronizarBarraSeleccionAgenda() {
  const barra = document.getElementById("agenda-barra-seleccion");
  if (!barra) return;
  const activa = Boolean(estado.agendaModoSeleccion);
  barra.classList.toggle("oculto", !activa);
  if (activa) {
    const n = estado.agendaSeleccionIds.length;
    const contador = document.getElementById("agenda-seleccion-contador");
    const borrar = document.getElementById("agenda-seleccion-eliminar");
    if (contador) contador.textContent = n ? `${n} ${n === 1 ? "seleccionada" : "seleccionadas"}` : "Selecciona elementos";
    if (borrar) borrar.disabled = n === 0;
  }
}

/**
 * Columna derecha de un item (Vencida opcional -> badge de tipo -> hora/
 * tiempo restante). Se saca a su propia función porque el layout ahora
 * tiene 2 formas distintas según si hora Y tiempo restante coexisten (ver
 * más abajo) — separarla de construirItemEvento evita un solo bloque
 * gigante con ifs anidados.
 *
 * Fix del timer: antes formatearTiempoRestanteHoy siempre contaba contra
 * las 23:59:59, ahora se le pasa `evento.hora` para que apunte a la hora
 * puntual del evento cuando tiene una (ver agenda-utils.js).
 *
 * Pedido nuevo: cuando los 2 switches de "vence hoy" (hora + restante,
 * agendaVenceHoyMuestraHora/Restante) están ACTIVOS a la vez, se muestran
 * los DOS — en ese caso puntual el layout cambia a "cuadradito": línea 1 =
 * hora + badge de tipo lado a lado, línea 2 = tiempo restante debajo. En
 * cualquier otro caso (solo hora, solo restante, los 2 apagados, o no vence
 * hoy) se mantiene el layout de siempre: badge de tipo en su propia línea
 * arriba, hora/restante debajo (con los 2 apagados cae al mismo fallback de
 * mostrar la hora que ya se usaba para los días que no vencen hoy).
 */
function construirColumnaDerechaEvento(evento, estilo) {
  const vencida = esTareaVencida(evento);
  const venceHoy = tareaVenceHoy(evento);
  const mostrarHoraCfg = agendaVenceHoyMuestraHora();
  const mostrarRestanteCfg = agendaVenceHoyMuestraRestante();
  const mostrarRestante = venceHoy && mostrarRestanteCfg;
  const mostrarHoraJuntoABadge = venceHoy && mostrarHoraCfg && mostrarRestanteCfg;

  const derecha = document.createElement("span");
  derecha.className = "stack";
  derecha.style.cssText = "align-items:flex-end; gap:4px; flex-shrink:0; text-align:right;";

  if (vencida) {
    const badgeVencida = document.createElement("span");
    badgeVencida.className = "agenda-badge-vencida";
    badgeVencida.textContent = "⚠ Vencida";
    derecha.appendChild(badgeVencida);
  }

  const textoHora = evento.hora ? formatearHoraAmPm(evento.hora) : "Todo el día";

  if (mostrarHoraJuntoABadge) {
    // "Cuadradito": línea 1 hora+badge lado a lado, línea 2 tiempo restante.
    const filaHoraBadge = document.createElement("div");
    filaHoraBadge.className = "row";
    filaHoraBadge.style.cssText = "gap:6px; align-items:center; justify-content:flex-end;";
    filaHoraBadge.innerHTML = `
      <span class="muted" style="font-size:0.78rem; white-space:nowrap;">${textoHora}</span>
      <span class="badge agenda-badge-tipo ${estilo.claseBadge}">${escaparHtmlAgenda(estilo.etiqueta)}</span>
    `;
    aplicarColorEtiquetaBadgeAgenda(filaHoraBadge.querySelector(".agenda-badge-tipo"), estilo.colorEtiqueta);
    derecha.appendChild(filaHoraBadge);

    const restante = document.createElement("span");
    restante.className = "agenda-timer-vence-hoy";
    restante.style.cssText = "font-size:0.78rem; white-space:nowrap;";
    restante.textContent = formatearTiempoRestanteHoy(evento.fecha, evento.hora);
    derecha.appendChild(restante);
    registrarTimerVenceHoy(restante, evento);
  } else {
    // Layout de siempre: badge de tipo arriba, hora O restante debajo.
    const badgeTipo = document.createElement("span");
    badgeTipo.className = `badge agenda-badge-tipo ${estilo.claseBadge}`;
    badgeTipo.textContent = estilo.etiqueta;
    aplicarColorEtiquetaBadgeAgenda(badgeTipo, estilo.colorEtiqueta);
    derecha.appendChild(badgeTipo);

    const linea = document.createElement("span");
    linea.className = "muted";
    linea.style.cssText = "font-size:0.78rem; white-space:nowrap;";
    if (mostrarRestante) {
      const restante = document.createElement("span");
      restante.className = "agenda-timer-vence-hoy";
      restante.textContent = formatearTiempoRestanteHoy(evento.fecha, evento.hora);
      linea.appendChild(restante);
      registrarTimerVenceHoy(restante, evento);
    } else {
      linea.textContent = textoHora;
    }
    derecha.appendChild(linea);
  }

  return derecha;
}

function escaparHtmlAgenda(texto) {
  return String(texto || "").replace(/[&<>"']/g, (caracter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[caracter]);
}

function aplicarColorEtiquetaBadgeAgenda(elemento, color) {
  if (!elemento || !/^#[0-9a-f]{6}$/i.test(color || "")) return;
  elemento.style.borderColor = color;
  elemento.style.color = color;
  elemento.style.setProperty("--badge-color", color); // enganche para css/disenos-base.css (texto con contraste ≥ 4,5:1)
  elemento.style.background = `color-mix(in srgb, ${color} 15%, transparent)`;
}

/**
 * Arranca el intervalo que refresca un span de "tiempo restante" cada
 * minuto, y lo registra en intervalosVenceHoy para que limpiarIntervalosVenceHoy
 * lo pueda apagar en el próximo render completo (mismo mecanismo de
 * siempre, ahora compartido entre las 2 formas de layout de arriba).
 */
function registrarTimerVenceHoy(span, evento) {
  const idIntervalo = setInterval(() => {
    if (!span.isConnected) {
      clearInterval(idIntervalo);
      return;
    }
    span.textContent = formatearTiempoRestanteHoy(evento.fecha, evento.hora);
  }, 60000);
  intervalosVenceHoy.push(idIntervalo);
}

/**
 * "Estudio para hoy" (2026-09-22, tarjeta con barra de progreso): CSS
 * propio, inyectado una sola vez (guard por id), mismo criterio que ya usa
 * el resto del proyecto para piezas autosuficientes que no dependen de
 * agregar bloques a design-system.css. Usa `color-mix()` contra
 * `--bg-panel` con el color de CADA materia (`--eh-color`, seteado inline
 * por tarjeta) - mismo patrón ya validado en `.timer-indicador*` para que
 * funcione en las 13 paletas y en claro/oscuro. `--text-muted` y
 * `--bg-panel` son variables reales del proyecto (ver
 * `construirGraficaLineas`/`.timer-indicador*`), no inventadas.
 */
function asegurarEstilosEstudioHoyAgenda() {
  if (document.getElementById("estilos-agenda-estudio-hoy")) return;
  const style = document.createElement("style");
  style.id = "estilos-agenda-estudio-hoy";
  style.textContent = `
    .agenda-estudio-hoy-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--eh-color) 35%, var(--bg-panel));
      background: color-mix(in srgb, var(--eh-color) 12%, var(--bg-panel));
      cursor: pointer;
      text-align: left;
      font: inherit;
      color: inherit;
      transition: background 0.15s ease;
    }
    .agenda-estudio-hoy-card:hover,
    .agenda-estudio-hoy-card:focus-visible {
      background: color-mix(in srgb, var(--eh-color) 22%, var(--bg-panel));
    }
    .agenda-estudio-hoy-card-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .agenda-estudio-hoy-nombre {
      font-weight: 600;
      font-size: 0.88rem;
    }
    .agenda-estudio-hoy-cifras {
      font-size: 0.76rem;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .agenda-estudio-hoy-card.cumplida .agenda-estudio-hoy-cifras {
      color: var(--eh-color);
      font-weight: 600;
    }
    .agenda-estudio-hoy-barra {
      height: 6px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--eh-color) 18%, var(--bg-panel));
      overflow: hidden;
    }
    .agenda-estudio-hoy-barra-relleno {
      height: 100%;
      border-radius: 999px;
      background: var(--eh-color);
      transition: width 0.25s ease;
    }
    [data-rendimiento="reducido"] .agenda-estudio-hoy-barra-relleno {
      transition: none;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Una materia de "Estudio para hoy": nombre, barra de progreso (hecho vs.
 * meta de hoy, clamp a 100%) en el color propio de la materia, y cifras
 * "20 min de 1 h 30 min" debajo. Si la meta de hoy ya está en 0 (se
 * cumplió con lo estudiado en días anteriores de esta semana — ver
 * `calcularMetaDiariaMateria`), no hay nada que repartir hoy: se muestra
 * la barra llena y "Meta de hoy cumplida ✅" en vez de una cifra "x de 0".
 */
function construirTarjetaEstudioHoy(item) {
  const cumplida = item.metaMinutosHoy <= 0;
  const porcentaje = cumplida
    ? 100
    : Math.max(0, Math.min(100, Math.round((item.hechoMinutosHoy / item.metaMinutosHoy) * 100)));

  const tarjeta = document.createElement("button");
  tarjeta.type = "button";
  tarjeta.className = "agenda-estudio-hoy-card" + (cumplida ? " cumplida" : "");
  tarjeta.style.setProperty("--eh-color", item.color);
  tarjeta.innerHTML = `
    <div class="agenda-estudio-hoy-card-top">
      <span class="agenda-estudio-hoy-nombre">${item.nombreMateriaCorto}</span>
      <span class="agenda-estudio-hoy-cifras">${
        cumplida
          ? `${formatearHorasMin(item.hechoMinutosHoy)} · ${traducirTextoInterfaz("Meta de hoy cumplida")} ✅`
          : formatearEstudioDeMeta(item.hechoMinutosHoy, item.metaMinutosHoy)
      }</span>
    </div>
    <div class="agenda-estudio-hoy-barra">
      <div class="agenda-estudio-hoy-barra-relleno" style="width:${porcentaje}%;"></div>
    </div>
  `;
  tarjeta.addEventListener("click", () => irADetalleMateriaTiempoEstudio(item.materiaMatriculadaId));
  return tarjeta;
}

function construirBloqueDia(diaInfo, semestresSeleccionados, mostrarDiasVacios, activosFiltro) {
  const fechaISO = formatearFechaISO(diaInfo.fecha);
  const eventosDelDia = (estado.datos.agenda || [])
    .filter((ev) => ev.fecha === fechaISO)
    // Varios semestres a la vez: cada semestre tiene su agenda aparte —
    // solo entran acá los eventos sin semestre asignado (datos de antes de
    // este cambio, o eventos creados sin semestre activo) o los que
    // coinciden con ALGUNO de los semestres que se están mostrando ahora
    // mismo (llega acá solo cuando hay al menos 1 seleccionado — ver el
    // guard de "Selecciona al menos un semestre" en renderizarAgendaInterno).
    .filter((ev) => !ev.semestre_id || semestresSeleccionados.some((s) => s.id === ev.semestre_id))
    // Feature "filtro por estado": ver eventoPasaFiltroEstados.
    .filter((ev) => eventoPasaFiltroEstados(ev, activosFiltro))
    .sort((a, b) => String(a.hora || "99:99").localeCompare(String(b.hora || "99:99")));

  // FIX (2026-09-21) "filtrar solo por Clase no muestra nada": la sección de
  // materias se construía DESPUÉS del descarte de días vacíos, y ese descarte
  // solo miraba `eventosDelDia`. Con "Clase" como único filtro activo,
  // eventosDelDia queda siempre vacío (el filtro deja fuera tareas/exámenes/
  // eventos), así que con "Mostrar días sin eventos ni tareas" apagado TODOS
  // los días se descartaban antes de llegar a las clases y aparecía "Nada
  // pendiente en este rango". Combinado con otro badge sí funcionaba porque
  // ese otro filtro dejaba eventos y el día sobrevivía. Ahora las clases se
  // resuelven ANTES y cuentan como contenido: un día solo es "vacío" si no
  // tiene ni eventos ni clases visibles.
  //
  // Se respetan AMBOS controles de clases, igual que antes: el ajuste de
  // "Mostrar materias en la agenda" y el badge "Clase" de esta sesión.
  const seccionMaterias = estado.agendaFiltroMostrarMaterias && activosFiltro.has("clase")
    ? construirSeccionMateriasDia(semestresSeleccionados, diaInfo.fecha, diaInfo.abrevDefault)
    : null;

  if (!mostrarDiasVacios && eventosDelDia.length === 0 && !seccionMaterias) return null;

  const bloque = document.createElement("section");
  // Punto 5 (2026-08-23): antes usaba "glass-panel" (mismo tono reservado
  // para paneles secundarios/anidados, más tenue que una tarjeta normal —
  // ver --bg-panel en tema.js, siempre recede más hacia --bg-canvas que
  // --bg-card). Acá el bloque de cada día es el contenido PRINCIPAL de la
  // vista Lista (mismo rol que una celda de Calendario o una tarjeta de
  // Cronograma, ambas con "glass-card"), no un panel secundario — por eso
  // se veía visiblemente más lavado que el resto de la app. "glass-card"
  // iguala el tono al de las otras 2 vistas de Agenda.
  bloque.className = "glass-card stack";
  bloque.style.padding = "14px";
  // Ancla para el salto "Calendario -> Lista" (ver agenda-calendario.js,
  // saltarADiaEnLista) — así el clic en una celda del grid puede encontrar
  // y resaltar el bloque de ese día exacto con un simple selector.
  bloque.dataset.fecha = fechaISO;

  const hoy = esHoyFecha(diaInfo.fecha);
  const header = document.createElement("div");
  header.className = "row-between";
  header.innerHTML = `
    <div class="row" style="gap:8px;">
      <span style="font-weight:700;">${diaInfo.etiqueta}</span>
      <span class="muted" style="font-size:0.82rem;">${diaInfo.fecha.toLocaleDateString(obtenerLocaleInterfaz(), { day: "numeric", month: "short" })}</span>
    </div>
    ${hoy ? `<span class="badge badge-accent">Hoy</span>` : ""}
  `;
  bloque.appendChild(header);

  // Pedido: "Estudio para hoy" va primero, antes que Materias y el resto —
  // solo en la tarjeta de HOY (no tiene sentido mostrarlo en la de otro
  // día) y solo con el switch de Ajustes → Tiempo de Estudio activado.
  if (hoy && estado.datos.configuracion.mostrar_tiempo_estudio_en_agenda === true) {
    const estudioHoy = obtenerEstudioParaHoy();
    if (estudioHoy.length > 0) {
      asegurarEstilosEstudioHoyAgenda();
      const seccionEstudio = document.createElement("div");
      seccionEstudio.className = "stack";
      seccionEstudio.style.gap = "6px";
      const etiquetaEstudio = document.createElement("span");
      etiquetaEstudio.className = "muted";
      etiquetaEstudio.style.cssText = "font-size:0.7rem; text-transform:uppercase; letter-spacing:0.02em;";
      etiquetaEstudio.textContent = "Estudio para hoy";
      seccionEstudio.appendChild(etiquetaEstudio);
      estudioHoy.forEach((item) => seccionEstudio.appendChild(construirTarjetaEstudioHoy(item)));
      bloque.appendChild(seccionEstudio);
    }
  }

  // Las clases ya se resolvieron arriba (seccionMaterias, ver el FIX de
  // "Clase" solo) — respetan AMBOS controles: el ajuste persistente de
  // Ajustes → Agenda (agendaFiltroMostrarMaterias) Y el badge de la sesión.
  if (seccionMaterias) bloque.appendChild(seccionMaterias);

  // "Sin pendientes." solo tiene sentido si el filtro deja ver algún tipo de
  // evento: con "Clase" como único badge activo (2026-09-21) la persona ocultó
  // tareas/exámenes/eventos a propósito, y decirle "Sin pendientes" bajo sus
  // clases sería engañoso. Con los badges por defecto no cambia nada.
  const filtroDejaVerEventos = obtenerOpcionesFiltroAgenda().some((opcion) => opcion.id !== "clase" && activosFiltro.has(opcion.id));
  if (eventosDelDia.length === 0) {
    if (filtroDejaVerEventos) {
      const vacio = document.createElement("p");
      vacio.className = "muted";
      vacio.style.cssText = "font-size:0.8rem; margin:2px 0 0;";
      vacio.textContent = "Sin pendientes.";
      bloque.appendChild(vacio);
    }
  } else {
    // Copia: .sort() sobre el array de configuración lo reordenaba en el lugar
    // y pisaba el orden que la persona arrastró en Ajustes de Agenda.
    const tiposVisibles = [...obtenerTiposEtiquetaAgenda()];
    const prioridadBase = { examen: 0, tarea: 1, evento: 2 };
    tiposVisibles.sort((a, b) => prioridadBase[a.base] - prioridadBase[b.base]);
    tiposVisibles.forEach((tipoEtiqueta) => {
      const delTipo = eventosDelDia.filter((ev) => !esEventoHuerfanoAgenda(ev)).filter((ev) => (ev.tipo_etiqueta_id || (ev.tipo === "tarea" ? "tarea" : ev.tipo === "examen" ? "examen" : ev.es_feriado ? "feriado" : "evento")) === tipoEtiqueta.id);
      if (delTipo.length === 0) return;
      const grupo = document.createElement("div");
      grupo.className = "stack";
      grupo.style.gap = "6px";
      const etiqueta = document.createElement("span");
      etiqueta.className = "muted";
      etiqueta.style.cssText = "font-size:0.7rem; text-transform:uppercase; letter-spacing:0.02em;";
      etiqueta.textContent = traducirTextoInterfaz(tipoEtiqueta.nombre);
      grupo.appendChild(etiqueta);
      delTipo.forEach((ev) => grupo.appendChild(construirItemEvento(ev)));
      bloque.appendChild(grupo);
    });
    // "Otros": eventos cuya etiqueta fue borrada, no existe o está inactiva.
    const huerfanos = eventosDelDia.filter(esEventoHuerfanoAgenda);
    if (huerfanos.length > 0) {
      const grupoOtros = document.createElement("div");
      grupoOtros.className = "stack";
      grupoOtros.style.gap = "6px";
      const etiquetaOtros = document.createElement("span");
      etiquetaOtros.className = "muted";
      etiquetaOtros.style.cssText = "font-size:0.7rem; text-transform:uppercase; letter-spacing:0.02em;";
      etiquetaOtros.textContent = traducirTextoInterfaz("Otros");
      grupoOtros.appendChild(etiquetaOtros);
      huerfanos.forEach((ev) => grupoOtros.appendChild(construirItemEvento(ev)));
      bloque.appendChild(grupoOtros);
    }
  }

  return bloque;
}

/**
 * Ronda de ajustes visuales #2 — punto C: atajo "Hoy" compartido por los 3
 * modos (Semanal, Todo, Calendario) — antes vivía en un solo lugar fijo del
 * header (#agenda-fecha-hoy) que hacía de "llevame a hoy sea cual sea la
 * vista"; ahora se reconstruye cada vez que se arma #agenda-subheader-
 * dinamico, así que se centraliza acá el mismo comportamiento (incluido el
 * caso "estoy en Todo o en Calendario" → vuelve a Lista/Semanal, que es lo
 * que la persona espera al tocar "Hoy").
 */
function irAHoyAgenda() {
  let necesitaRerender = false;
  if (estado.agendaVistaActiva !== "lista") {
    estado.agendaVistaActiva = "lista";
    necesitaRerender = true;
  }
  if (estado.agendaFiltroModo !== "semanal") {
    estado.agendaFiltroModo = "semanal";
    estado.agendaTodoDiasAtras = 0;
    necesitaRerender = true;
  }
  if (estado.agendaOffsetSemana !== 0) {
    estado.agendaOffsetSemana = 0;
    necesitaRerender = true;
  }
  if (necesitaRerender) renderizarAgenda();
  desplazarYResaltarElemento(`#agenda-lista-dias [data-fecha="${formatearFechaISO(new Date())}"]`);
}

function construirEnlaceHoyAgenda() {
  const hoy = document.createElement("span");
  hoy.className = "muted";
  hoy.style.cssText = "font-size:var(--enc-fs-sub); text-decoration:underline; cursor:pointer;";
  hoy.textContent = "Hoy";
  hoy.addEventListener("click", irAHoyAgenda);
  return hoy;
}

/**
 * Ronda de ajustes visuales #2 — punto C: encabezado unificado del modo
 * Semanal — antes esto eran 2 paneles separados: uno fijo arriba (Semestre
 * / "Semana N" / fecha de hoy, armado por renderizarHeaderAgenda) y otro
 * aparte dentro de la lista con las flechas ‹ › alrededor del RANGO de
 * fechas (construirSubheaderLista). Ahora es un solo bloque, inyectado en
 * #agenda-subheader-dinamico (adentro de #agenda-header): las flechas pasan
 * a rodear "Semana N" (no el rango), el rango de fechas queda como texto
 * informativo debajo, y "Hoy" cierra el bloque — mismo layout que pidió el
 * spec.
 *
 * 2026-09-21: el modo "Todo" reutiliza este mismo encabezado (pedido: que se
 * parezca al de Semanal) con `navegable: false` — muestra la semana ACTUAL
 * ("Semana N" + rango + "Hoy") sin flechas ‹ ›, porque "Todo" es una lista
 * continua, no paginada semana a semana. `offsetSemana` permite fijar cuál
 * semana se rotula (Todo pasa 0); por defecto sigue a la que navega Semanal.
 */
function construirSubheaderSemanal(dias, semestreActivo, { navegable = true, offsetSemana = estado.agendaOffsetSemana } = {}) {
  const frag = document.createDocumentFragment();

  const filaSemana = document.createElement("div");
  filaSemana.className = "row app-encabezado__titulofila";
  filaSemana.style.cssText = "align-items:center; justify-content:center; gap:6px;";

  const numeroSemana = semestreActivo
    ? calcularNumeroSemanaParaFecha(semestreActivo, obtenerFechaInicioSemanaAgenda(offsetSemana))
    : null;
  const etiquetaSemana = document.createElement("span");
  etiquetaSemana.className = "texto-encabezado-seccion";
  etiquetaSemana.textContent = traducirTextoInterfaz(numeroSemana ? `Semana ${numeroSemana}` : "Semana");

  if (navegable) {
    const btnAnterior = document.createElement("button");
    btnAnterior.type = "button";
    btnAnterior.className = "btn-icono-fantasma";
    btnAnterior.style.fontSize = "1.3rem";
    btnAnterior.textContent = "‹";
    btnAnterior.addEventListener("click", () => {
      estado.agendaOffsetSemana -= 1;
      renderizarAgenda();
    });

    const btnSiguiente = document.createElement("button");
    btnSiguiente.type = "button";
    btnSiguiente.className = "btn-icono-fantasma";
    btnSiguiente.style.fontSize = "1.3rem";
    btnSiguiente.textContent = "›";
    btnSiguiente.addEventListener("click", () => {
      estado.agendaOffsetSemana += 1;
      renderizarAgenda();
    });

    filaSemana.appendChild(btnAnterior);
    filaSemana.appendChild(etiquetaSemana);
    filaSemana.appendChild(btnSiguiente);
  } else {
    filaSemana.appendChild(etiquetaSemana);
  }

  // Ronda de ajustes visuales #3: rango de fechas y "Hoy" ahora comparten
  // una sola línea (antes eran 2 líneas sueltas) para que el bloque
  // central completo (esta fila + filaSemana arriba) quepa en las 2 líneas
  // que le corresponden dentro del header de 3 líneas — ver #agenda-header
  // en index.html.
  const filaRango = document.createElement("div");
  filaRango.className = "row app-encabezado__rango";
  filaRango.style.cssText = "align-items:baseline; justify-content:center; gap:8px;";

  const rango = document.createElement("span");
  rango.className = "muted";
  rango.style.fontSize = "var(--enc-fs-sub)";
  rango.textContent = formatearRangoSemanaAgenda(dias);

  filaRango.appendChild(rango);
  filaRango.appendChild(construirEnlaceHoyAgenda());

  frag.appendChild(filaSemana);
  frag.appendChild(filaRango);
  return frag;
}

/**
 * Header fijo: los nombres de los semestres mostrados, tocable (abre el
 * modal del selector — ver inicializarSelectorSemestreAgenda). El resto de
 * lo que antes vivía acá (Semana N, atajo a hoy) se movió al bloque
 * dinámico de abajo (construirSubheaderSemanal/construirEnlaceHoyAgenda),
 * que sí depende de qué modo/vista está activo.
 *
 * Varios semestres a la vez: con más de uno seleccionado se muestran todos
 * unidos con " · " (orden cronológico ascendente — el más antiguo primero,
 * mismo orden que devuelve obtenerSemestresSeleccionadosAgenda), ej.
 * "Semestre 2025-A · Semestre 2025-B". Si hay semestres creados pero
 * ninguno seleccionado (caso límite del array explícito vacío), el botón
 * lo deja claro en vez de mostrar un nombre viejo.
 */
function renderizarHeaderAgenda() {
  const seleccionados = obtenerSemestresSeleccionadosAgenda();
  const nombreEl = document.getElementById("agenda-nombre-semestre");
  if (!nombreEl) return;
  const hayAlgunSemestre = (estado.datos.semestres || []).length > 0;
  if (!hayAlgunSemestre) {
    nombreEl.textContent = "Sin semestres";
  } else if (seleccionados.length === 0) {
    nombreEl.textContent = "Elegir semestre";
  } else {
    nombreEl.textContent = seleccionados.map((s) => s.nombre || "Semestre").join(" · ");
  }
  // Versión angosta (<900px): el nombre vive en la barra superior y debe entrar en UNA línea (js/agenda/agenda-angosta.js).
  window.actualizarTopbarAgenda?.(hayAlgunSemestre && seleccionados.length ? seleccionados.map((s) => s.nombre || "Semestre") : null);
}

/**
 * Idea "varios semestres a la vez": tarjeta seleccionable de un semestre
 * dentro de #modal-agenda-semestres — actúa como botón toggle (no como link
 * de navegación, como era el popover viejo): tocarla suma/quita ese
 * semestre del conjunto que Agenda está mostrando, sin cerrar el modal, así
 * se pueden marcar varias de un tirón. El estado "seleccionada" se resalta
 * visualmente (ver .agenda-semestre-tarjeta.active en design-system.css).
 */
function construirTarjetaSemestreAgenda(semestre, seleccionado) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "agenda-semestre-tarjeta" + (seleccionado ? " active" : "");
  btn.setAttribute("aria-pressed", String(seleccionado));

  const esActual = obtenerEstadoEfectivoSemestre(semestre) === "actual";
  const inicio = new Date(semestre.fecha_inicio);
  const fechaTexto = isNaN(inicio.getTime()) ? "" : inicio.toLocaleDateString(obtenerLocaleInterfaz(), { month: "short", year: "numeric" });
  const subtitulo = [fechaTexto, esActual ? "Actual" : ""].filter(Boolean).join(" · ");

  btn.innerHTML = `
    <span class="agenda-semestre-tarjeta-check">✓</span>
    <span class="stack" style="gap:2px; text-align:left; min-width:0;">
      <span style="font-weight:700; overflow-wrap:break-word;">${semestre.nombre || "Semestre"}</span>
      ${subtitulo ? `<span class="muted" style="font-size:0.72rem;">${subtitulo}</span>` : ""}
    </span>
  `;
  btn.addEventListener("click", () => alternarSeleccionSemestreAgenda(semestre.id));
  return btn;
}

/**
 * Toggle de una tarjeta: resuelve la selección ACTUAL (automática si nunca
 * se tocó, o la explícita ya guardada) para partir de ahí, suma/quita el id
 * tocado, y la deja guardada como array explícito — a partir de acá,
 * aunque quede vacío, ya no vuelve a caer en el default automático esta
 * sesión (decisión confirmada: array vacío = Agenda vacía con mensaje, no
 * un fallback silencioso).
 */
function alternarSeleccionSemestreAgenda(semestreId) {
  const idsActuales = obtenerSemestresSeleccionadosAgenda().map((s) => s.id);
  const idx = idsActuales.indexOf(semestreId);
  if (idx >= 0) idsActuales.splice(idx, 1);
  else idsActuales.push(semestreId);
  estado.agendaSemestresSeleccionados = idsActuales;
  estado.agendaOffsetSemana = 0;
  poblarModalSemestresAgenda();
  renderizarAgenda();
}

/**
 * Puebla #modal-agenda-semestres con una tarjeta por semestre existente
 * (todos, no solo los actuales — el caso de uso explícito es poder marcar
 * un semestre pasado junto con el actual), más reciente primero. Se llama
 * de nuevo tras cada toggle (ver alternarSeleccionSemestreAgenda) para que
 * el resaltado ✓ de las tarjetas quede sincronizado sin tener que cerrar y
 * reabrir el modal.
 */
function poblarModalSemestresAgenda() {
  const cont = document.getElementById("agenda-semestres-tarjetas");
  if (!cont) return;
  cont.innerHTML = "";

  const semestres = obtenerSemestresOrdenCronologico().slice().reverse();
  if (semestres.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "muted";
    vacio.style.cssText = "text-align:center; padding:6px 0;";
    vacio.textContent = "No hay semestres creados todavía.";
    cont.appendChild(vacio);
    return;
  }

  const seleccionadosIds = new Set(obtenerSemestresSeleccionadosAgenda().map((s) => s.id));
  semestres.forEach((s) => cont.appendChild(construirTarjetaSemestreAgenda(s, seleccionadosIds.has(s.id))));
}

function abrirModalSemestresAgenda() {
  poblarModalSemestresAgenda();
  document.getElementById("modal-agenda-semestres")?.classList.remove("oculto");
}

function cerrarModalSemestresAgenda() {
  document.getElementById("modal-agenda-semestres")?.classList.add("oculto");
}

/**
 * Punto 8: los días de la semana visible anteriores a hoy se agrupan bajo
 * un único toggle "‹ N días anteriores" (colapsado por default) en vez de
 * mostrarse cada uno suelto — al presionarlo se expanden todos juntos.
 * Recibe los bloques YA construidos (no fechas) porque el llamador ya tuvo
 * que decidir cuáles cuentan como "pasados" para el resto del layout.
 *
 * 2026-09-21: el modo "Todo" usa también este componente. Ahí la lista de
 * `bloquesPasados` puede traer, además de los bloques de día, los
 * encabezados "Semana N" de las semanas anteriores (por eso `cantidad`
 * aparte: el conteo del texto son solo los DÍAS), y `encabezadoCuerpo` es un
 * nodo opcional que va arriba del cuerpo (el control "Ver una semana más").
 * Con `cantidad` 0 el texto es "Días anteriores" (sin número).
 */
function construirColapsoDiasPasados(bloquesPasados, { cantidad = bloquesPasados.length, encabezadoCuerpo = null } = {}) {
  const cont = document.createElement("div");
  cont.className = "stack";
  cont.style.gap = "10px";

  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "agenda-colapso-pasados";
  const textoBotonEs =
    cantidad === 0 ? "Días anteriores" : `${cantidad} ${cantidad === 1 ? "día anterior" : "días anteriores"}`;
  const textoBoton = traducirTextoInterfaz(
    textoBotonEs,
    cantidad === 0 ? "Previous days" : `Previous ${cantidad} ${cantidad === 1 ? "day" : "days"}`
  );
  boton.innerHTML = `
    <span class="agenda-colapso-pasados-flecha">‹</span>
    <span>${textoBoton}</span>
  `;

  const cuerpo = document.createElement("div");
  cuerpo.className = "stack" + (estado.agendaDiasPasadosExpandido ? "" : " oculto");
  cuerpo.style.gap = "14px";
  if (encabezadoCuerpo) cuerpo.appendChild(encabezadoCuerpo);
  bloquesPasados.forEach((b) => cuerpo.appendChild(b));

  const flecha = boton.querySelector(".agenda-colapso-pasados-flecha");
  flecha.style.transform = estado.agendaDiasPasadosExpandido ? "rotate(180deg)" : "rotate(0deg)";

  boton.addEventListener("click", () => {
    estado.agendaDiasPasadosExpandido = !estado.agendaDiasPasadosExpandido;
    cuerpo.classList.toggle("oculto", !estado.agendaDiasPasadosExpandido);
    flecha.style.transform = estado.agendaDiasPasadosExpandido ? "rotate(180deg)" : "rotate(0deg)";
  });

  cont.appendChild(boton);
  cont.appendChild(cuerpo);
  return cont;
}

/**
 * Punto 10 (modo "Todo"): acá no hay "semana navegada" que retroceder/
 * avanzar, es un scroll libre continuo.
 *
 * 2026-09-21 — rediseño para que se parezca al modo Semanal:
 *   - El encabezado de arriba es el MISMO de Semanal ("Semana N" de la semana
 *     ACTUAL + rango de fechas + "Hoy"), sin flechas (ver
 *     construirSubheaderSemanal, opción `navegable: false`).
 *   - Los días anteriores a hoy ya NO se piden con un enlace suelto "Ver días
 *     anteriores" arriba: van agrupados en la MISMA pestaña colapsable
 *     "N días anteriores" que usa Semanal (construirColapsoDiasPasados), ahora
 *     debajo de los badges del filtro. Adentro están los días de esta semana
 *     anteriores a hoy y, si la persona quiere ir más atrás, el control
 *     "Ver una semana más" (construirControlSemanasAnterioresTodo) suma 7 días
 *     por toque (estado.agendaTodoDiasAtras, consumido por
 *     obtenerRangoDiasAgendaTodo en agenda-utils.js).
 *
 * Como lo que se agrega queda DENTRO de la pestaña (debajo de su botón), ya no
 * hace falta la compensación de scroll que hacía el viejo
 * ajustarDiasAtrasTodo: nada se inserta por encima de lo que la persona está
 * mirando.
 */
function construirControlSemanasAnterioresTodo() {
  const wrap = document.createElement("div");
  wrap.className = "row";
  wrap.style.cssText = "justify-content:center; flex-wrap:wrap; gap:6px 16px;";

  const btnMas = document.createElement("button");
  btnMas.type = "button";
  btnMas.className = "btn-discreto";
  btnMas.style.fontSize = "0.8rem";
  btnMas.textContent = "‹ Ver una semana más";
  btnMas.addEventListener("click", () => {
    estado.agendaTodoDiasAtras += 7;
    // Si la persona pidió más semanas es porque quiere verlas: la pestaña
    // queda abierta tras el re-render.
    estado.agendaDiasPasadosExpandido = true;
    renderizarAgendaInterno();
  });
  wrap.appendChild(btnMas);

  if (estado.agendaTodoDiasAtras > 0) {
    const btnRestablecer = document.createElement("button");
    btnRestablecer.type = "button";
    btnRestablecer.className = "btn-discreto";
    btnRestablecer.style.fontSize = "0.8rem";
    btnRestablecer.textContent = "› Ocultar semanas anteriores";
    btnRestablecer.addEventListener("click", () => {
      estado.agendaTodoDiasAtras = 0;
      renderizarAgendaInterno();
    });
    wrap.appendChild(btnRestablecer);
  }
  return wrap;
}

/**
 * Ronda de ajustes visuales #5 — punto D: mismo cálculo de "milisegundos a
 * días" que usa el resto del proyecto para diffs de fecha, pero
 * normalizando a medianoche local primero — `dia.fecha` e
 * `inicioSemanaHoy` deberían venir ya normalizados, pero un diff en crudo
 * es frágil ante cualquier resto de hora/DST, y esto es barato de
 * garantizar acá.
 */
function calcularOffsetSemana(fecha, inicioSemanaHoy) {
  const medianocheLocal = (f) => new Date(f.getFullYear(), f.getMonth(), f.getDate());
  const diffDias = Math.round((medianocheLocal(fecha) - medianocheLocal(inicioSemanaHoy)) / 86400000);
  return Math.floor(diffDias / 7);
}

/**
 * Ronda de ajustes visuales #5 — punto D: encabezado separador entre
 * semanas dentro del modo "Todo" (lista continua). Reusa
 * obtenerFechaInicioSemanaAgenda + calcularNumeroSemanaParaFecha — el
 * mismo par que arma "Semana N" en construirSubheaderSemanal — así el
 * número de semana coincide sea cual sea el modo desde el que se lo mire.
 */
function construirEncabezadoSemanaTodo(semestreActivo, offsetSemana) {
  const inicioSemana = obtenerFechaInicioSemanaAgenda(offsetSemana);
  const numeroSemana = semestreActivo ? calcularNumeroSemanaParaFecha(semestreActivo, inicioSemana) : null;
  const encabezado = document.createElement("div");
  encabezado.className = "agenda-todo-encabezado-semana";
  encabezado.textContent = traducirTextoInterfaz(numeroSemana ? `Semana ${numeroSemana}` : "Semana");
  return encabezado;
}

function renderizarAgendaInterno() {
  const cont = document.getElementById("agenda-lista-dias");
  const subCont = document.getElementById("agenda-subheader-dinamico");
  if (!cont) return;
  limpiarIntervalosVenceHoy();
  cont.innerHTML = "";
  if (subCont) subCont.innerHTML = "";

  // Decisión confirmada (selector de semestres por tarjetas): si HAY
  // semestres creados pero la persona los deseleccionó todos, la Agenda
  // queda vacía con este mensaje — no cae en silencio a "mostrar todo" ni a
  // otro semestre no elegido. Si directamente no hay NINGÚN semestre creado
  // todavía, se preserva el comportamiento de siempre (días sueltos, sin
  // materias inline, eventos sin semestre_id igual visibles).
  const hayAlgunSemestre = (estado.datos.semestres || []).length > 0;
  const semestresSeleccionados = obtenerSemestresSeleccionadosAgenda();
  if (hayAlgunSemestre && semestresSeleccionados.length === 0) {
    if (subCont) subCont.appendChild(construirEnlaceHoyAgenda());
    document.getElementById("agenda-filtro-estados-cont")?.replaceChildren();
    const vacio = document.createElement("p");
    vacio.className = "muted";
    vacio.style.textAlign = "center";
    vacio.textContent = "Selecciona al menos un semestre para ver tu Agenda.";
    cont.appendChild(vacio);
    return;
  }

  const cfg = estado.datos.configuracion;
  const mostrarDiasVacios = cfg.agenda_mostrar_dias_vacios !== false; // default: sí
  const semestreReferencia = obtenerSemestreActivoAgenda(); // más reciente del conjunto, para "Semana N"
  const modoTodo = estado.agendaFiltroModo === "todo";
  // FIX: esto no se calculaba en ningún lado — construirBloqueDia recibía
  // `activosFiltro` como `undefined` en los 3 call-sites de más abajo, y
  // eventoPasaFiltroEstados hacía `activos.has(...)` sobre `undefined`,
  // tirando un TypeError apenas el día tenía una tarea/examen/evento (o sea,
  // en la práctica siempre) — rompía el render completo de Lista.
  const activosFiltro = obtenerEstadosFiltroActivos();

  // Punto 10 (actualizado 2026-09-21): en modo "Todo" el rango arranca al
  // inicio de la semana ACTUAL (ver obtenerRangoDiasAgendaTodo), así que los
  // días anteriores a hoy también se agrupan en la pestaña "N días
  // anteriores" del punto 8, igual que en Semanal.
  const dias = modoTodo
    ? obtenerRangoDiasAgendaTodo(semestreReferencia, estado.agendaTodoDiasAtras)
    : obtenerDiasSemanaAgenda(estado.agendaOffsetSemana);

  if (subCont) {
    if (modoTodo) {
      // Mismo encabezado que Semanal, fijo en la semana actual y sin flechas.
      subCont.appendChild(
        construirSubheaderSemanal(obtenerDiasSemanaAgenda(0), semestreReferencia, { navegable: false, offsetSemana: 0 })
      );
    } else {
      subCont.appendChild(construirSubheaderSemanal(dias, semestreReferencia));
    }
  }
  const busquedaCont=asegurarBarraBusquedaAgenda();
  // Corrección: "los botones deben ir AFUERA de la tarjeta de arriba, justo
  // debajo de esta" — subCont vive ADENTRO de #agenda-header (la tarjeta con
  // Semana N / fecha / Hoy), así que ya no se cuelga ahí. Se arma su propio
  // contenedor, creado una sola vez e insertado como HERMANO de
  // #agenda-header (afterend) — fuera de la tarjeta, pegado justo debajo.
  let filtroCont = document.getElementById("agenda-filtro-estados-cont");
  if (!filtroCont) {
    filtroCont = document.createElement("div");
    filtroCont.id = "agenda-filtro-estados-cont";
  }
  busquedaCont.insertAdjacentElement("afterend",filtroCont);
  filtroCont.innerHTML = "";
  // Los filtros quedan siempre visibles en la vista principal de Agenda;
  // el editor de tipos sigue contraíble dentro de Ajustes de Agenda.
  const barraFiltro = construirBarraFiltroEstadosAgenda();
  filtroCont.appendChild(barraFiltro);
  requestAnimationFrame(() => barraFiltro.actualizarLayoutMultilinea?.());

  if (modoTodo) {
    // Ronda de ajustes visuales #5 — punto D: el modo "Todo" es una lista
    // continua (no paginada semana a semana como el modo Semanal), y se
    // inserta un encabezado "Semana N" cada vez que el offset de semana
    // (contra HOY, mismo criterio que usa el modo Semanal vía
    // obtenerFechaInicioSemanaAgenda) cambia respecto al día anterior — como
    // `dias` ya viene ordenado cronológicamente, esto agrupa automáticamente.
    //
    // 2026-09-21: `dias` ahora arranca al inicio de la semana actual, y los
    // días anteriores a hoy se apartan en la pestaña colapsable "N días
    // anteriores" (mismo componente que Semanal). La semana ACTUAL no lleva
    // encabezado en la lista (ya está rotulada arriba, en el subheader); las
    // semanas anteriores llevan el suyo DENTRO de la pestaña y las futuras
    // en la lista, como siempre.
    const inicioSemanaHoy = obtenerFechaInicioSemanaAgenda(0);
    const hoyISOTodo = formatearFechaISO(new Date());
    const nodosPasados = [];
    const nodosDesdeHoy = [];
    let cantidadDiasPasados = 0;
    let huboContenidoDesdeHoy = false;
    let offsetSemanaAnterior = null;

    dias.forEach((dia) => {
      const bloque = construirBloqueDia(dia, semestresSeleccionados, mostrarDiasVacios, activosFiltro);
      if (!bloque) return;

      const esPasado = formatearFechaISO(dia.fecha) < hoyISOTodo;
      const destino = esPasado ? nodosPasados : nodosDesdeHoy;
      if (esPasado) cantidadDiasPasados += 1;
      else huboContenidoDesdeHoy = true;

      const offsetSemana = calcularOffsetSemana(dia.fecha, inicioSemanaHoy);
      if (offsetSemana !== offsetSemanaAnterior) {
        if (offsetSemana !== 0) destino.push(construirEncabezadoSemanaTodo(semestreReferencia, offsetSemana));
        offsetSemanaAnterior = offsetSemana;
      }
      destino.push(bloque);
    });

    // La pestaña se muestra SIEMPRE en modo Todo (aunque esta semana no tenga
    // días anteriores con contenido): adentro vive el control para ir más
    // atrás, y sin la pestaña esa opción desaparecería.
    cont.appendChild(
      construirColapsoDiasPasados(nodosPasados, {
        cantidad: cantidadDiasPasados,
        encabezadoCuerpo: construirControlSemanasAnterioresTodo(),
      })
    );

    if (!huboContenidoDesdeHoy) {
      const vacio = document.createElement("p");
      vacio.className = "muted";
      vacio.style.textAlign = "center";
      vacio.textContent = "Nada pendiente en este rango.";
      cont.appendChild(vacio);
    } else {
      nodosDesdeHoy.forEach((n) => cont.appendChild(n));
    }
    return;
  }

  // Punto 8: se separan los días ya pasados (fecha < hoy) del resto ANTES
  // de construir los bloques, para poder envolver solo los pasados en el
  // colapso — hoy y los días futuros siguen sueltos, como siempre.
  const hoyISO = formatearFechaISO(new Date());
  const diasPasados = dias.filter((d) => formatearFechaISO(d.fecha) < hoyISO);
  const diasDesdeHoy = dias.filter((d) => formatearFechaISO(d.fecha) >= hoyISO);

  const bloquesPasados = diasPasados.map((dia) => construirBloqueDia(dia, semestresSeleccionados, mostrarDiasVacios, activosFiltro)).filter(Boolean);
  const bloquesDesdeHoy = diasDesdeHoy.map((dia) => construirBloqueDia(dia, semestresSeleccionados, mostrarDiasVacios, activosFiltro)).filter(Boolean);

  if (bloquesPasados.length === 0 && bloquesDesdeHoy.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "muted";
    vacio.style.textAlign = "center";
    vacio.textContent = "Nada pendiente esta semana.";
    cont.appendChild(vacio);
    return;
  }

  if (bloquesPasados.length > 0) {
    cont.appendChild(construirColapsoDiasPasados(bloquesPasados));
  }
  bloquesDesdeHoy.forEach((b) => cont.appendChild(b));
}

/**
 * Punto "Materia" (3er tab): despacho entre las 3 vistas — "lista" |
 * "calendario" | "materia" (ver #pills-agenda-vista en index.html). Antes
 * era un simple if/else de 2 ramas (esLista); ahora que hay 3 posibles
 * vistas activas se resuelve el contenedor visible con un switch explícito
 * en vez de encadenar más booleanos.
 */
function renderizarAgenda() {
  asegurarEstadoAgendaBaseInicializado();
  asegurarFiltroMostrarMateriasInicializado();
  asegurarFiltroModoAgendaInicializado();
  asegurarBarraBusquedaAgenda();
  renderizarHeaderAgenda();
  const vista = estado.agendaVistaActiva;
  sincronizarVisibilidadPanelesAgenda(vista, Boolean((estado.agendaBusquedaConsulta || "").trim()));
  document.getElementById("agenda-filtro-estados-cont")?.classList.toggle("oculto", vista !== "lista");
  document.querySelectorAll("#pills-agenda-vista .pill-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.vista === vista);
  });
  inicializarGestosVistasAgenda();
  if (vista === "lista") {
    renderizarAgendaInterno();
  } else {
    // Pedido: el encabezado de arriba (Semana N + rango + Hoy) debe verse
    // IGUAL en las 3 pestañas — Calendario y Cronograma (vista "materia")
    // arman su propia navegación adentro de su propio contenedor
    // (agenda-calendario.js / agenda-materia.js), pero el bloque dinámico
    // del header comparte el mismo componente que usa Lista en modo Todo:
    // semana ACTUAL, sin flechas (cada vista navega la suya por su cuenta,
    // más abajo).
    const subCont = document.getElementById("agenda-subheader-dinamico");
    if (subCont) {
      subCont.innerHTML = "";
      const semestreReferencia = obtenerSemestreActivoAgenda();
      subCont.appendChild(
        construirSubheaderSemanal(obtenerDiasSemanaAgenda(0), semestreReferencia, { navegable: false, offsetSemana: 0 })
      );
    }
    if (vista === "calendario") renderizarCalendarioAgenda();
    else renderizarMateriaAgenda();
  }
  asegurarPistaVistasAgenda();
  // FIX: la barra flotante de selección múltiple (contador + Cancelar +
  // Eliminar) estaba definida (sincronizarBarraSeleccionAgenda) pero nunca
  // se llamaba desde acá — el modo selección guardaba estado y resaltaba
  // tarjetas, pero no había forma de disparar el borrado desde la UI. Se
  // sincroniza al final de CADA render (cualquier vista) para que sobreviva
  // a cambiar de vista mientras hay una selección en curso.
  sincronizarBarraSeleccionAgenda();
  renderizarResultadosBusquedaAgenda();
}

let pistaAgenda = null;
function asegurarPistaVistasAgenda() {
  const seccion = document.getElementById("seccion-agenda");
  const lista = document.getElementById("agenda-lista-dias");
  const calendario = document.getElementById("agenda-vista-calendario");
  const cronograma = document.getElementById("agenda-vista-materia");
  if (!seccion || !lista || !calendario || !cronograma) return;
  if (!pistaAgenda) {
    const viewport = document.createElement("div");
    viewport.className = "te-vistas-viewport nav-vistas-viewport";
    const pista = document.createElement("div");
    pista.className = "te-vistas-pista nav-vistas-pista";
    lista.before(viewport);
    const paneles = [lista, calendario, cronograma];
    paneles.forEach((panel) => {
      panel.classList.remove("oculto");
      panel.classList.add("nav-vista-pane");
      panel.setAttribute("aria-hidden", "true");
      pista.appendChild(panel);
    });
    viewport.appendChild(pista);
    const filtro = document.getElementById("agenda-filtro-estados-cont");
    const busqueda = document.getElementById("agenda-busqueda-cont");
    const resultados = document.getElementById("agenda-busqueda-resultados");
    // FIX: pista.children[0] ES `lista` (el primer panel), así que
    // lista.insertBefore(x, lista) lanzaba NotFoundError y rompía todo el
    // render de Agenda. Busqueda/resultados/filtro ya están justo encima
    // de la pista (hermanos de lista), así que solo se mueven si el panel
    // fuera un contenedor distinto de lista.
    const panelLista = pista.children[0];
    if (panelLista !== lista) {
      if (busqueda) panelLista.insertBefore(busqueda, lista);
      if (resultados) panelLista.insertBefore(resultados, lista);
      if (filtro) panelLista.insertBefore(filtro, resultados || lista);
    }
    pistaAgenda = { viewport, pista, paneles };
    inicializarGestosVistasAgenda();
  }
  const indice = ["lista", "calendario", "materia"].indexOf(estado.agendaVistaActiva || "lista");
  pistaAgenda.paneles.forEach((panel, i) => panel.setAttribute("aria-hidden", String(i !== indice)));
  pistaAgenda.pista.style.transform = `translate3d(-${Math.max(0, indice) * 100 / 3}%,0,0)`;
  const grupo = document.getElementById("pills-agenda-vista");
  if (grupo && !grupo.querySelector(".pill-switch-thumb")) {
    grupo.classList.add("pill-switch-binario", "pill-group-fijo");
    grupo.dataset.opciones = "3";
    const thumb = document.createElement("div");
    thumb.className = "pill-switch-thumb";
    grupo.prepend(thumb);
  }
  const thumb = grupo?.querySelector(".pill-switch-thumb");
  thumb?.classList.toggle("pill-switch-thumb--derecha", indice === 1);
  thumb?.classList.toggle("pill-switch-thumb--tercera", indice === 2);
  thumb?.style.removeProperty("--nav-pill-progreso");
}

function inicializarGestosVistasAgenda() {
  const raiz = document.getElementById("seccion-agenda");
  const viewport = raiz?.querySelector(".nav-vistas-viewport");
  if (!raiz || !viewport || raiz.dataset.gestosAgenda === "1") return;
  raiz.dataset.gestosAgenda = "1";
  const vistas = ["lista", "calendario", "materia"];
  let inicio = null;
  raiz.addEventListener("touchstart", (ev) => {
    const t = ev.touches?.[0];
    if (ev.touches.length !== 1 || ev.target.closest("input,textarea,select,[contenteditable='true'],[data-no-swipe]")) { inicio = null; return; }
    if (t) inicio = { x: t.clientX, y: t.clientY, t0: performance.now(), moviendo: false, indice: vistas.indexOf(estado.agendaVistaActiva || "lista") };
  }, { capture: true, passive: true });
  raiz.addEventListener("touchmove", (ev) => {
    if (!inicio || ev.touches.length !== 1) return;
    const t = ev.touches[0], dx = t.clientX - inicio.x, dy = t.clientY - inicio.y;
    if (!inicio.moviendo && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy) * 1.2)) return;
    if (!inicio.moviendo) viewport.classList.add("nav-arrastrando"); // la vista vecina se mantiene visible mientras se arrastra
    inicio.moviendo = true;
    ev.preventDefault();
    const width = viewport.clientWidth || 1;
    const pct = -inicio.indice * 100 / 3 + dx / width * 100 / 3;
    viewport.querySelector(".nav-vistas-pista").style.transform = `translate3d(${pct}%,0,0)`;
    const thumb = document.querySelector("#pills-agenda-vista .pill-switch-thumb");
    if (thumb) thumb.style.setProperty("--nav-pill-progreso", String(Math.max(0, Math.min(2, inicio.indice - dx / width))));
  }, { capture: true, passive: false });
  raiz.addEventListener("touchend", (ev) => {
    if (!inicio) return;
    const gesto = inicio;
    const t = ev.changedTouches?.[0];
    const deltaX = t ? t.clientX - gesto.x : 0;
    const flick = gesto.moviendo && performance.now() - gesto.t0 < 280 && Math.abs(deltaX) > 24;
    inicio = null;
    viewport.classList.remove("nav-arrastrando");
    const actual = gesto.indice;
    const navega = gesto.moviendo && (flick || Math.abs(deltaX) > Math.max(48, viewport.clientWidth * 0.16));
    const nuevo = Math.max(
      0,
      Math.min(2, actual + (navega ? (deltaX < 0 ? 1 : -1) : 0))
    );
    document.querySelector("#pills-agenda-vista .pill-switch-thumb")?.style.removeProperty("--nav-pill-progreso");
    cambiarVistaAgendaConGesto(vistas[nuevo]);
    if (pistaAgenda) pistaAgenda.pista.style.transform = `translate3d(-${nuevo * 100 / 3}%,0,0)`;
  }, { capture: true, passive: true });
  raiz.addEventListener("touchcancel", () => {
    inicio = null;
    viewport.classList.remove("nav-arrastrando");
    if (pistaAgenda) pistaAgenda.pista.style.transform = `translate3d(-${Math.max(0, vistas.indexOf(estado.agendaVistaActiva || "lista")) * 100 / 3}%,0,0)`;
    document.querySelector("#pills-agenda-vista .pill-switch-thumb")?.style.removeProperty("--nav-pill-progreso");
  }, { capture: true, passive: true });
}

function cambiarVistaAgendaConGesto(vista) {
  if (vista === estado.agendaVistaActiva) return;
  const anterior = ["lista", "calendario", "materia"].indexOf(estado.agendaVistaActiva || "lista");
  const siguiente = ["lista", "calendario", "materia"].indexOf(vista);
  if (pistaAgenda && Math.abs(siguiente - anterior) > 1) {
    pistaAgenda.pista.style.transition = "none";
    pistaAgenda.pista.style.transform = `translate3d(-${anterior * 100 / 3}%,0,0)`;
    pistaAgenda.pista.offsetWidth;
    pistaAgenda.pista.style.transition = "";
  }
  estado.agendaVistaActiva = vista;
  renderizarAgenda();
}

/** Abre Cronograma (Agenda > Materia), opcionalmente enfocado en una matrícula. */
function abrirCronogramaAgenda(semestreId = null, materiaMatriculadaId = null) {
  asegurarEstadoAgendaBaseInicializado();
  if (semestreId) estado.agendaSemestresSeleccionados = [semestreId];
  if (materiaMatriculadaId) estado.agendaMateriaSeleccionadaId = materiaMatriculadaId;
  estado.agendaVistaActiva = "materia";
  renderizarAgenda();
}

/**
 * Idea "varios semestres a la vez": wiring del selector de semestres —
 * tocar el nombre en el header abre el modal de tarjetas
 * (#modal-agenda-semestres), y tocar el fondo oscuro lo cierra (mismo
 * patrón que el resto de modales del proyecto, ej. #modal-agenda-ajustes:
 * click en el propio overlay, no en la tarjeta de adentro). El botón "✕" lo
 * agrega el inyector global de modales (inicializarBotonesCerrarModal en
 * componentes.js), como en cualquier otro .modal-overlay — no hace falta
 * wiring propio para eso acá.
 */
function inicializarSelectorSemestreAgenda() {
  document.getElementById("agenda-nombre-semestre")?.addEventListener("click", abrirModalSemestresAgenda);
  document.getElementById("modal-agenda-semestres")?.addEventListener("click", (ev) => {
    if (ev.target.id === "modal-agenda-semestres") cerrarModalSemestresAgenda();
  });
}

function inicializarAgenda() {
  inicializarModalAgendaEvento();
  const colorNuevo = document.getElementById("agenda-tipo-nuevo-color");
  colorNuevo?.addEventListener("input", () => colorNuevo.parentElement?.style.setProperty("--color-selector-agenda", colorNuevo.value));

  document.getElementById("btn-agenda-agregar")?.addEventListener("click", () => {
    abrirModalEventoAgenda({ fechaDefault: new Date().toISOString().slice(0, 10) });
  });
  document.querySelectorAll("#pills-agenda-vista .pill-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      cambiarVistaAgendaConGesto(btn.dataset.vista);
    });
  });
  document.querySelectorAll("#agenda-selector-comportamiento [data-base]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const select = document.getElementById("agenda-tipo-nuevo-base");
      if (select) select.value = btn.dataset.base;
      document.querySelectorAll("#agenda-selector-comportamiento [data-base]").forEach((opcion) => {
        const activa = opcion === btn;
        opcion.classList.toggle("active", activa);
        opcion.setAttribute("aria-pressed", String(activa));
      });
    });
  });

  inicializarSelectorSemestreAgenda();
  inicializarFiltrosAgenda();
  inicializarMateriaAgenda();
  // FIX: sin esta llamada el nodo #agenda-barra-seleccion nunca se creaba —
  // sincronizarBarraSeleccionAgenda() (llamada desde renderizarAgenda) no
  // tenía nada que mostrar/ocultar.
  inicializarBarraSeleccionAgenda();
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && estado.agendaModoSeleccion) cancelarSeleccionAgenda();
  });
}

/**
 * Ronda de ajustes visuales — punto 3: los 3 botones de antes (Agregar /
 * engranaje-a-Ajustes-global / Filtros) quedan en 2 — Agregar y un único
 * engranaje (#btn-agenda-ajustes) que abre ESTA ventana combinada. Junta
 * "Mostrar: Semanal/Todo" y "Mostrar materias en la agenda" (antes vivían
 * en el viejo modal de Filtros) con el control que antes vivía suelto en
 * Ajustes → Agenda ("Mostrar días sin eventos ni tareas",
 * `configuracion.agenda_mostrar_dias_vacios` — ver renderizarAgendaInterno
 * más arriba). Esa sección de Ajustes global ya NO existe — este modal,
 * accesible solo desde acá, es el único lugar donde se toca.
 *
 * Pedido nuevo: los 3 controles son PERSISTENTES — sobreviven a recargar
 * la app (antes "Semanal/Todo" y "Mostrar materias" eran de sesión pura,
 * se reseteaban en cada carga). "Mostrar materias" reutiliza para esto el
 * campo `agenda_mostrar_clases` (ver nota de la Ronda #2 — punto D más
 * abajo, sobre por qué ese campo ya estaba en el schema).
 *
 * Los 3 controles aplican al toque (sin botón "Aplicar" separado) y
 * re-renderizan Agenda en el momento — el modal en sí se cierra con el
 * botón "✕" (auto-inyectado, ver inicializarBotonesCerrarModal en
 * componentes.js) o tocando el fondo.
 */
function inicializarFiltrosAgenda() {
  const modal = document.getElementById("modal-agenda-ajustes");
  if (!modal) return;

  // Ronda de ajustes visuales #2 — punto D: el control persistente que
  // vivía acá con nombre propio ("Mostrar clases ese día",
  // `agenda_mostrar_clases`) se había quitado de la UI por completo — no
  // tenía un propósito claro para la persona usuaria, en la práctica
  // duplicaba lo que ya hace "Mostrar materias en la agenda". El campo
  // quedó en el schema por compatibilidad con datos viejos, de solo
  // lectura. Ahora (pedido nuevo: persistencia) se retoma ESE mismo campo
  // como el respaldo persistente de "Mostrar materias en la agenda" — son
  // el mismo concepto, así que no hace falta sumar uno nuevo al schema.

  document.getElementById("btn-agenda-ajustes")?.addEventListener("click", () => {
    renderizarEditorTiposAgenda();
    asegurarFiltroMostrarMateriasInicializado();
    document.querySelectorAll("#pills-agenda-filtro-modo .pill-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.valor === estado.agendaFiltroModo);
    });
    document.getElementById("chk-agenda-filtro-materias").checked = estado.agendaFiltroMostrarMaterias;
    // El persistente se lee directo de configuracion cada vez que se abre
    // (no de un estado de sesión propio) — mismo dato que antes vivía en
    // Ajustes global, solo que ahora se edita desde acá.
    const cfg = estado.datos.configuracion;
    document.getElementById("chk-agenda-mostrar-dias-vacios").checked = cfg.agenda_mostrar_dias_vacios !== false;
    // Ajustes vista Calendario — punto 3 (rediseño): "Repetir puntito por
    // cada pendiente" — default true (undefined = repite), igual criterio
    // que el resto de persistentes de este modal.
    const chkRepetirPuntos = document.getElementById("chk-agenda-calendario-repetir-puntos");
    if (chkRepetirPuntos) chkRepetirPuntos.checked = cfg.agenda_calendario_repetir_puntos !== false;
    const chkSemSem = document.getElementById("chk-agenda-calendario-semana-semestre");
    if (chkSemSem) chkSemSem.checked = cfg.agenda_calendario_semana_semestre !== false;
    const chkSemAnio = document.getElementById("chk-agenda-calendario-semana-anio");
    if (chkSemAnio) chkSemAnio.checked = cfg.agenda_calendario_semana_anio !== false;
    sincronizarSwitchesVenceHoy();
    modal.classList.remove("oculto");
  });

  document.querySelectorAll("#pills-agenda-filtro-modo .pill-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      estado.agendaFiltroModo = btn.dataset.valor;
      document.querySelectorAll("#pills-agenda-filtro-modo .pill-item").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      // Pedido nuevo: "Semanal"/"Todo" debe sobrevivir a recargar la app —
      // mismo patrón que "Mostrar días sin eventos ni tareas" más abajo
      // (persistente en configuracion, se sincroniza a Drive/caché local
      // igual que cualquier otro dato).
      estado.datos.configuracion.agenda_filtro_modo = btn.dataset.valor;
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      // Punto 10: cambiar de modo mientras se está a mitad de semana no
      // tiene un offset equivalente en "Todo" (que siempre arranca en HOY)
      // — se resetea el offset acá para que volver a "Semanal" más tarde
      // no deje a la persona parada en una semana que ya no recuerda por
      // qué eligió.
      estado.agendaOffsetSemana = 0;
      // Punto 4: los días extra que "Ver días anteriores" fue sumando son
      // propios de esta entrada al modo Todo — si se sale y se vuelve a
      // entrar más tarde, arranca de nuevo en el rango original.
      estado.agendaTodoDiasAtras = 0;
      renderizarAgenda();
    });
  });

  document.getElementById("chk-agenda-filtro-materias")?.addEventListener("change", (ev) => {
    estado.agendaFiltroMostrarMaterias = ev.target.checked;
    // Pedido nuevo: debe sobrevivir a recargar la app. Se reutiliza
    // `agenda_mostrar_clases` — el mismo campo que ya se leía como default
    // acá arriba (asegurarFiltroMostrarMateriasInicializado) pero que desde
    // la Ronda #2 (punto D) había quedado de solo lectura, sin forma de
    // escribirlo desde la UI tras quitarse su propio control ("Mostrar
    // clases ese día", que duplicaba esto). Es el mismo concepto, así que
    // en vez de sumar un campo nuevo al schema se vuelve a conectar la
    // escritura acá.
    estado.datos.configuracion.agenda_mostrar_clases = ev.target.checked;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    renderizarAgenda();
  });

  // Control persistente (antes en Ajustes → Agenda, ver config-ajustes.js):
  // mismo criterio de "undefined = default sí" que tenía allá, mismo
  // sellarTimestamp + marcarCambioPendiente que cualquier otro cambio de
  // configuracion. Ronda de ajustes visuales #2 — punto D: el otro control
  // persistente que vivía acá ("Mostrar clases ese día",
  // agenda_mostrar_clases) se quitó — no tenía un propósito claro para la
  // persona usuaria (duplicaba, en la práctica, lo que ya hace "Mostrar
  // materias en la agenda" arriba).
  document.getElementById("chk-agenda-mostrar-dias-vacios")?.addEventListener("change", (ev) => {
    estado.datos.configuracion.agenda_mostrar_dias_vacios = ev.target.checked;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    renderizarAgenda();
  });

  // Ajustes vista Calendario — punto 3 (rediseño): "Repetir puntito por
  // cada pendiente" — ON (default): un puntito por cada tarea/examen
  // pendiente ese día, con un "+N" si son muchos. OFF: un solo puntito por
  // tipo/color, sin repetir, aunque haya varios pendientes iguales (el
  // comportamiento de antes). Persistente, mismo patrón que el resto de
  // este modal.
  document.getElementById("chk-agenda-calendario-repetir-puntos")?.addEventListener("change", (ev) => {
    estado.datos.configuracion.agenda_calendario_repetir_puntos = ev.target.checked;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    renderizarAgenda();
  });

  // Parche 7: columnas de semana del calendario mensual (semestre / año), cada una por separado.
  [["chk-agenda-calendario-semana-semestre", "agenda_calendario_semana_semestre"], ["chk-agenda-calendario-semana-anio", "agenda_calendario_semana_anio"]].forEach(([id, clave]) => {
    document.getElementById(id)?.addEventListener("change", (ev) => {
      estado.datos.configuracion[clave] = ev.target.checked;
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      renderizarAgenda();
    });
  });

  modal.addEventListener("click", (ev) => {
    if (ev.target.id === "modal-agenda-ajustes") modal.classList.add("oculto");
  });

  inicializarSwitchesVenceHoyAgenda();
  inicializarEditorTiposAgenda();
}

/**
 * Pedido nuevo: "cuando algo vence hoy, ¿qué mostrar?" — 3 switches
 * (Solo hora / Solo tiempo restante / Ambos) que se comportan como un
 * grupo de radio (uno prendido a la vez, siempre hay exactamente uno
 * activo) implementados con el componente .switch de siempre a pedido
 * explícito, en vez del pill-group que usa el resto de Agenda para
 * elecciones de "una entre varias" — acá se pidió puntualmente así.
 * Pedido nuevo: los 2 switches de "vence hoy" (hora / restante) son
 * independientes entre sí — cualquier combinación es válida, incluidos los
 * 2 apagados a la vez (antes eran 3 checkboxes en modo radio exclusivo,
 * con un tercero "Ambos"; ver construirColumnaDerechaEvento más arriba
 * para cómo se combinan al mostrarse).
 */
function sincronizarSwitchesVenceHoy() {
  const cfg = estado.datos.configuracion;
  const chkHora = document.getElementById("chk-agenda-vencehoy-hora");
  const chkRestante = document.getElementById("chk-agenda-vencehoy-restante");
  if (chkHora) chkHora.checked = cfg.agenda_venceHoy_mostrar_hora !== false;
  if (chkRestante) chkRestante.checked = cfg.agenda_venceHoy_mostrar_restante !== false;
}

function inicializarSwitchesVenceHoyAgenda() {
  document.getElementById("chk-agenda-vencehoy-hora")?.addEventListener("change", (ev) => {
    estado.datos.configuracion.agenda_venceHoy_mostrar_hora = ev.target.checked;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    renderizarAgenda();
  });
  document.getElementById("chk-agenda-vencehoy-restante")?.addEventListener("change", (ev) => {
    estado.datos.configuracion.agenda_venceHoy_mostrar_restante = ev.target.checked;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    renderizarAgenda();
  });
}

// Expuesta en window: agenda-modal.js (guardar/borrar) necesita poder
// refrescar sin crear un import circular de vuelta hacia este archivo —
// mismo patrón que window.renderizarHorario en horario.js. agenda-
// calendario.js, en cambio, SÍ importa renderizarAgenda directo (ciclo
// intencional, igual que main.js <-> semestres.js): lo necesita en el mismo
// tick del click del usuario sobre una celda del grid.
window.renderizarAgenda = renderizarAgenda;
window.abrirCronogramaAgenda = abrirCronogramaAgenda;

// Ajustes vista Calendario — punto 4: construirItemEvento, ETIQUETA_TIPO y
// limpiarIntervalosVenceHoy se exportan para que el detalle de día del
// Calendario (construirDetalleDia en agenda-calendario.js) pinte sus
// secciones de Tareas/Exámenes/Eventos con el MISMO componente e íconos que
// la vista Lista (mismo criterio de colores/estados pedido en el spec), en
// vez de duplicar esa lógica. Mismo ciclo de imports ya tolerado entre estos
// 2 archivos (agenda.js -> agenda-calendario.js vía renderizarCalendarioAgenda,
// ver comentario más arriba) — agenda-calendario.js pasa a importar también
// DE acá.
export { inicializarAgenda, renderizarAgenda, abrirCronogramaAgenda, construirItemEvento, ETIQUETA_TIPO, limpiarIntervalosVenceHoy };
