/* =========================================================================
   ESTILO GRÁFICO — selector de Configuración > Personalizar
   -------------------------------------------------------------------------
   Cambia SOLO la forma de la interfaz (tarjetas, tipografía, controles,
   separadores). Los colores siguen saliendo de la paleta y el modo que la
   persona ya eligió: este módulo no define ni toca ningún color.

   Cómo funciona: pone data-estilo-grafico en <html> y el CSS de
   css/estilos-graficos.css hace el resto. El valor se guarda en
   configuracion.estilo_grafico / eg_armonia / eg_vida / eg_densidad /
   eg_separacion / eg_matices (se sincronizan como "Iconos del menú").
   Hoy el estilo solo se ve en Configuración; el resto de la app se irá
   sumando en el mismo CSS, sin tocar este archivo.
   ========================================================================= */

import { estado } from "../core/storage/storage.js";
import { sellarTimestamp } from "../core/schema.js";
import { marcarCambioPendiente } from "../core/storage/storage-sync.js";

/* ---------------------------- Catálogos ---------------------------- */

export const ESTILOS_GRAFICOS = [
  { id: "tarjetas", nombre: "Tarjetas", descripcion: "Paneles con relieve, el diseño de siempre.", fuente: null },
  { id: "plano", nombre: "Plano", descripcion: "Sin cajas ni rellenos: color plano y esquinas rectas.", fuente: null },
  { id: "gaceta", nombre: "Gaceta", descripcion: "Editorial y ordenado: bloques sólidos, títulos firmes.", fuente: "Archivo:wght@500;600;700&family=Source+Sans+3:wght@400;500;600" },
  { id: "orbita", nombre: "Órbita", descripcion: "Sin cajas: formas redondas y letra geométrica.", fuente: "Space+Grotesk:wght@400;500;600;700" },
  { id: "bloques", nombre: "Bloques", descripcion: "Bloques de color plano, letra gruesa, esquinas casi rectas.", fuente: "Space+Grotesk:wght@400;500;600;700" },
];

// Armonía: de dónde salen los colores de apoyo. `ang` son giros de tono (grados)
// sobre el color principal de la paleta; `dl` ajusta la luminosidad (OKLCH).
export const ARMONIAS = [
  { id: "paleta", nombre: "Solo mi paleta", desc: "Usa únicamente los dos acentos de tu paleta." },
  { id: "monocromatica", nombre: "Monocromática", desc: "Variaciones de luz del mismo color. La más sobria.", ang: [0, 0, 0], dl: [0, 0.1, -0.1] },
  { id: "analoga", nombre: "Análoga", desc: "Colores vecinos en el círculo cromático. Tranquila.", ang: [0, 1, -1], dl: [0, 0, 0], usaSep: true },
  { id: "complementaria", nombre: "Complementaria", desc: "El color opuesto: mucho contraste y energía.", ang: [0, 180, 180], dl: [0, 0, 0.08] },
  { id: "dividida", nombre: "Compl. dividida", desc: "Los dos colores a los lados del opuesto. Viva sin ser agresiva.", ang: [0, 180, 180], dl: [0, 0, 0], usaSep: true, dividida: true },
  { id: "triadica", nombre: "Triádica", desc: "Tres colores separados 120°. La más colorida.", ang: [0, 120, 240], dl: [0, 0, 0] },
  { id: "personalizada", nombre: "Personalizada", desc: "Tú eliges hasta tres matices de apoyo." },
];
export const VIDAS = [
  { id: "sobrio", nombre: "Sobrio", desc: "El color solo aparece en lo activo." },
  { id: "suave", nombre: "Suave", desc: "Tinte leve y marcas de color en los títulos." },
  { id: "vivo", nombre: "Vivo", desc: "Cada sección con su propio matiz." },
  { id: "total", nombre: "Total", desc: "Secciones como bloques de color pleno." },
];
export const DENSIDADES = [
  { id: "comoda", nombre: "Cómoda", desc: "Más aire y zonas táctiles grandes." },
  { id: "compacta", nombre: "Compacta", desc: "Más contenido por pantalla." },
];

export const ESQUINAS = [
  { id: "estilo", nombre: "Las del estilo", desc: "Cada estilo trae las suyas." },
  { id: "rectas", nombre: "Rectas", desc: "Casi sin redondeo." },
  { id: "suaves", nombre: "Suaves", desc: "Redondeo medio." },
  { id: "redondas", nombre: "Redondas", desc: "Cápsulas y esquinas amplias." },
];
export const TIPOGRAFIAS = [
  { id: "estilo", nombre: "La del estilo", desc: "Cada estilo trae la suya." },
  { id: "app", nombre: "La de la app", desc: "La letra de siempre." },
  { id: "geometrica", nombre: "Geométrica", desc: "Space Grotesk: moderna y redonda.", fuente: "Space+Grotesk:wght@400;500;600;700" },
  { id: "editorial", nombre: "Editorial", desc: "Archivo y Source Sans: sobria y clara.", fuente: "Archivo:wght@500;600;700&family=Source+Sans+3:wght@400;500;600" },
];
// Looks rápidos: combinaciones listas, de cómodas a atrevidas.
export const LOOKS = [
  { id: "enfoque", nombre: "Enfoque", desc: "Cómodo y sin ruido, para estudiar.", estilo: "plano", armonia: "paleta", vida: "sobrio", densidad: "comoda" },
  { id: "campus", nombre: "Campus", desc: "Tarjetas de siempre, cercano.", estilo: "tarjetas", armonia: "paleta", vida: "suave", densidad: "comoda" },
  { id: "oficina", nombre: "Oficina", desc: "Profesional y compacto.", estilo: "gaceta", armonia: "monocromatica", vida: "suave", densidad: "compacta" },
  { id: "orbita", nombre: "Órbita", desc: "Atrevido y suave.", estilo: "orbita", armonia: "analoga", vida: "vivo", densidad: "comoda" },
  { id: "pop", nombre: "Pop", desc: "Atrevido y vibrante.", estilo: "bloques", armonia: "triadica", vida: "total", densidad: "comoda" },
];
const MAX_LOOKS_PROPIOS = 6;

const DEFECTOS = { estilo_grafico: "tarjetas", eg_armonia: "paleta", eg_vida: "suave", eg_densidad: "comoda", eg_separacion: 30, eg_matices: [20, 140, 260], eg_esquinas: "estilo", eg_tipo: "estilo", eg_looks: [] };
const IDS = ESTILOS_GRAFICOS.map((e) => e.id);
const fuentesCargadas = new Set();

function esDemo() { return new URLSearchParams(location.search).get("demo") === "1"; }
function porId(lista, id, defecto) { return lista.find((x) => x.id === id) ? id : defecto; }
function numero(v, min, max, defecto) { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defecto; }

// Valores vigentes de la persona, siempre saneados.
function leer(datos) {
  const c = datos?.configuracion || {};
  const m = Array.isArray(c.eg_matices) ? c.eg_matices : DEFECTOS.eg_matices;
  return {
    estilo: porId(ESTILOS_GRAFICOS, c.estilo_grafico, DEFECTOS.estilo_grafico),
    armonia: porId(ARMONIAS, c.eg_armonia, DEFECTOS.eg_armonia),
    vida: porId(VIDAS, c.eg_vida, DEFECTOS.eg_vida),
    densidad: porId(DENSIDADES, c.eg_densidad, DEFECTOS.eg_densidad),
    separacion: numero(c.eg_separacion, 10, 60, DEFECTOS.eg_separacion),
    matices: [0, 1, 2].map((i) => numero(m[i], 0, 360, DEFECTOS.eg_matices[i])),
    esquinas: porId(ESQUINAS, c.eg_esquinas, DEFECTOS.eg_esquinas),
    tipo: porId(TIPOGRAFIAS, c.eg_tipo, DEFECTOS.eg_tipo),
    looks: (Array.isArray(c.eg_looks) ? c.eg_looks : []).filter((l) => l && typeof l.id === "string" && typeof l.nombre === "string").slice(0, MAX_LOOKS_PROPIOS),
  };
}

/* ------------------------------ Color ------------------------------ */

// OKLCH con "color relativo" (sale de la paleta, sin calcular nada aquí). La
// luminosidad la fija el modo (--eg-L en el CSS), así el contraste con el fondo
// y con el texto encima queda garantizado por construcción: ≥ 4.5:1.
const SOPORTA_OKLCH = (() => { try { return CSS.supports("color", "oklch(from red l c h)"); } catch { return false; } })();

export function coloresDeArmonia(id, v) {
  const a = ARMONIAS.find((x) => x.id === id);
  if (!SOPORTA_OKLCH || id === "paleta") {
    return { c: ["var(--accent-1)", "var(--accent-2)", "color-mix(in oklab, var(--accent-1) 50%, var(--accent-2))"], on: "var(--on-accent)" };
  }
  const sep = v.separacion;
  const rel = (ang, dl) => `oklch(from var(--accent-1) calc(var(--eg-L) + ${dl}) min(calc(c * 1.15), .17) calc(h + ${ang}))`;
  if (id === "personalizada") {
    return { c: v.matices.map((h) => `oklch(var(--eg-L) .14 ${h})`), on: "var(--eg-on-auto)" };
  }
  let ang = a.ang.slice();
  if (a.usaSep) ang = a.dividida ? [0, 180 - sep, 180 + sep] : [0, sep, -sep];
  return { c: ang.map((g, i) => rel(g, a.dl[i])), on: "var(--eg-on-auto)" };
}

/* --------------------------- Aplicar al DOM --------------------------- */

function cargarFuente(id, lista = ESTILOS_GRAFICOS) {
  const e = lista.find((x) => x.id === id);
  if (!e?.fuente || fuentesCargadas.has(e.fuente) || esDemo()) return;
  fuentesCargadas.add(e.fuente);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${e.fuente}&display=swap`;
  document.head.appendChild(link);
}

function pintar(v) {
  const r = document.documentElement;
  r.dataset.estiloGrafico = v.estilo;
  r.dataset.egVida = v.vida;
  r.dataset.egDensidad = v.densidad;
  r.dataset.egArmonia = v.armonia;
  r.dataset.egEsquinas = v.esquinas;
  r.dataset.egTipo = v.tipo;
  const col = coloresDeArmonia(v.armonia, v);
  col.c.forEach((c, i) => r.style.setProperty(`--eg-c${i + 1}`, c));
  r.style.setProperty("--eg-on", col.on);
  cargarFuente(v.estilo);
  cargarFuente(v.tipo, TIPOGRAFIAS);
}

export function aplicarEstiloGrafico(datos) { pintar(leer(datos)); }

/* ------------------------------ Selector ------------------------------ */

// Mini pantalla de Ajustes dibujada con las clases del estilo (vista previa fiel).
function maqueta(id) {
  return `
    <span class="eg-maq eg-maq-${id}" aria-hidden="true">
      <span class="eg-maq-perfil"><span class="eg-maq-avatar"></span><span class="eg-maq-nombre"></span></span>
      <span class="eg-maq-fila eg-maq-abierta"><span class="eg-maq-titulo"></span><span class="eg-maq-marca"></span></span>
      <span class="eg-maq-pills"><span class="eg-maq-pill activo"></span><span class="eg-maq-pill"></span><span class="eg-maq-pill"></span></span>
      <span class="eg-maq-fila"><span class="eg-maq-titulo corto"></span><span class="eg-maq-marca"></span></span>
      <span class="eg-maq-fila"><span class="eg-maq-titulo medio"></span><span class="eg-maq-marca"></span></span>
    </span>`;
}

function construirMosaicos(cont, actual) {
  cont.innerHTML = ESTILOS_GRAFICOS.map((e) => `
    <button type="button" class="eg-mosaico${e.id === actual ? " active" : ""}" role="radio" aria-checked="${e.id === actual}" data-estilo-grafico="${e.id}">
      ${maqueta(e.id)}
      <span class="eg-mosaico-texto">
        <span class="eg-mosaico-nombre">${e.nombre}</span>
        <span class="eg-mosaico-desc">${e.descripcion}</span>
      </span>
    </button>`).join("");
}

function chips(grupo, lista, actual, extra = () => "") {
  return `<div class="eg-chips" role="radiogroup" aria-label="${grupo}">${lista.map((x) => `
    <button type="button" class="eg-chip${x.id === actual ? " active" : ""}" role="radio" aria-checked="${x.id === actual}" data-eg-${grupo}="${x.id}" title="${x.desc}">
      ${extra(x)}<span>${x.nombre}</span>
    </button>`).join("")}</div>`;
}

function construirOpciones(cont, v) {
  const punto = (x) => {
    const c = coloresDeArmonia(x.id, v).c;
    return `<span class="eg-puntos" aria-hidden="true">${c.map((k) => `<i style="background:${k}"></i>`).join("")}</span>`;
  };
  const arm = ARMONIAS.find((x) => x.id === v.armonia);
  const sep = arm?.usaSep ? `
    <label class="eg-deslizador"><span>Separación de tonos: <b id="eg-sep-valor">${v.separacion}°</b></span>
      <input type="range" min="10" max="60" step="5" value="${v.separacion}" data-eg-sep></label>` : "";
  const mat = v.armonia === "personalizada" ? `<div class="eg-matices">${v.matices.map((h, i) => `
    <label class="eg-deslizador"><span>Matiz ${i + 1}: <b>${h}°</b></span>
      <input type="range" class="eg-tono" min="0" max="360" step="5" value="${h}" data-eg-matiz="${i}"></label>`).join("")}</div>` : "";
  const looks = [...LOOKS.map((l) => ({ ...l, propio: false })), ...v.looks.map((l) => ({ ...l, propio: true, desc: "Tu look guardado." }))];
  const chipLook = (l) => `
    <span class="eg-look">
      <button type="button" class="eg-chip${lookCoincide(l, v) ? " active" : ""}" role="radio" aria-checked="${lookCoincide(l, v)}" data-eg-look="${l.id}" title="${l.desc}"><span>${l.nombre}</span></button>
      ${l.propio ? `<button type="button" class="eg-look-borrar" data-eg-look-borrar="${l.id}" aria-label="Borrar el look ${l.nombre}" title="Borrar">✕</button>` : ""}
    </span>`;
  const guardarLook = v.looks.length < MAX_LOOKS_PROPIOS ? `
    <div class="eg-guardar-look"><input type="text" class="form-input" id="eg-look-nombre" maxlength="24" placeholder="Nombre de tu look" aria-label="Nombre de tu look">
      <button type="button" class="btn btn-secondary" data-eg-look-guardar>Guardar mi look</button></div>` : `<p class="muted ajuste-subtitulo">Llegaste al máximo de ${MAX_LOOKS_PROPIOS} looks propios. Borra uno para guardar otro.</p>`;
  cont.innerHTML = `
    <div class="eg-bloque"><span class="form-label">Looks rápidos</span>
      <p class="muted ajuste-subtitulo">Combinaciones listas con un toque, de cómodas a atrevidas. Después puedes ajustar cada detalle.</p>
      <div class="eg-chips" role="radiogroup" aria-label="Looks rápidos">${looks.map(chipLook).join("")}</div>${guardarLook}</div>
    <div class="eg-bloque"><span class="form-label">Armonía de color</span>
      <p class="muted ajuste-subtitulo">De dónde salen los colores de apoyo. Todos parten de tu paleta. <em>${arm?.desc || ""}</em></p>
      ${chips("armonia", ARMONIAS, v.armonia, punto)}${sep}${mat}</div>
    <div class="eg-bloque"><span class="form-label">Vida</span>
      <p class="muted ajuste-subtitulo">Cuánto color se usa en la pantalla.</p>
      ${chips("vida", VIDAS, v.vida)}</div>
    <div class="eg-bloque"><span class="form-label">Densidad</span>
      <p class="muted ajuste-subtitulo">Cuánto aire hay entre los elementos.</p>
      ${chips("densidad", DENSIDADES, v.densidad)}</div>
    <div class="eg-bloque"><span class="form-label">Esquinas</span>
      <p class="muted ajuste-subtitulo">Qué tan redondeados son botones, selectores y bloques.</p>
      ${chips("esquinas", ESQUINAS, v.esquinas)}</div>
    <div class="eg-bloque"><span class="form-label">Tipografía</span>
      <p class="muted ajuste-subtitulo">La letra de Configuración y del menú lateral.</p>
      ${chips("tipo", TIPOGRAFIAS, v.tipo)}</div>
    <div class="eg-bloque"><button type="button" class="btn btn-secondary" data-eg-reset>Volver al diseño original</button></div>`;
}

const CAMPOS_LOOK = ["estilo", "armonia", "vida", "densidad", "separacion", "matices", "esquinas", "tipo"];
const CLAVE_CFG = { estilo: "estilo_grafico", armonia: "eg_armonia", vida: "eg_vida", densidad: "eg_densidad", separacion: "eg_separacion", matices: "eg_matices", esquinas: "eg_esquinas", tipo: "eg_tipo" };
// Un look completo → claves de configuración (lo que no define, vuelve a su valor por defecto).
function cfgDeLook(l) {
  const base = { ...DEFECTOS, eg_matices: DEFECTOS.eg_matices.slice() };
  const out = {};
  CAMPOS_LOOK.forEach((k) => { out[CLAVE_CFG[k]] = l[k] !== undefined ? (Array.isArray(l[k]) ? l[k].slice() : l[k]) : base[CLAVE_CFG[k]]; });
  return out;
}
function lookCoincide(l, v) {
  return ["estilo", "armonia", "vida", "densidad"].every((k) => l[k] === v[k]) && (l.esquinas ?? "estilo") === v.esquinas && (l.tipo ?? "estilo") === v.tipo;
}

export function inicializarEstiloGraficoAjustes() {
  const cont = document.getElementById("ajuste-estilo-grafico-mosaicos");
  const opc = document.getElementById("ajuste-eg-opciones");
  if (!cont || !estado.datos?.configuracion) return;
  let v = leer(estado.datos);
  const refrescar = () => { construirMosaicos(cont, v.estilo); if (opc) construirOpciones(opc, v); pintar(v); };
  refrescar();
  IDS.forEach((id) => cargarFuente(id)); // las vistas previas necesitan su fuente
  if (cont.dataset.listenerEstiloGrafico) return;
  cont.dataset.listenerEstiloGrafico = "1";

  // Escribir siempre sobre el objeto vigente (una sincronización lo puede reemplazar).
  const guardar = (cambios) => {
    const cfg = estado.datos?.configuracion;
    if (!cfg) return;
    Object.assign(cfg, cambios);
    sellarTimestamp(cfg);
    marcarCambioPendiente();
    v = leer(estado.datos);
  };
  cont.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-estilo-grafico]");
    if (!btn) return;
    guardar({ estilo_grafico: btn.dataset.estiloGrafico });
    refrescar();
  });
  if (!opc) return;
  opc.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.egArmonia) guardar({ eg_armonia: b.dataset.egArmonia });
    else if (b.dataset.egVida) guardar({ eg_vida: b.dataset.egVida });
    else if (b.dataset.egDensidad) guardar({ eg_densidad: b.dataset.egDensidad });
    else if (b.dataset.egEsquinas) guardar({ eg_esquinas: b.dataset.egEsquinas });
    else if (b.dataset.egTipo) guardar({ eg_tipo: b.dataset.egTipo });
    else if (b.dataset.egLook) {
      const l = [...LOOKS, ...v.looks].find((x) => x.id === b.dataset.egLook);
      if (!l) return;
      guardar(cfgDeLook(l));
    } else if (b.dataset.egLookBorrar) guardar({ eg_looks: v.looks.filter((x) => x.id !== b.dataset.egLookBorrar) });
    else if (b.hasAttribute("data-eg-look-guardar")) {
      const campo = opc.querySelector("#eg-look-nombre");
      const nombre = (campo?.value || "").trim().slice(0, 24);
      if (!nombre) { campo?.focus(); return; }
      const nuevo = { id: "look_" + Date.now().toString(36), nombre };
      CAMPOS_LOOK.forEach((k) => { nuevo[k] = Array.isArray(v[k]) ? v[k].slice() : v[k]; });
      guardar({ eg_looks: [...v.looks, nuevo].slice(0, MAX_LOOKS_PROPIOS) });
    }
    else if (b.hasAttribute("data-eg-reset")) guardar({ ...DEFECTOS, eg_matices: DEFECTOS.eg_matices.slice(), eg_looks: v.looks });
    else return;
    refrescar();
  });
  // Deslizadores: se aplican en vivo y se guardan al soltar, sin reconstruir (no pierde el foco).
  opc.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.matches("[data-eg-sep]")) {
      const sep = Number(t.value);
      v = { ...v, separacion: sep }; pintar(v);
      opc.querySelector("#eg-sep-valor").textContent = `${sep}°`;
    } else if (t.matches("[data-eg-matiz]")) {
      const m = v.matices.slice(); m[Number(t.dataset.egMatiz)] = Number(t.value);
      v = { ...v, matices: m }; pintar(v);
      t.closest("label").querySelector("b").textContent = `${t.value}°`;
    }
  });
  opc.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.matches("[data-eg-sep]")) guardar({ eg_separacion: Number(t.value) });
    else if (t.matches("[data-eg-matiz]")) guardar({ eg_matices: v.matices.slice() });
    else return;
    refrescar();
  });
}
