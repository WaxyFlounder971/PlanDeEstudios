/* =========================================================================
   ESTILO GRÁFICO — Ajustes > Personalizar > Estilo gráfico
   -------------------------------------------------------------------------
   Tres identidades visuales seleccionables. NO reemplazan paletas ni modo
   claro/oscuro: viven en una capa aparte (atributo data-estilo-grafico en
   <html>) y su CSS está en css/estilos-graficos.css, construido sobre
   variables semánticas (--color-primary, --color-surface, ...), así que
   cambiar la paleta de un estilo es tocar esas variables y nada más.

     · "tarjetas"   → el diseño de siempre (vidrio + degradados). Sin CSS extra.
     · "pop"        → «Pop Vibrante»: Space Grotesk, bloques de color sólido.
     · "editorial"  → «Tinta y Papel»: tipografía de revista, papel y tinta.

   ⚠️ Fase de prueba: por ahora los estilos nuevos SOLO restilan la sección
   Configuración (selectores acotados a #seccion-configuracion en el CSS).
   El resto de la app sigue igual hasta que se adapte sección por sección.

   El valor se guarda en estado.datos.configuracion.estilo_grafico y
   sincroniza como estilo_iconos_nav (sellarTimestamp + cambio pendiente).
   Sin valor guardado o con un valor desconocido = "tarjetas".
   ========================================================================= */

export const ESTILO_GRAFICO_DEFECTO = "tarjetas";

export const ESTILOS_GRAFICOS = [
  {
    id: "tarjetas",
    nombre: "Tarjetas",
    descripcion: "El diseño de siempre: vidrio, degradados y tu paleta.",
  },
  {
    id: "pop",
    nombre: "Pop Vibrante",
    descripcion: "Bloques de color, letra geométrica y mucho contraste.",
  },
  {
    id: "editorial",
    nombre: "Tinta y Papel",
    descripcion: "Tipografía de revista, aire y líneas finas.",
  },
];

const IDS_VALIDOS = ESTILOS_GRAFICOS.map((e) => e.id);

// Fuentes de los estilos nuevos: se piden solo cuando hacen falta (al abrir
// Ajustes, para que los mosaicos se vean con su letra real, o al aplicar un
// estilo distinto de «Tarjetas»). La demo no pide recursos a terceros
// (misma regla que el <script> de fuentes de index.html): ahí se usan las
// fuentes de respaldo declaradas en el CSS.
const URL_FUENTES_ESTILOS =
  "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..600&display=swap";
const ID_LINK_FUENTES = "fuentes-estilos-graficos";

export function cargarFuentesEstilosGraficos() {
  if (document.getElementById(ID_LINK_FUENTES)) return;
  if (new URLSearchParams(location.search).get("demo") === "1") return;
  const link = document.createElement("link");
  link.id = ID_LINK_FUENTES;
  link.rel = "stylesheet";
  link.href = URL_FUENTES_ESTILOS;
  document.head.appendChild(link);
}

export function normalizarEstiloGrafico(valor) {
  return IDS_VALIDOS.includes(valor) ? valor : ESTILO_GRAFICO_DEFECTO;
}

/** Solo pone el atributo en <html>; todo lo visual sale del CSS, así que
 *  cambiar de estilo no recarga ni re-renderiza nada. */
export function aplicarEstiloGrafico(datos) {
  const estilo = normalizarEstiloGrafico(datos?.configuracion?.estilo_grafico);
  document.documentElement.dataset.estiloGrafico = estilo;
  if (estilo !== ESTILO_GRAFICO_DEFECTO) cargarFuentesEstilosGraficos();
  return estilo;
}

/* ---------------------------- Mosaicos ---------------------------------
   Cada mosaico es un botón (role="radio") a todo el ancho de la tarjeta con
   una mini-interfaz dibujada en el propio estilo. Los colores de la vista
   previa son fijos (muestran el estilo, no el tema actual). */

function crearPreview(id) {
  const prev = document.createElement("span");
  prev.className = `eg-preview eg-preview--${id}`;
  prev.setAttribute("aria-hidden", "true");
  if (id === "tarjetas") {
    prev.innerHTML = `
      <span class="egp-glow"></span>
      <span class="egp-tarjeta">
        <span class="egp-linea egp-linea--corta"></span>
        <span class="egp-pills"><span class="egp-pill egp-pill--on"></span><span class="egp-pill"></span><span class="egp-pill"></span></span>
        <span class="egp-fila"><span class="egp-linea"></span><span class="egp-switch"><span></span></span></span>
      </span>
      <span class="egp-tarjeta egp-tarjeta--atras"></span>`;
  } else if (id === "pop") {
    prev.innerHTML = `
      <span class="egp-bloque egp-bloque--negro">
        <span class="egp-num">9.4</span>
        <span class="egp-etq">Promedio</span>
      </span>
      <span class="egp-col">
        <span class="egp-bloque egp-bloque--amarillo"><span class="egp-etq">Semestre</span><span class="egp-num egp-num--chico">III</span></span>
        <span class="egp-bloque egp-bloque--rosa"><span class="egp-chip">Hoy</span><span class="egp-chip egp-chip--blanco">3 clases</span></span>
      </span>`;
  } else {
    prev.innerHTML = `
      <span class="egp-cabecera"><span>Nº 03</span><span>Ajustes</span></span>
      <span class="egp-titular">El semestre,<br><em>en limpio.</em></span>
      <span class="egp-columnas"><span></span><span></span><span></span></span>`;
  }
  return prev;
}

/**
 * Dibuja los mosaicos dentro de `contenedor`.
 * @param {HTMLElement} contenedor
 * @param {{ actual: string, alElegir: (id: string) => void }} opciones
 */
export function renderizarSelectorEstiloGrafico(contenedor, { actual, alElegir }) {
  if (!contenedor) return;
  const elegido = normalizarEstiloGrafico(actual);
  // Los mosaicos usan la letra real de cada estilo.
  cargarFuentesEstilosGraficos();
  const teniaFoco = contenedor.contains(document.activeElement);
  contenedor.innerHTML = "";
  ESTILOS_GRAFICOS.forEach((estilo) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `eg-mosaico eg-mosaico--${estilo.id}` + (estilo.id === elegido ? " seleccionado" : "");
    btn.dataset.estiloGrafico = estilo.id;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", estilo.id === elegido ? "true" : "false");
    btn.tabIndex = estilo.id === elegido ? 0 : -1;

    btn.appendChild(crearPreview(estilo.id));

    const pie = document.createElement("span");
    pie.className = "eg-pie";
    const textos = document.createElement("span");
    textos.className = "eg-textos";
    const nombre = document.createElement("span");
    nombre.className = "eg-nombre";
    nombre.textContent = estilo.nombre;
    const desc = document.createElement("span");
    desc.className = "eg-desc";
    desc.textContent = estilo.descripcion;
    textos.append(nombre, desc);
    const marca = document.createElement("span");
    marca.className = "eg-marca";
    marca.textContent = estilo.id === elegido ? "En uso" : "Usar";
    pie.append(textos, marca);
    btn.appendChild(pie);

    btn.addEventListener("click", () => {
      if (btn.classList.contains("seleccionado")) return;
      alElegir(estilo.id);
    });
    contenedor.appendChild(btn);
  });

  if (teniaFoco) contenedor.querySelector(".eg-mosaico.seleccionado")?.focus();

  // Navegación con flechas, como un radiogroup nativo.
  if (!contenedor.dataset.listenerTeclasEg) {
    contenedor.dataset.listenerTeclasEg = "1";
    contenedor.addEventListener("keydown", (ev) => {
      if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(ev.key)) return;
      const botones = [...contenedor.querySelectorAll(".eg-mosaico")];
      const i = botones.indexOf(document.activeElement);
      if (i < 0) return;
      ev.preventDefault();
      const paso = ev.key === "ArrowDown" || ev.key === "ArrowRight" ? 1 : -1;
      const destino = botones[(i + paso + botones.length) % botones.length];
      destino.focus();
      destino.click();
    });
  }
}
