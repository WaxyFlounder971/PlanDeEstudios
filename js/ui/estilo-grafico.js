/* =========================================================================
   ESTILO GRÁFICO — selector de Configuración > Personalizar
   -------------------------------------------------------------------------
   Cambia SOLO la forma de la interfaz (tarjetas, tipografía, controles,
   separadores). Los colores siguen saliendo de la paleta y el modo que la
   persona ya eligió: este módulo no define ni toca ningún color.

   Cómo funciona: pone data-estilo-grafico en <html> y el CSS de
   css/estilos-graficos.css hace el resto. El valor se guarda en
   configuracion.estilo_grafico / eg_densidad / eg_esquinas / eg_tipo (se sincronizan como "Iconos del menú").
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
  { id: "video", nombre: "Video", descripcion: "Estilo plataforma de video: filas con relleno suave, chips y separadores finos.", fuente: "Roboto:wght@400;500;700" },
  { id: "chat", nombre: "Chat", descripcion: "Estilo asistente de IA: limpio, amplio, controles en cápsula.", fuente: "DM+Sans:wght@400;500;700" },
];

export const DENSIDADES = [
  { id: "muy-compacta", nombre: "Muy compacta", desc: "Lo máximo en pantalla" },
  { id: "compacta", nombre: "Compacta", desc: "Más junto" },
  { id: "comoda", nombre: "Normal", desc: "El espaciado de siempre" },
  { id: "amplia", nombre: "Amplia", desc: "Más aire" },
  { id: "muy-amplia", nombre: "Muy amplia", desc: "Mucho aire" },
];

export const ESQUINAS = [
  { id: "estilo", nombre: "Según el diseño", desc: "Cada diseño trae las suyas." },
  { id: "rectas", nombre: "Rectas", desc: "Casi sin redondeo." },
  { id: "suaves", nombre: "Suaves", desc: "Redondeo medio." },
  { id: "redondas", nombre: "Redondas", desc: "Cápsulas y esquinas amplias." },
];
export const TIPOGRAFIAS = [
  { id: "estilo", nombre: "Original" },
  { id: "roboto", nombre: "Roboto", pila: "'Roboto', system-ui, sans-serif", fuente: "Roboto:wght@400;500;700" },
  { id: "times", nombre: "Times", pila: "'Times New Roman', 'Tinos', serif", fuente: "Tinos:wght@400;700" },
  { id: "minecraft", nombre: "Minecraft", pila: "'Monocraft', monospace" },
  { id: "comic", nombre: "Cómic", pila: "'Comic Neue', 'Comic Sans MS', cursive", fuente: "Comic+Neue:wght@400;700" },
  { id: "maquina", nombre: "Máquina", pila: "'Courier Prime', 'Courier New', monospace", fuente: "Courier+Prime:wght@400;700" },
  { id: "fancy", nombre: "Fancy", pila: "'Dancing Script', cursive", fuente: "Dancing+Script:wght@400;500;600;700" },
  { id: "marcador", nombre: "Marcador", pila: "'Permanent Marker', cursive", fuente: "Permanent+Marker" },
];
const MAX_LOOKS_PROPIOS = 6;

const DEFECTOS = { estilo_grafico: "tarjetas", eg_densidad: "comoda", eg_esquinas: "estilo", eg_tipo: "estilo", eg_etiquetas: "badge", eg_enlaces: "estilo", eg_ancho: "normal", eg_colores: [], eg_looks: [] };
// Tonos para combinar: todos admiten texto blanco encima.
const COMBO = { rojo: "#DC2626", dorado: "#B45309", amarillo: "#A16207", verde: "#15803D", cyan: "#0E7490", azul: "#2563EB", indigo: "#4F46E5", morado: "#7C3AED", rosado: "#DB2777", gris: "#52525B" };
const MAX_COMBO = 3;
const ETIQUETAS = [{ id: "badge", nombre: "Con contorno", desc: "Etiquetas dentro de una forma" }, { id: "texto", nombre: "Solo texto", desc: "Sin contorno ni fondo" }];
const ENLACES = [{ id: "estilo", nombre: "Según el diseño", desc: "Cada diseño trae el suyo" }, { id: "flotante", nombre: "Flotante", desc: "Panel separado de los bordes" }, { id: "suelto", nombre: "Sin fondo", desc: "Solo los enlaces, sin caja" }, { id: "barra", nombre: "Barra", desc: "Columna completa pegada al borde" }];
const ANCHOS = [{ id: "normal", nombre: "Normal", desc: "Tarjetas de ancho cómodo" }, { id: "amplio", nombre: "Amplio", desc: "Aprovecha más pantalla" }, { id: "completo", nombre: "Completo", desc: "Todo el ancho disponible" }];
const IDS = ESTILOS_GRAFICOS.map((e) => e.id);
const fuentesCargadas = new Set();

function esDemo() { return new URLSearchParams(location.search).get("demo") === "1"; }
function porId(lista, id, defecto) { return lista.find((x) => x.id === id) ? id : defecto; }
// Valores vigentes de la persona, siempre saneados.
function leer(datos) {
  const c = datos?.configuracion || {};
  return {
    estilo: porId(ESTILOS_GRAFICOS, c.estilo_grafico, DEFECTOS.estilo_grafico),
    densidad: porId(DENSIDADES, c.eg_densidad, DEFECTOS.eg_densidad),
    esquinas: porId(ESQUINAS, c.eg_esquinas, DEFECTOS.eg_esquinas),
    tipo: porId(TIPOGRAFIAS, c.eg_tipo, DEFECTOS.eg_tipo),
    etiquetas: porId(ETIQUETAS, c.eg_etiquetas, "badge"),
    enlaces: porId(ENLACES, c.eg_enlaces, "estilo"),
    ancho: porId(ANCHOS, c.eg_ancho, "normal"),
    colores: [], // la combinación vive ahora en «Crear mi paleta»
    looks: (Array.isArray(c.eg_looks) ? c.eg_looks : []).filter((l) => l && typeof l.id === "string" && typeof l.nombre === "string").slice(0, MAX_LOOKS_PROPIOS),
  };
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

let puestos = {};

function pintar(v) {
  const r = document.documentElement;
  r.dataset.estiloGrafico = v.estilo;
  r.dataset.egVida = "suave";
  r.dataset.egDensidad = v.densidad;
  r.dataset.egEsquinas = v.esquinas;
  r.dataset.egTipo = v.tipo;
  const pila = TIPOGRAFIAS.find((t) => t.id === v.tipo)?.pila;
  ["--eg-letra", "--font-body", "--font-display"].forEach((n) => pila
    ? r.style.setProperty(n, pila)
    : r.style.removeProperty(n));
  r.dataset.egEtiquetas = v.etiquetas;
  r.dataset.egEnlaces = v.enlaces;
  r.dataset.egAncho = v.ancho;
  const [c1, c2 = c1, c3 = c2] = v.colores.map((x) => COMBO[x]);
  r.toggleAttribute("data-eg-combo", !!c1);
  const vars = c1 ? { "--accent-1": c1, "--accent-2": c2, "--eg-c3": c3, "--on-accent": "#ffffff",
    "--gradient-accent": `linear-gradient(100deg, ${c1}, ${c2}, ${c3})`,
    "--accent-1-10": `color-mix(in srgb, ${c1} 12%, transparent)`, "--accent-1-20": `color-mix(in srgb, ${c1} 28%, transparent)` } : {};
  // Solo se toca lo que puso la combinación: así no se borran los colores de «Mi paleta».
  Object.entries(puestos).forEach(([n, [mio, antes]]) => {
    if (r.style.getPropertyValue(n) !== mio) return;
    antes ? r.style.setProperty(n, antes) : r.style.removeProperty(n);
  });
  puestos = {};
  Object.entries(vars).forEach(([n, valor]) => {
    const antes = r.style.getPropertyValue(n);
    r.style.setProperty(n, valor);
    puestos[n] = [r.style.getPropertyValue(n), antes];
  });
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

function construirOpciones(cont, v, abierto) {
  const letras = `<div class="eg-bloque"><span class="form-label">Letra</span>
    <div class="eg-letras" role="radiogroup" aria-label="Letra">${TIPOGRAFIAS.map((t) => `
      <button type="button" class="eg-letra${t.id === v.tipo ? " active" : ""}" role="radio" aria-checked="${t.id === v.tipo}" data-eg-tipo="${t.id}">
        <b aria-hidden="true"${t.pila ? ` style="font-family:${t.pila}"` : ""}>Aa</b><span>${t.nombre}</span>
      </button>`).join("")}</div></div>`;
  const zonaLetra = document.getElementById("ajuste-eg-letra");
  if (zonaLetra) zonaLetra.innerHTML = letras;
  const grupo = (titulo, ayuda, cuerpo) => `<div class="eg-bloque"><span class="form-label">${titulo}</span><p class="muted ajuste-subtitulo">${ayuda}</p>${cuerpo}</div>`;
  const propios = v.looks.map((l) => `
    <span class="eg-look">
      <button type="button" class="eg-chip${lookCoincide(l, v) ? " active" : ""}" data-eg-look="${l.id}" title="Aplicar «${l.nombre}»"><span>${l.nombre}</span></button>
      <button type="button" class="eg-look-borrar" data-eg-look-borrar="${l.id}" aria-label="Borrar «${l.nombre}»" title="Borrar">✕</button>
    </span>`).join("");
  const guardar = v.looks.length < MAX_LOOKS_PROPIOS ? `
    <div class="eg-guardar-look"><input type="text" class="form-input" id="eg-look-nombre" name="eg-look-nombre-sin-autorrelleno" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" data-lpignore="true" data-1p-ignore data-form-type="other" maxlength="24" placeholder="Ponle un nombre" aria-label="Nombre de tu combinación">
      <button type="button" class="btn btn-secondary" data-eg-look-guardar>Guardar lo de arriba</button></div>` : `<p class="muted ajuste-subtitulo">Ya tienes ${MAX_LOOKS_PROPIOS}. Borra una para guardar otra.</p>`;
  cont.innerHTML = `
    <details class="eg-avanzado"${abierto ? " open" : ""}>
      <summary><span>Más ajustes</span><small>Espaciado, esquinas, ancho, enlaces y combinaciones guardadas</small></summary>
      <div class="eg-avanzado-cuerpo">
        <div class="eg-ajustes-col">
        ${grupo("Espaciado", "Cuánto aire hay entre las cosas.", ((i) => `<input type="range" class="eg-slider" min="0" max="4" step="1" value="${i}" aria-label="Espaciado" aria-valuetext="${DENSIDADES[i].nombre}">
          <div class="eg-slider-puntos" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><output class="eg-slider-nombre">${DENSIDADES[i].nombre}</output>`)(DENSIDADES.findIndex((d) => d.id === v.densidad)))}
        ${grupo("Esquinas", "Qué tan redondeados son botones y bloques.", chips("esquinas", ESQUINAS, v.esquinas))}
        ${grupo("Ancho del contenido", "Qué tanto se extienden las tarjetas en computador.", chips("ancho", ANCHOS, v.ancho))}
        ${grupo("Enlaces rápidos", "Cómo se ve el panel de la derecha.", chips("enlaces", ENLACES, v.enlaces))}
        ${grupo("Etiquetas", "Estados como «Todo sincronizado» y el botón «Salir».", chips("etiquetas", ETIQUETAS, v.etiquetas))}
        </div>
        <div class="eg-guardadas">
        ${grupo("Mis combinaciones", "Guarda tus ajustes de arriba con un nombre para volver a ellos cuando quieras.", (propios ? `<div class="eg-chips">${propios}</div>` : "") + guardar)}
        </div>
        <button type="button" class="btn btn-secondary eg-reset" data-eg-reset>Volver al diseño original</button>
      </div>
    </details>`;
}

const CAMPOS_LOOK = ["estilo", "densidad", "esquinas", "tipo", "etiquetas", "enlaces", "ancho", "colores"];
const CLAVE_CFG = { estilo: "estilo_grafico", densidad: "eg_densidad", esquinas: "eg_esquinas", tipo: "eg_tipo", etiquetas: "eg_etiquetas", enlaces: "eg_enlaces", ancho: "eg_ancho", colores: "eg_colores" };
// Un look completo → claves de configuración (lo que no define, vuelve a su valor por defecto).
function cfgDeLook(l) {
  const base = DEFECTOS;
  const out = {};
  CAMPOS_LOOK.forEach((k) => { out[CLAVE_CFG[k]] = l[k] !== undefined ? (Array.isArray(l[k]) ? l[k].slice() : l[k]) : base[CLAVE_CFG[k]]; });
  return out;
}
function lookCoincide(l, v) {
  return ["estilo", "densidad"].every((k) => l[k] === v[k]) && (l.esquinas ?? "estilo") === v.esquinas && (l.tipo ?? "estilo") === v.tipo && (l.etiquetas ?? "badge") === v.etiquetas && (l.enlaces ?? "estilo") === v.enlaces && (l.ancho ?? "normal") === v.ancho && String(l.colores ?? []) === String(v.colores);
}

export function inicializarEstiloGraficoAjustes() {
  const cont = document.getElementById("ajuste-estilo-grafico-mosaicos");
  const opc = document.getElementById("ajuste-eg-opciones");
  if (!cont || !estado.datos?.configuracion) return;
  let v = leer(estado.datos);
  const refrescar = () => {
    const abierto = !!opc?.querySelector("details.eg-avanzado[open]");
    construirMosaicos(cont, v.estilo); if (opc) construirOpciones(opc, v, abierto); pintar(v);
  };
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
  document.getElementById("ajuste-eg-letra")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-eg-tipo]");
    if (!b) return;
    guardar({ eg_tipo: b.dataset.egTipo });
    refrescar();
  });
  if (!opc) return;
  // Slider de espaciado: se ve mientras se mueve y se guarda al soltar.
  opc.addEventListener("input", (ev) => {
    if (!ev.target.matches(".eg-slider")) return;
    const d = DENSIDADES[Number(ev.target.value)];
    document.documentElement.dataset.egDensidad = d.id;
    opc.querySelector(".eg-slider-nombre").textContent = d.nombre;
    ev.target.setAttribute("aria-valuetext", d.nombre);
  });
  opc.addEventListener("change", (ev) => {
    if (ev.target.matches(".eg-slider")) guardar({ eg_densidad: DENSIDADES[Number(ev.target.value)].id });
  });
  opc.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.egDensidad) guardar({ eg_densidad: b.dataset.egDensidad });
    else if (b.dataset.egEsquinas) guardar({ eg_esquinas: b.dataset.egEsquinas });
    else if (b.dataset.egAncho) guardar({ eg_ancho: b.dataset.egAncho });
    else if (b.dataset.egEnlaces) guardar({ eg_enlaces: b.dataset.egEnlaces });
    else if (b.dataset.egEtiquetas) guardar({ eg_etiquetas: b.dataset.egEtiquetas });
    else if (b.dataset.egTipo) guardar({ eg_tipo: b.dataset.egTipo });
    else if (b.dataset.egLook) {
      const l = v.looks.find((x) => x.id === b.dataset.egLook);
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
    else if (b.hasAttribute("data-eg-reset")) guardar({ ...DEFECTOS, eg_looks: v.looks });
    else return;
    refrescar();
  });
  TIPOGRAFIAS.forEach((t) => cargarFuente(t.id, TIPOGRAFIAS));
}
