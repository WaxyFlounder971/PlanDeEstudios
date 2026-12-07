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
];

export const DENSIDADES = [
  { id: "comoda", nombre: "Cómoda", desc: "Más aire y zonas táctiles grandes." },
  { id: "compacta", nombre: "Compacta", desc: "Más contenido por pantalla." },
];

export const ESQUINAS = [
  { id: "estilo", nombre: "Según el diseño", desc: "Cada diseño trae las suyas." },
  { id: "rectas", nombre: "Rectas", desc: "Casi sin redondeo." },
  { id: "suaves", nombre: "Suaves", desc: "Redondeo medio." },
  { id: "redondas", nombre: "Redondas", desc: "Cápsulas y esquinas amplias." },
];
export const TIPOGRAFIAS = [
  { id: "estilo", nombre: "Del diseño" },
  { id: "app", nombre: "Clásica", familia: "Inter" },
  { id: "geometrica", nombre: "Geométrica", familia: "Space Grotesk", fuente: "Space+Grotesk:wght@400;500;600;700" },
  { id: "editorial", nombre: "Editorial", familia: "Source Sans 3", fuente: "Source+Sans+3:wght@400;500;600;700" },
  { id: "amable", nombre: "Amable", familia: "Nunito", fuente: "Nunito:wght@400;500;600;700" },
  { id: "redonda", nombre: "Redonda", familia: "Quicksand", fuente: "Quicksand:wght@400;500;600;700" },
  { id: "popular", nombre: "Moderna", familia: "Poppins", fuente: "Poppins:wght@400;500;600;700" },
  { id: "elegante", nombre: "Elegante", familia: "Outfit", fuente: "Outfit:wght@400;500;600;700" },
  { id: "lectura", nombre: "Lectura fácil", familia: "Lexend", fuente: "Lexend:wght@400;500;600;700" },
  { id: "fresca", nombre: "Fresca", familia: "Plus Jakarta Sans", fuente: "Plus+Jakarta+Sans:wght@400;500;600;700" },
  { id: "libro", nombre: "De libro", familia: "Lora", fuente: "Lora:wght@400;500;600;700" },
  { id: "revista", nombre: "Revista", familia: "Fraunces", fuente: "Fraunces:wght@400;500;600;700" },
];
const MAX_LOOKS_PROPIOS = 6;

const DEFECTOS = { estilo_grafico: "tarjetas", eg_densidad: "comoda", eg_esquinas: "estilo", eg_tipo: "estilo", eg_looks: [] };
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

function pintar(v) {
  const r = document.documentElement;
  r.dataset.estiloGrafico = v.estilo;
  r.dataset.egVida = "suave";
  r.dataset.egDensidad = v.densidad;
  r.dataset.egEsquinas = v.esquinas;
  r.dataset.egTipo = v.tipo;
  const familia = TIPOGRAFIAS.find((t) => t.id === v.tipo)?.familia;
  ["--eg-letra", "--font-body", "--font-display"].forEach((n) => familia
    ? r.style.setProperty(n, `"${familia}", system-ui, sans-serif`)
    : r.style.removeProperty(n));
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
        <b aria-hidden="true"${t.familia ? ` style="font-family:'${t.familia}',system-ui"` : ""}>Aa</b><span>${t.nombre}</span>
      </button>`).join("")}</div></div>`;
  // «Tarjetas» solo admite cambiar la letra.
  if (v.estilo === "tarjetas") { cont.innerHTML = letras; return; }
  const grupo = (titulo, ayuda, cuerpo) => `<div class="eg-bloque"><span class="form-label">${titulo}</span><p class="muted ajuste-subtitulo">${ayuda}</p>${cuerpo}</div>`;
  const propios = v.looks.map((l) => `
    <span class="eg-look">
      <button type="button" class="eg-chip${lookCoincide(l, v) ? " active" : ""}" data-eg-look="${l.id}" title="Aplicar «${l.nombre}»"><span>${l.nombre}</span></button>
      <button type="button" class="eg-look-borrar" data-eg-look-borrar="${l.id}" aria-label="Borrar «${l.nombre}»" title="Borrar">✕</button>
    </span>`).join("");
  const guardar = v.looks.length < MAX_LOOKS_PROPIOS ? `
    <div class="eg-guardar-look"><input type="text" class="form-input" id="eg-look-nombre" maxlength="24" placeholder="Ponle un nombre" aria-label="Nombre de tu combinación">
      <button type="button" class="btn btn-secondary" data-eg-look-guardar>Guardar lo de arriba</button></div>` : `<p class="muted ajuste-subtitulo">Ya tienes ${MAX_LOOKS_PROPIOS}. Borra una para guardar otra.</p>`;
  cont.innerHTML = `${letras}
    <details class="eg-avanzado"${abierto ? " open" : ""}>
      <summary><span>Más ajustes</span><small>Espaciado, esquinas y combinaciones guardadas</small></summary>
      <div class="eg-avanzado-cuerpo">
        ${grupo("Espaciado", "Cuánto aire hay entre las cosas.", chips("densidad", DENSIDADES, v.densidad))}
        ${grupo("Esquinas", "Qué tan redondeados son botones y bloques.", chips("esquinas", ESQUINAS, v.esquinas))}
        ${grupo("Mis combinaciones", "Guarda tus ajustes de arriba con un nombre para volver a ellos cuando quieras.", (propios ? `<div class="eg-chips">${propios}</div>` : "") + guardar)}
        <button type="button" class="btn btn-secondary eg-reset" data-eg-reset>Volver al diseño original</button>
      </div>
    </details>`;
}

const CAMPOS_LOOK = ["estilo", "densidad", "esquinas", "tipo"];
const CLAVE_CFG = { estilo: "estilo_grafico", densidad: "eg_densidad", esquinas: "eg_esquinas", tipo: "eg_tipo" };
// Un look completo → claves de configuración (lo que no define, vuelve a su valor por defecto).
function cfgDeLook(l) {
  const base = DEFECTOS;
  const out = {};
  CAMPOS_LOOK.forEach((k) => { out[CLAVE_CFG[k]] = l[k] !== undefined ? (Array.isArray(l[k]) ? l[k].slice() : l[k]) : base[CLAVE_CFG[k]]; });
  return out;
}
function lookCoincide(l, v) {
  return ["estilo", "densidad"].every((k) => l[k] === v[k]) && (l.esquinas ?? "estilo") === v.esquinas && (l.tipo ?? "estilo") === v.tipo;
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
  if (!opc) return;
  opc.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.egDensidad) guardar({ eg_densidad: b.dataset.egDensidad });
    else if (b.dataset.egEsquinas) guardar({ eg_esquinas: b.dataset.egEsquinas });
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
