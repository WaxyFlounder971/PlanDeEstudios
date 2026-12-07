/* =========================================================================
   ESTILO GRÁFICO — selector de Configuración > Personalizar
   -------------------------------------------------------------------------
   Cambia SOLO la forma de la interfaz (tarjetas, tipografía, controles,
   separadores). Los colores siguen saliendo de la paleta y el modo que la
   persona ya eligió: este módulo no define ni toca ningún color.

   Cómo funciona: pone data-estilo-grafico en <html> y el CSS de
   css/estilos-graficos.css hace el resto. El valor se guarda en
   configuracion.estilo_grafico (se sincroniza como "Iconos del menú").
   Hoy el estilo solo se ve en Configuración; el resto de la app se irá
   sumando en el mismo CSS, sin tocar este archivo.
   ========================================================================= */

import { estado } from "../core/storage/storage.js";
import { sellarTimestamp } from "../core/schema.js";
import { marcarCambioPendiente } from "../core/storage/storage-sync.js";

export const ESTILOS_GRAFICOS = [
  { id: "tarjetas", nombre: "Tarjetas", descripcion: "Paneles con relieve, el diseño de siempre.", fuente: null },
  { id: "orbita", nombre: "Órbita", descripcion: "Sin cajas: formas redondas y letra geométrica.", fuente: "Space+Grotesk:wght@400;500;600;700" },
  { id: "gaceta", nombre: "Gaceta", descripcion: "Editorial y ordenado: bloques sólidos, títulos firmes.", fuente: "Archivo:wght@500;600;700&family=Source+Sans+3:wght@400;500;600" },
  { id: "plano", nombre: "Plano", descripcion: "Sin cajas ni rellenos: color plano y esquinas rectas.", fuente: null },
];

const IDS = ESTILOS_GRAFICOS.map((e) => e.id);
const fuentesCargadas = new Set();

function esDemo() {
  return new URLSearchParams(location.search).get("demo") === "1";
}

// Pide la fuente del estilo solo cuando hace falta. En la demo no se pide
// nada a terceros (queda la fuente de respaldo del CSS).
function cargarFuente(id) {
  const estilo = ESTILOS_GRAFICOS.find((e) => e.id === id);
  if (!estilo?.fuente || fuentesCargadas.has(id) || esDemo()) return;
  fuentesCargadas.add(id);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${estilo.fuente}&display=swap`;
  document.head.appendChild(link);
}

export function aplicarEstiloGrafico(datos) {
  const elegido = datos?.configuracion?.estilo_grafico;
  const id = IDS.includes(elegido) ? elegido : "tarjetas";
  document.documentElement.dataset.estiloGrafico = id;
  cargarFuente(id);
}

// Mini pantalla de Ajustes dibujada con las mismas clases del estilo, para
// que la vista previa sea fiel y use los colores de la paleta actual.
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

export function inicializarEstiloGraficoAjustes() {
  const cont = document.getElementById("ajuste-estilo-grafico-mosaicos");
  if (!cont || !estado.datos?.configuracion) return;
  const guardado = estado.datos.configuracion.estilo_grafico;
  const actual = IDS.includes(guardado) ? guardado : "tarjetas";
  // Ajustes se vuelve a pintar cada vez que se abre: sin duplicar listeners.
  construirMosaicos(cont, actual);
  document.documentElement.dataset.estiloGrafico = actual;
  cargarFuente(actual);
  // Las vistas previas de los otros estilos necesitan su fuente para verse bien.
  IDS.forEach(cargarFuente);
  if (cont.dataset.listenerEstiloGrafico) return;
  cont.dataset.listenerEstiloGrafico = "1";
  cont.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-estilo-grafico]");
    if (!btn || !estado.datos?.configuracion) return;
    const nuevo = btn.dataset.estiloGrafico;
    if (!IDS.includes(nuevo)) return;
    // Escribir siempre sobre el objeto vigente (una sincronización lo puede reemplazar).
    estado.datos.configuracion.estilo_grafico = nuevo;
    document.documentElement.dataset.estiloGrafico = nuevo;
    cargarFuente(nuevo);
    cont.querySelectorAll("[data-estilo-grafico]").forEach((otro) => {
      const activo = otro === btn;
      otro.classList.toggle("active", activo);
      otro.setAttribute("aria-checked", String(activo));
    });
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
  });
}
