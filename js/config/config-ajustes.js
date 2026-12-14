/* =========================================================================
   CONFIGURACIÓN — AJUSTES GENERALES
   Paletas, modo claro/oscuro, escala de notas, nota de aprobación por
   plan/universidad, formato de texto.
   ========================================================================= */

import { ESCALAS_DISPONIBLES, FRECUENCIAS_BACKUP_DRIVE, MONEDAS_DISPONIBLES, OFFSETS_RECORDATORIO_AGENDA, PALETAS_DISPONIBLES, calcularObjetivoPasarRaspando, crearBackupDriveDefault, migrarDatosAntiguos, obtenerEscalaPorId, migrarNotasAsignacionesEscalaPlan, sellarTimestamp } from "../core/schema.js";
import { actualizarIndicadorSync, forzarBackupManual, marcarCambioPendiente } from "../core/storage/storage-sync.js";
import { estado } from "../core/storage/storage.js";
import { borrarDatosCuentaApp } from "../core/eliminar-cuenta-app.js";
import { copiarPromptConAviso } from "../core/clipboard.js";
import { aplicarFormatoTexto, obtenerIniciales } from "../core/utils.js";
import { inicializarEstiloGraficoAjustes } from "../ui/estilo-grafico.js";
import { obtenerFotoPerfil, elegirYGuardarFotoPerfil, guardarFotoPersonalizada } from "../core/foto-perfil.js";
import { aplicarLogoApp, inicializarSelectorLogo } from "../core/marca.js";
import { coloresDePaletaActual, coloresIntroEfectivos, espejarColoresIntroLocal, espejarIntroAperturaLocal, introAperturaActivada, modoColoresIntro, verAnimacionIntro } from "../core/intro-apertura.js";
import { obtenerIdiomaActual, traducirTextoInterfaz } from "../core/i18n.js";
import { renderizarMarkdownSimple } from "../core/onboarding.js";
import { renderizarModulosFinanzasAjustes } from "../finanzas/finanzas-modulos-ui.js";
import { renderizarPlanEstudios } from "../plan/plan-vista-lista.js";
import { abrirConfirmacion, construirPillSwitchBinario, mostrarToast } from "../ui/componentes.js";
import { COLORES_PREVIEW_PALETA, FONDO_PREVIEW_AZUCARADO, TEXTO_PREVIEW_PALETA, aplicarPaleta, obtenerModoDisenoLocal, obtenerModoTemaLocal, guardarModoTemaLocal, guardarModoDisenoLocal } from "../ui/tema.js";
import { iniciarFlujoPaletaPersonalizada } from "../ui/paleta-personalizada.js";
import { crearIconoSeccion } from "../ui/icono-seccion.js";
import { fijarMenuLateralNoContraer, menuLateralNoContraer } from "../ui/layout-lateral.js";
import { obtenerSemestresOrdenCronologico } from "../semestres/semestres.js";
import {
  eliminarAdjuntosDeCronogramaDeSemestre,
  eliminarAdjuntosDeEventosSueltos,
  eliminarAdjuntosDeSemestre,
  eliminarAdjuntosDeTareasDeSemestre,
  hayAdjuntosGuardados,
} from "../core/storage/storage-adjuntos.js";
// Ajustes usa Google Calendar para los recordatorios vigentes. El módulo
// antiguo de Web Push no forma parte del flujo activo.
import {
  activarSincronizacionCalendario,
  desactivarSincronizacionCalendario,
  sincronizacionCalendarActiva,
  sincronizarResumenDiario,
} from "../core/notificaciones-calendario.js";

/* ------------------------------ Ajustes ------------------------------ */

function inicializarTamanoTextoAjustes() {
  const cont = document.getElementById("ajuste-tamano-texto");
  if (!cont || !estado.datos?.configuracion) return;
  const valores = ["pequeno", "mediano", "grande", "muy-grande", "enorme"];
  const actual = valores.includes(estado.datos.configuracion.tamano_texto) ? estado.datos.configuracion.tamano_texto : "mediano";
  document.documentElement.dataset.textSize = actual;
  cont.querySelectorAll("[data-tamano-texto]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tamanoTexto === actual);
    if (btn.dataset.listenerTamanoTexto) return;
    btn.dataset.listenerTamanoTexto = "1";
    btn.addEventListener("click", () => {
      const nuevo = btn.dataset.tamanoTexto;
      if (!valores.includes(nuevo)) return;
      // `estado.datos` puede ser reemplazado por una sincronización mientras
      // Ajustes permanece abierto; siempre escribir sobre el objeto vigente.
      estado.datos.configuracion.tamano_texto = nuevo;
      document.documentElement.dataset.textSize = nuevo;
      cont.querySelectorAll("[data-tamano-texto]").forEach((otro) => otro.classList.toggle("active", otro === btn));
      marcarCambioPendiente();
    });
  });
}

function inicializarIconosNavAjustes() {
  const cont = document.getElementById("ajuste-iconos-nav");
  if (!cont || !estado.datos?.configuracion) return;
  const valores = ["fijo", "logo", "paleta"];
  const actual = valores.includes(estado.datos.configuracion.estilo_iconos_nav) ? estado.datos.configuracion.estilo_iconos_nav : "fijo";
  document.documentElement.dataset.iconosNav = actual;
  cont.querySelectorAll("[data-iconos-nav]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.iconosNav === actual);
    if (btn.dataset.listenerIconosNav) return;
    btn.dataset.listenerIconosNav = "1";
    btn.addEventListener("click", () => {
      const nuevo = btn.dataset.iconosNav;
      if (!valores.includes(nuevo)) return;
      // Igual que el tamaño de letra: escribir siempre sobre el objeto vigente.
      estado.datos.configuracion.estilo_iconos_nav = nuevo;
      document.documentElement.dataset.iconosNav = nuevo;
      cont.querySelectorAll("[data-iconos-nav]").forEach((otro) => otro.classList.toggle("active", otro === btn));
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
    });
  });
}

function inicializarBorradoCuentaApp() {
  const btn = document.getElementById("btn-borrar-cuenta-app");
  if (!btn || btn.dataset.inicializado === "1") return;
  btn.dataset.inicializado = "1";
  btn.addEventListener("click", abrirConfirmacionBorradoCuentaApp);
}

function abrirConfirmacionBorradoCuentaApp() {
  document.getElementById("modal-borrar-cuenta-app")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "modal-borrar-cuenta-app";
  overlay.className = "modal-overlay";
  overlay.style.zIndex = "900";
  const caja = document.createElement("div");
  caja.className = "glass-card modal-card stack";
  caja.style.cssText = "width:min(100%,440px); gap:14px;";
  caja.innerHTML = `
    <h2 style="margin:0;">Borrar todos los datos de la app</h2>
    <p class="muted" style="margin:0;">Se borrarán tus datos, archivos y calendario de App Académica, y se retirará tu participación de tus competencias. Si creaste una competencia con otras personas, su administración se transferirá a otro miembro. Tu cuenta Google, otros archivos y las competencias de los demás no se borran. Esta acción no se puede deshacer.</p>
    <label class="stack" style="gap:6px;">
      <span class="form-label">Escribe exactamente: <strong>BORRAR MI CUENTA</strong></span>
      <input id="confirmar-borrar-cuenta-app-texto" class="form-input" type="text" autocomplete="off" spellcheck="false">
    </label>
    <p id="confirmar-borrar-cuenta-app-error" class="muted oculto" style="margin:0; color:var(--color-danger,#ef4444);"></p>
    <div class="row" style="gap:10px;">
      <button type="button" id="confirmar-borrar-cuenta-app-cancelar" class="btn btn-secondary" style="flex:1;">Cancelar</button>
      <button type="button" id="confirmar-borrar-cuenta-app-final" class="btn btn-secondary" style="flex:1;" disabled>Borrar definitivamente</button>
    </div>`;
  overlay.appendChild(caja);
  document.body.appendChild(overlay);
  const input = caja.querySelector("#confirmar-borrar-cuenta-app-texto");
  const final = caja.querySelector("#confirmar-borrar-cuenta-app-final");
  const btnCancelar = caja.querySelector("#confirmar-borrar-cuenta-app-cancelar");
  const cancelar = () => overlay.remove();
  btnCancelar.addEventListener("click", cancelar);
  overlay.addEventListener("click", (ev) => { if (ev.target === overlay) cancelar(); });
  input.addEventListener("input", () => { final.disabled = input.value !== "BORRAR MI CUENTA"; });
  input.addEventListener("keydown", (ev) => { if (ev.key === "Enter") ev.preventDefault(); });
  final.addEventListener("click", async () => {
    if (input.value !== "BORRAR MI CUENTA") return;
    final.disabled = true;
    btnCancelar.disabled = true;
    final.textContent = "Borrando…";
    try {
      await borrarDatosCuentaApp();
    } catch (error) {
      console.error("No se pudo completar el borrado de cuenta:", error);
      const msg = caja.querySelector("#confirmar-borrar-cuenta-app-error");
      msg.textContent = error?.message || "No se pudo borrar todo. No cerré tu sesión para que puedas volver a intentarlo.";
      msg.classList.remove("oculto");
      final.disabled = false;
      btnCancelar.disabled = false;
      final.textContent = "Borrar definitivamente";
    }
  });
  input.focus();
}

/**
 * Asistente IA (Gemini), revisado 2026-08-22: clave de API propia del
 * usuario (nunca compartida ni tocada por Wagner) guardada en
 * estado.datos.configuracion.gemini_api_key — mismo nivel de confianza y
 * mismo mecanismo de sync que cualquier otro campo de configuracion
 * (sellarTimestamp + marcarCambioPendiente). Al guardar/borrar, llama a
 * window.aplicarVisibilidadBotonAsistente() (expuesta por main.js, mismo
 * patrón sin-import-circular que aplicarVisibilidadNavegacion) para
 * recalcular el gate de existencia del botón "Asistente" del nav.
 *
 * Ese gate es solo de EXISTENCIA, no de preferencia: "asistente" es una
 * sección togglable/reordenable más (ver SECCIONES_TOGGLEABLES arriba), así
 * que el usuario puede ocultarla o moverla desde Ajustes > Navegación con
 * total libertad, igual que Agenda/Horario/etc. Sin clave guardada, esa
 * sección directamente no existe todavía (ni el botón del nav ni su fila en
 * Ajustes > Navegación aparecen), pero su preferencia guardada de
 * orden/visibilidad no se toca: en cuanto vuelva a haber clave, reaparece
 * tal como estaba.
 *
 * Se llama una sola vez desde renderizarAjustes() (idempotente: usa
 * .onclick, no addEventListener, así que puede re-llamarse en cada render
 * de Ajustes sin duplicar handlers) — mismo patrón que el switch de
 * notificaciones push más abajo.
 */
function inicializarAsistenteAjustes() {
  const inputKey = document.getElementById("input-gemini-key");
  const errorKey = document.getElementById("error-gemini-key");
  const bloqueVacio = document.getElementById("bloque-gemini-key-vacio");
  const bloqueGuardada = document.getElementById("bloque-gemini-key-guardada");
  const textoGuardada = document.getElementById("texto-gemini-key-guardada");
  if (!inputKey || !bloqueVacio || !bloqueGuardada) return;

  const claveActual = estado.datos.configuracion.gemini_api_key || "";

  if (claveActual) {
    bloqueVacio.classList.add("oculto");
    bloqueGuardada.classList.remove("oculto");
    // Máscara: solo se muestran los últimos 4 caracteres — suficiente para
    // que el usuario reconozca "sí, esta es la mía" sin exponer la clave
    // completa en pantalla (ej. alguien mirando de reojo/screenshare).
    const ultimos4 = claveActual.slice(-4);
    textoGuardada.textContent = "•".repeat(8) + ultimos4;
  } else {
    bloqueVacio.classList.remove("oculto");
    bloqueGuardada.classList.add("oculto");
    inputKey.value = "";
  }
  errorKey.classList.add("oculto");

  document.getElementById("btn-guardar-gemini-key").onclick = () => {
    const valor = inputKey.value.trim();
    if (!valor) {
      errorKey.textContent = "Pegá una clave antes de guardar.";
      errorKey.classList.remove("oculto");
      return;
    }
    estado.datos.configuracion.gemini_api_key = valor;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
    window.aplicarVisibilidadBotonAsistente?.();
    mostrarToast("✓ Clave de Gemini guardada");
    renderizarAjustes();
  };

  document.getElementById("btn-reemplazar-gemini-key").onclick = () => {
    // No se prellena la clave vieja en el input: "Reemplazar" es un alta
    // nueva a propósito, exige pegar la clave completa de nuevo — evita
    // guardar sin querer una clave a medio editar si el usuario solo quería
    // ver qué había.
    bloqueGuardada.classList.add("oculto");
    bloqueVacio.classList.remove("oculto");
    inputKey.value = "";
    inputKey.focus();
  };

  document.getElementById("btn-borrar-gemini-key").onclick = () => {
    abrirConfirmacion({
      titulo: "¿Borrar la clave de Gemini?",
      mensaje: "El botón \"Asistente\" va a desaparecer del menú hasta que guardes una clave nueva.",
      textoConfirmar: "Borrar",
      claseConfirmar: "btn-danger",
      onConfirmar: () => {
        delete estado.datos.configuracion.gemini_api_key;
        sellarTimestamp(estado.datos.configuracion);
        marcarCambioPendiente();
        window.aplicarVisibilidadBotonAsistente?.();
        mostrarToast("Clave de Gemini borrada");
        renderizarAjustes();
      },
    });
  };
}

/**
 * Captura por voz (Atajo de Siri), 2026-08-23: switch opt-in en Ajustes
 * (default apagado — ver crearDatosUsuarioNuevo/migrarDatosAntiguos en
 * schema.js, configuracion.bandeja_voz). Al activar por PRIMERA vez
 * (id_bandeja todavía null) se genera un UUID local con
 * crypto.randomUUID() — mismo mecanismo que obtenerDispositivoId
 * (schema.js), pero este SÍ se sella y sincroniza por Drive como
 * cualquier otro campo de configuracion: a diferencia del id de
 * dispositivo (puramente local, distinto por aparato), todos los
 * dispositivos del usuario deben terminar viendo el MISMO id_bandeja, o
 * el Atajo de un iPhone nuevo no encontraría el buzón de siempre.
 *
 * id_bandeja se conserva aunque se apague el switch después — desactivar
 * solo oculta el bloque de "Copiar" en la UI, no borra la dirección, así
 * reactivar más adelante reusa el mismo buzón en vez de generar uno nuevo
 * y dejar huérfano lo que hubiera quedado pendiente con el viejo.
 *
 * Usa el mismo antirrebote que el resto de switches simples de esta
 * pantalla (dispararSyncConAntirrebote) — el toggle visual y la
 * generación del UUID (si aplica) son instantáneos, solo el
 * sellado+sync se retrasa 400ms por si el usuario prende/apaga varias
 * veces seguidas.
 */
function inicializarBandejaVozAjustes() {
  const chk = document.getElementById("switch-bandeja-voz");
  const bloqueId = document.getElementById("bloque-bandeja-id");
  const textoId = document.getElementById("texto-bandeja-id");
  const btnCopiar = document.getElementById("btn-copiar-bandeja-id");
  if (!chk || !bloqueId || !textoId || !btnCopiar) return;

  // Relleno defensivo en memoria (mismo criterio que backup_drive más
  // abajo) — no debería hacer falta si migrarDatosAntiguos ya corrió,
  // pero evita un throw si por lo que sea llegara sin el campo.
  const cfg = estado.datos.configuracion.bandeja_voz || { activo: false, id_bandeja: null };
  estado.datos.configuracion.bandeja_voz = cfg;

  chk.checked = Boolean(cfg.activo);
  bloqueId.classList.toggle("oculto", !cfg.activo);
  textoId.textContent = cfg.id_bandeja || "";

  chk.onchange = () => {
    cfg.activo = chk.checked;
    if (cfg.activo && !cfg.id_bandeja) {
      cfg.id_bandeja = crypto.randomUUID();
    }
    bloqueId.classList.toggle("oculto", !cfg.activo);
    textoId.textContent = cfg.id_bandeja || "";
    dispararSyncConAntirrebote();
  };

  btnCopiar.onclick = () => {
    if (cfg.id_bandeja) copiarPromptConAviso(cfg.id_bandeja);
  };
}

/**
 * 2026-09-10: Google Tasks se descartó por completo del proyecto (daba
 * demasiados problemas) — el HTML del switch/selector ya se había sacado
 * de index.html, pero esta función y el import estático de
 * agenda-google-tasks-ui.js (arriba del archivo) se habían quedado atrás,
 * causando un crash al cargar la página entera:
 * "agenda-google-tasks.js: does not provide an export named
 * 'haySesionGoogleTasksEnMemoria'" — ese archivo (y su -ui.js) quedaron
 * desactualizados contra auth.js y ya no se importan desde acá para nada.
 * Si el HTML ya no tiene esos ids, el `if (!chk || ...) return;` de más
 * abajo hacía que la función en sí fuera inofensiva — el crash real venía
 * pura y exclusivamente del import estático de arriba, no de este cuerpo.
 */

/**
 * v1.14.1: aplica (o quita) el atributo data-rendimiento en <html>, mismo
 * patrón que data-palette/data-mode. Se exporta para poder llamarla también
 * al iniciar la app (antes de que el usuario entre a Ajustes), leyendo
 * estado.datos.configuracion.modo_rendimiento ya cargado.
 */
function aplicarModoRendimiento(activo) {
  document.documentElement.setAttribute("data-rendimiento", activo ? "reducido" : "normal");
}

/**
 * Punto 3 (ronda de ajustes visuales, 2026-08-23): filtro anti-spam para
 * "Modo fancy" y "Modo claro/oscuro" — los 2 switches que el reporte marca
 * como "presionarlos muchas veces seguidas no debe romper el estado
 * guardado ni la sincronización".
 *
 * Causa real del bug (confirmada en core/storage/storage-sync.js):
 * marcarCambioPendiente() dispara intentarSincronizar() de inmediato, sin
 * esperar a que un intento anterior termine — no existe ningún mutex ni
 * debounce ahí. Tocar un switch varias veces seguidas dispara varias
 * rondas de GET+fusión+PUT contra Drive en paralelo, que pueden pisarse
 * entre sí o dejar guardado un estado intermedio en vez del final (esto
 * es lo que reportaron como "el modo claro no sincronizó al menos una
 * vez entre sesiones").
 *
 * El fix vive ACÁ, no dentro de marcarCambioPendiente(): esa función la
 * usa el resto de la app (decenas de campos de configuración, tareas,
 * eventos, etc.) y volverla debounced de forma global cambiaría el
 * comportamiento de guardado en todos lados, con mucho más riesgo. Estos
 * 2 switches son los únicos que el pedido señala como "muchas veces
 * seguidas" (se prenden/apagan a repetición con más facilidad que
 * escribir texto o tocar un botón normal).
 *
 * El toggle visual del checkbox y el efecto inmediato (aplicarModoRendimiento
 * / aplicarPaleta) NUNCA se debouncean — el usuario espera ver el cambio al
 * toque. Solo se retrasa la parte que dispara red (sellarTimestamp +
 * marcarCambioPendiente): varias pulsaciones seguidas colapsan en un solo
 * sello de tiempo + una sola sincronización, ya con el ÚLTIMO estado real
 * (que es siempre lo que interesa guardar, no los intermedios).
 *
 * Un solo temporizador compartido entre ambos switches alcanza: si se
 * tocan los 2 en sucesión rápida, también deben colapsar en una sola
 * sincronización final (sellarTimestamp() y marcarCambioPendiente() no
 * reciben ningún dato del switch puntual, siempre leen/marcan el estado
 * completo ya actualizado en memoria).
 */
const RETARDO_ANTIRREBOTE_SWITCH_MS = 400;
let temporizadorAntirreboteSwitch = null;
function dispararSyncConAntirrebote() {
  clearTimeout(temporizadorAntirreboteSwitch);
  temporizadorAntirreboteSwitch = setTimeout(() => {
    temporizadorAntirreboteSwitch = null;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
  }, RETARDO_ANTIRREBOTE_SWITCH_MS);
}

/**
 * Notificaciones — Recordatorios por tipo (2026-08-20, migrado a select
 * único 2026-08-24, REVERTIDO A CHIPS 2026-09-26 ronda 2, Y REVERTIDO DE
 * NUEVO A SELECT 2026-09-26 ronda 3 — esta vez un select de SELECCIÓN
 * MÚLTIPLE, a pedido explícito: "que se muestren como select, no como
 * botones porque se corta"): un `construirSelectMultipleAjustes` (ver más
 * abajo, mismo patrón visual/posicionamiento que construirSelectCustomAjustes
 * — botón + lista propia reparentada a document.body) por cada tipo de
 * evento de Agenda (tarea/examen/evento/feriado), en ese orden fijo. A
 * diferencia de construirSelectCustomAjustes (un solo valor a la vez), este
 * permite tildar más de un offset por tipo (ej. "1 día antes" Y "1 hora
 * antes" para exámenes) sin depender de una fila de botones que se corta
 * en pantallas angostas — el botón cerrado solo muestra un resumen corto,
 * la lista con las opciones vive en un popup vertical.
 *
 * Cada select lee/escribe estado.datos.configuracion.notificaciones_recordatorios[tipo]
 * como un ARREGLO de ids de OFFSETS_RECORDATORIO_AGENDA (ver core/schema.js)
 * — mismo formato que ya espera migrarDatosAntiguos en schema.js, tolerante
 * además a un string suelto de un dato viejo a medio migrar (se normaliza a
 * arreglo de 1 antes de pasarlo al componente). Solo tiene sentido con el
 * switch general de sincronización con Google Calendar activo — si está
 * apagado, el bloque completo queda atenuado y sin interacción (mismo
 * criterio visual que el resto de bloques dependientes de un switch en
 * esta pantalla), pero los valores elegidos NO se pierden: siguen
 * guardados, listos para cuando el usuario vuelva a prender el switch
 * general.
 */
const ETIQUETAS_TIPOS_RECORDATORIO_AGENDA = [
  { tipo: "tarea", etiqueta: "Tareas" },
  { tipo: "examen", etiqueta: "Exámenes" },
  { tipo: "evento", etiqueta: "Eventos" },
  { tipo: "feriado", etiqueta: "Feriados" },
];

function renderizarNotificacionesRecordatorios() {
  const contenedor = document.getElementById("seccion-notificaciones-recordatorios");
  if (!contenedor) return;

  const cfg = estado.datos.configuracion;
  if (!cfg.notificaciones_recordatorios || typeof cfg.notificaciones_recordatorios !== "object") {
    cfg.notificaciones_recordatorios = { tarea: ["1_dia"], examen: ["1_dia"], evento: ["1_dia"], feriado: ["1_dia"] };
  }

  const habilitado = sincronizacionCalendarActiva();
  contenedor.innerHTML = "";
  contenedor.style.opacity = habilitado ? "" : "0.5";
  contenedor.style.pointerEvents = habilitado ? "" : "none";

  ETIQUETAS_TIPOS_RECORDATORIO_AGENDA.forEach(({ tipo, etiqueta }) => {
    const fila = document.createElement("div");
    fila.className = "stack";
    fila.style.gap = "6px";

    const titulo = document.createElement("span");
    titulo.className = "form-label";
    titulo.textContent = etiqueta;
    fila.appendChild(titulo);

    // Tolerante a un string suelto (dato a medio migrar de una versión
    // vieja) además del arreglo esperado.
    const valorGuardado = cfg.notificaciones_recordatorios[tipo];
    const valoresIniciales = Array.isArray(valorGuardado)
      ? valorGuardado
      : [valorGuardado || "1_dia"];

    const elemento = construirSelectMultipleAjustes({
      opciones: OFFSETS_RECORDATORIO_AGENDA,
      valoresIniciales,
      onCambiar: (valoresActuales) => {
        cfg.notificaciones_recordatorios[tipo] = valoresActuales;
        sellarTimestamp(cfg);
        marcarCambioPendiente();
      },
    });
    fila.appendChild(elemento);
    contenedor.appendChild(fila);
  });
}

/**
 * Notificaciones — Resumen diario (2026-08-20): switch + selector de hora
 * (mismo patrón visual que construirSelectCustomAjustes, ver Rango de
 * horas del Horario más arriba) para
 * estado.datos.configuracion.notificaciones_resumen_diario ({ activo,
 * hora }). Cada cambio (switch u hora) llama a sincronizarResumenDiario()
 * en core/notificaciones-calendario.js, que es quien realmente habla con
 * Google Calendar — acá solo se guarda localmente y se dispara esa
 * sincronización, siguiendo el mismo criterio best-effort del resto de la
 * integración (si Calendar no responde, no se revierte nada en la UI).
 */
function renderizarNotificacionesResumenDiario() {
  const chkResumen = document.getElementById("switch-notificaciones-resumen-diario");
  const bloqueHora = document.getElementById("bloque-notificaciones-resumen-hora");
  const contHora = document.getElementById("select-notificaciones-resumen-hora");
  if (!chkResumen || !bloqueHora || !contHora) return;

  const cfg = estado.datos.configuracion;
  if (!cfg.notificaciones_resumen_diario || typeof cfg.notificaciones_resumen_diario !== "object") {
    cfg.notificaciones_resumen_diario = { activo: false, hora: "20:00" };
  }
  const cfgResumen = cfg.notificaciones_resumen_diario;

  const habilitado = sincronizacionCalendarActiva();
  chkResumen.disabled = !habilitado;
  chkResumen.checked = !!cfgResumen.activo;
  bloqueHora.classList.toggle("oculto", !cfgResumen.activo);
  bloqueHora.style.opacity = habilitado ? "" : "0.5";
  bloqueHora.style.pointerEvents = habilitado ? "" : "none";

  chkResumen.onchange = () => {
    cfgResumen.activo = chkResumen.checked;
    sellarTimestamp(cfg);
    marcarCambioPendiente();
    bloqueHora.classList.toggle("oculto", !cfgResumen.activo);
    sincronizarResumenDiario();
  };

  contHora.innerHTML = "";
  contHora.appendChild(construirSelectCustomAjustes({
    opciones: Array.from({ length: 24 }, (_, h) => ({
      valor: `${String(h).padStart(2, "0")}:00`,
      etiqueta: etiquetaHora12(h),
    })),
    valorInicial: cfgResumen.hora || "20:00",
    onCambiar: (valor) => {
      cfgResumen.hora = valor;
      sellarTimestamp(cfg);
      marcarCambioPendiente();
      sincronizarResumenDiario();
    },
  }));
}

/**
 * Ajustes — ocultar botones de navegación principal (2026-08-06): una fila
 * con switch por cada sección togglable. "configuracion" NUNCA aparece acá
 * (no se puede ocultar) — mismo filtro que ya aplica aplicarVisibilidadNavegacion
 * en main.js por las dudas, pero acá directamente no se le ofrece la opción.
 * Los switches son la única fuente de verdad de UI: leen y escriben
 * directo sobre estado.datos.configuracion.navegacion_oculta (arreglo de
 * ids), y en cada cambio llaman a window.aplicarVisibilidadNavegacion()
 * (expuesta por main.js) para que el nav se actualice al toque.
 */
/**
 * Ajustes — Horario: configuración de días (2026-08-12): día de inicio de
 * semana, días visibles en el grid, y nombres personalizados (hasta 3
 * caracteres). Defaults: lunes como inicio, los 7 días visibles, sin
 * nombres personalizados (se usan las abreviaturas por defecto).
 */
const DIAS_SEMANA_CONFIG = [
  { id: "lunes", etiqueta: "Lunes", abrevDefault: "L" },
  { id: "martes", etiqueta: "Martes", abrevDefault: "K" },
  { id: "miercoles", etiqueta: "Miércoles", abrevDefault: "M" },
  { id: "jueves", etiqueta: "Jueves", abrevDefault: "J" },
  { id: "viernes", etiqueta: "Viernes", abrevDefault: "V" },
  { id: "sabado", etiqueta: "Sábado", abrevDefault: "S" },
  { id: "domingo", etiqueta: "Domingo", abrevDefault: "D" },
];

function renderizarConfigDiasHorario() {
  const cfg = estado.datos.configuracion;
  cfg.dias_visibles = cfg.dias_visibles || DIAS_SEMANA_CONFIG.map((d) => d.id);
  cfg.nombres_dias_personalizados = cfg.nombres_dias_personalizados || {};
  cfg.dia_inicio_semana = cfg.dia_inicio_semana || "lunes";

  // Día de inicio de semana — solo Lunes/Domingo (pedido explícito): las
  // únicas dos convenciones reales de "primer día de la semana" que se
  // usan en la práctica. Los otros 5 días de DIAS_SEMANA_CONFIG siguen
  // existiendo para "Días visibles" y "Nombres personalizados" más abajo,
  // que sí necesitan los 7 — por eso el filtro va solo acá, no se toca la
  // constante compartida.
  const pillInicio = document.getElementById("pill-dia-inicio-semana");
  if (pillInicio) {
    pillInicio.innerHTML = "";
    DIAS_SEMANA_CONFIG.filter((dia) => dia.id === "lunes" || dia.id === "domingo").forEach((dia) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-item" + (cfg.dia_inicio_semana === dia.id ? " active" : "");
      btn.textContent = dia.etiqueta;
      btn.addEventListener("click", () => {
        cfg.dia_inicio_semana = dia.id;
        sellarTimestamp(cfg);
        marcarCambioPendiente();
        renderizarConfigDiasHorario();
      });
      pillInicio.appendChild(btn);
    });
  }

  // Días de la semana — unificado (2026-08-23, pedido explícito): antes
  // eran 2 listas separadas ("Días visibles" con switch, "Nombres
  // personalizados" con input) que repetían el nombre del día 2 veces.
  // Ahora es una sola fila por día con 3 columnas (Día | Palabra |
  // Visibilidad) — el día queda anclado a la izquierda, palabra y
  // visibilidad a la derecha, en el mismo orden que sus encabezados
  // (#lista-dias-horario / .tabla-dias-horario-header en index.html
  // comparten el mismo grid-template-columns, ver design-system.css).
  const listaDias = document.getElementById("lista-dias-horario");
  if (listaDias) {
    listaDias.innerHTML = "";
    DIAS_SEMANA_CONFIG.forEach((dia) => {
      const fila = document.createElement("div");
      fila.className = "tabla-dias-horario-fila";

      const span = document.createElement("span");
      span.textContent = dia.etiqueta;

      const input = document.createElement("input");
      input.type = "text";
      input.autocomplete = "off";
      input.className = "form-input";
      input.maxLength = 3;
      input.placeholder = dia.abrevDefault;
      input.value = cfg.nombres_dias_personalizados[dia.id] || "";
      input.addEventListener("change", () => {
        const valor = input.value.trim().slice(0, 3);
        if (valor) cfg.nombres_dias_personalizados[dia.id] = valor;
        else delete cfg.nombres_dias_personalizados[dia.id];
        sellarTimestamp(cfg);
        marcarCambioPendiente();
      });

      const label = document.createElement("label");
      label.className = "switch switch-tema";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = cfg.dias_visibles.includes(dia.id);
      chk.onchange = () => {
        const visibles = new Set(cfg.dias_visibles);
        if (chk.checked) visibles.add(dia.id);
        else visibles.delete(dia.id);
        if (visibles.size === 0) {
          chk.checked = true; // revierte: siempre debe quedar al menos 1 día
          return;
        }
        cfg.dias_visibles = DIAS_SEMANA_CONFIG.map((d) => d.id).filter((id) => visibles.has(id));
        sellarTimestamp(cfg);
        marcarCambioPendiente();
      };
      label.appendChild(chk);
      label.insertAdjacentHTML("beforeend", '<span class="track"><span class="thumb"></span></span>');

      fila.appendChild(span);
      fila.appendChild(input);
      fila.appendChild(label);
      listaDias.appendChild(fila);
    });
  }
}

/**
 * Ajustes — Horario: rango de horas visibles (2026-08-14). Antes el grid
 * siempre mostraba las 24h del día; ahora se puede acortar el rango (ej.
 * 6am–11pm) para no tener que scrollear horas que nunca se usan. Guardado
 * como enteros 0-24 en cfg.horario_hora_inicio / horario_hora_fin. Default:
 * ambos "12 am" → equivale al día completo (ver obtenerRangoHorasHorario en
 * horario.js, que además blinda fin<=inicio cayendo a día completo).
 */
function etiquetaHora12(h) {
  const horaMod = h % 24;
  const hora12 = horaMod % 12 === 0 ? 12 : horaMod % 12;
  const periodo = horaMod < 12 ? "am" : "pm";
  return `${hora12} ${periodo}`;
}

/**
 * Selector custom genérico (mismo patrón visual/comportamiento que Moneda y
 * Escala de notas más abajo): botón + lista propia reparentada a
 * document.body para posicionarse con position:fixed, así el fondo/letras
 * respetan el tema en vez del popup nativo del navegador. `opciones` es
 * [{ valor, etiqueta }]. Se usa acá para Rango de horas del horario — antes
 * ese campo escribía <option> directo dentro de un <div> (bug: <option>
 * fuera de un <select> no arma ningún control, el navegador solo pinta el
 * texto suelto de cada opción, una debajo de otra, que es justo el "ya solo
 * salen las horas y no el select" reportado).
 */
function construirSelectCustomAjustes({ opciones, valorInicial, onCambiar }) {
  const selectOculto = document.createElement("select");
  selectOculto.hidden = true;
  selectOculto.setAttribute("aria-hidden", "true");
  selectOculto.tabIndex = -1;
  opciones.forEach((op) => {
    const opt = document.createElement("option");
    opt.value = String(op.valor);
    opt.textContent = op.etiqueta;
    selectOculto.appendChild(opt);
  });
  selectOculto.value = String(valorInicial);

  const dropdown = document.createElement("div");
  dropdown.className = "select-custom";
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "form-input select-custom-boton";
  const inicial = opciones.find((op) => String(op.valor) === selectOculto.value);
  boton.textContent = inicial ? inicial.etiqueta : "Elegir";
  const lista = document.createElement("ul");
  lista.className = "select-custom-lista oculto";

  function posicionar() {
    const r = boton.getBoundingClientRect();
    lista.style.position = "fixed";
    lista.style.top = `${r.bottom + 6}px`;
    lista.style.left = `${r.left}px`;
    lista.style.width = `${r.width}px`;
  }
  function cerrar() {
    lista.classList.add("oculto");
    boton.setAttribute("aria-expanded", "false");
    if (lista.parentElement === document.body) dropdown.appendChild(lista);
    window.removeEventListener("scroll", cerrarSiScrollExterno, true);
    window.removeEventListener("resize", cerrar);
  }
  function cerrarSiScrollExterno(e) {
    if (lista.contains(e.target)) return;
    cerrar();
  }
  function abrir() {
    document.querySelectorAll(".select-custom-lista").forEach((l) => {
      if (l !== lista) {
        l.classList.add("oculto");
        if (l.parentElement === document.body && l._volverA) l._volverA.appendChild(l);
      }
    });
    lista._volverA = dropdown;
    document.body.appendChild(lista);
    posicionar();
    lista.classList.remove("oculto");
    boton.setAttribute("aria-expanded", "true");
    window.addEventListener("scroll", cerrarSiScrollExterno, true);
    window.addEventListener("resize", cerrar);
  }

  opciones.forEach((op) => {
    const item = document.createElement("li");
    item.className = "select-custom-opcion";
    item.textContent = op.etiqueta;
    if (String(op.valor) === selectOculto.value) item.classList.add("activa");
    item.addEventListener("click", () => {
      selectOculto.value = String(op.valor);
      boton.textContent = op.etiqueta;
      lista.querySelectorAll(".select-custom-opcion").forEach((li) => li.classList.remove("activa"));
      item.classList.add("activa");
      cerrar();
      onCambiar(op.valor);
    });
    lista.appendChild(item);
  });
  boton.setAttribute("aria-expanded", "false");
  boton.addEventListener("click", (e) => {
    e.stopPropagation();
    if (lista.classList.contains("oculto")) abrir();
    else cerrar();
  });
  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target) && !lista.contains(e.target)) cerrar();
  });

  dropdown.appendChild(boton);
  dropdown.appendChild(lista);
  dropdown.appendChild(selectOculto);
  return dropdown;
}

/**
 * Notificaciones — Recordatorios por tipo (2026-09-26, ronda 3): variante
 * de selección MÚLTIPLE de construirSelectCustomAjustes de acá arriba —
 * mismo look & feel (botón .select-custom-boton + lista propia
 * reparentada a document.body con position:fixed, mismo mecanismo de
 * abrir/cerrar/posicionar) en vez de la fila de chips/botones
 * (construirSelectorChipsMultiple, ui/componentes.js) que se usó antes:
 * con 5 opciones por tipo, esa fila de botones se corta en pantallas
 * angostas — acá el botón cerrado solo muestra un resumen corto, sin
 * depender de que 5 etiquetas quepan una al lado de la otra.
 *
 * A diferencia del select de un solo valor, la lista NO se cierra al
 * tocar una opción (tiene sentido tildar varias antes de cerrar) y cada
 * `<li>` lleva su propio check visual (independiente de estilos de
 * `.activa` en design-system.css, para que se note incluso si esa clase
 * no trae ningún indicador propio en un contexto multi-selección).
 *
 * `opciones`: arreglo de { id, etiqueta } (OFFSETS_RECORDATORIO_AGENDA,
 * core/schema.js, mismo shape que ya usaba construirSelectorChipsMultiple
 * — sin mapeo). `valoresIniciales`: arreglo de ids ya activos.
 * `onCambiar(valoresActuales)`: arreglo completo actualizado en cada
 * toggle, mismo criterio de "aplicar al toque" que el resto de Ajustes.
 *
 * No permite dejar todo destildado (mismo criterio que
 * construirSelectorChipsMultiple): un tipo de evento sin ningún offset
 * activo se resuelve apagando el switch general, no vaciando este
 * selector — el último click sobre el único chip activo se ignora.
 */
function construirSelectMultipleAjustes({ opciones, valoresIniciales, onCambiar }) {
  let valoresActuales = Array.isArray(valoresIniciales) && valoresIniciales.length > 0
    ? [...valoresIniciales]
    : [opciones[0]?.id].filter(Boolean);

  function opcionesSeleccionadas() {
    return opciones.filter((o) => valoresActuales.includes(o.id));
  }

  const dropdown = document.createElement("div");
  dropdown.className = "select-custom";
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "form-input select-custom-boton";
  function pintarResumen() {
    const seleccionadas = opcionesSeleccionadas();
    boton.replaceChildren();
    if (!seleccionadas.length) {
      boton.textContent = traducirTextoInterfaz("Elegir");
      return;
    }
    // Mantener cada etiqueta traducida en un nodo propio evita que el
    // traductor automático trate toda la combinación como texto desconocido.
    const etiquetas = seleccionadas.map((o) => traducirTextoInterfaz(o.etiqueta));
    if (etiquetas.join(", ").length > 26) {
      boton.textContent = traducirTextoInterfaz(`${etiquetas.length} seleccionados`);
      return;
    }
    etiquetas.forEach((etiqueta, i) => {
      if (i) boton.appendChild(document.createTextNode(", "));
      const parte = document.createElement("span");
      parte.textContent = etiqueta;
      boton.appendChild(parte);
    });
  }
  pintarResumen();
  const lista = document.createElement("ul");
  lista.className = "select-custom-lista oculto";

  function posicionar() {
    const r = boton.getBoundingClientRect();
    lista.style.position = "fixed";
    lista.style.top = `${r.bottom + 6}px`;
    lista.style.left = `${r.left}px`;
    lista.style.width = `${r.width}px`;
  }
  function cerrar() {
    lista.classList.add("oculto");
    boton.setAttribute("aria-expanded", "false");
    if (lista.parentElement === document.body) dropdown.appendChild(lista);
    window.removeEventListener("scroll", cerrarSiScrollExterno, true);
    window.removeEventListener("resize", cerrar);
  }
  function cerrarSiScrollExterno(e) {
    if (lista.contains(e.target)) return;
    cerrar();
  }
  function abrir() {
    document.querySelectorAll(".select-custom-lista").forEach((l) => {
      if (l !== lista) {
        l.classList.add("oculto");
        if (l.parentElement === document.body && l._volverA) l._volverA.appendChild(l);
      }
    });
    lista._volverA = dropdown;
    document.body.appendChild(lista);
    posicionar();
    lista.classList.remove("oculto");
    boton.setAttribute("aria-expanded", "true");
    window.addEventListener("scroll", cerrarSiScrollExterno, true);
    window.addEventListener("resize", cerrar);
  }

  function repintar() {
    lista.querySelectorAll(".select-custom-opcion").forEach((li) => {
      const activa = valoresActuales.includes(li.dataset.id);
      li.classList.toggle("activa", activa);
    });
    pintarResumen();
  }

  opciones.forEach(({ id, etiqueta }) => {
    const item = document.createElement("li");
    item.className = "select-custom-opcion" + (valoresActuales.includes(id) ? " activa" : "");
    item.dataset.id = id;


    const texto = document.createElement("span");
    texto.textContent = etiqueta;
    item.appendChild(texto);
    item.addEventListener("click", () => {
      const yaActiva = valoresActuales.includes(id);
      if (yaActiva && valoresActuales.length === 1) return; // no permite vaciar del todo, ver comentario arriba
      valoresActuales = yaActiva
        ? valoresActuales.filter((v) => v !== id)
        : [...valoresActuales, id];
      repintar();
      onCambiar([...valoresActuales]);
      // A propósito NO se cierra acá (a diferencia de
      // construirSelectCustomAjustes): es selección múltiple, tiene
      // sentido tildar más de una antes de cerrar.
    });
    lista.appendChild(item);
  });

  boton.setAttribute("aria-expanded", "false");
  boton.addEventListener("click", (e) => {
    e.stopPropagation();
    if (lista.classList.contains("oculto")) abrir();
    else cerrar();
  });
  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target) && !lista.contains(e.target)) cerrar();
  });

  dropdown.appendChild(boton);
  dropdown.appendChild(lista);
  return dropdown;
}

function renderizarConfigRangoHorasHorario() {
  const cfg = estado.datos.configuracion;
  // Mismos defaults que el fallback de obtenerRangoHorasHorario en
  // horario.js (0 = 12am, 24 = 12am del día siguiente) para que lo que se
  // ve seleccionado acá coincida siempre con lo que realmente se dibuja.
  cfg.horario_hora_inicio = Number.isFinite(cfg.horario_hora_inicio) ? cfg.horario_hora_inicio : 0;
  cfg.horario_hora_fin = Number.isFinite(cfg.horario_hora_fin) ? cfg.horario_hora_fin : 24;

  const contInicio = document.getElementById("select-horario-hora-inicio");
  const contFin = document.getElementById("select-horario-hora-fin");
  if (!contInicio || !contFin) return;

  // Inicio: 12am (0) a 11pm (23). Fin: 1am (1) a 12am del día siguiente
  // (24, mostrado también como "12 am" vía etiquetaHora12(24) = 24%24=0).
  contInicio.innerHTML = "";
  contInicio.appendChild(construirSelectCustomAjustes({
    opciones: Array.from({ length: 24 }, (_, h) => ({ valor: h, etiqueta: etiquetaHora12(h) })),
    valorInicial: cfg.horario_hora_inicio,
    onCambiar: (valor) => {
      cfg.horario_hora_inicio = Number(valor);
      sellarTimestamp(cfg);
      marcarCambioPendiente();
      window.renderizarHorario?.();
    },
  }));

  contFin.innerHTML = "";
  contFin.appendChild(construirSelectCustomAjustes({
    opciones: Array.from({ length: 24 }, (_, h) => h + 1).map((h) => ({ valor: h, etiqueta: etiquetaHora12(h) })),
    valorInicial: cfg.horario_hora_fin,
    onCambiar: (valor) => {
      cfg.horario_hora_fin = Number(valor);
      sellarTimestamp(cfg);
      marcarCambioPendiente();
      window.renderizarHorario?.();
    },
  }));
}

const SECCIONES_TOGGLEABLES = [
  { id: "agenda", etiqueta: "Agenda", icono: "ni-agenda" },
  { id: "horario", etiqueta: "Horario", icono: "ni-horario" },
  { id: "semestres", etiqueta: "Semestres", icono: "ni-libro" },
  { id: "comunidad", etiqueta: "Comunidad", icono: "ni-comunidad" },
  { id: "finanzas", etiqueta: "Finanzas", icono: "ni-finanzas" },
  { id: "plan-estudios", etiqueta: "Plan de Estudios", icono: "ni-birrete" },
  { id: "notas", etiqueta: "Notas rápidas", icono: "ni-notas" },
  // 2026-09-09 (pedido explícito): Tiempo de Estudio entra al mismo
  // sistema de mostrar/ocultar/reordenar que el resto del nav — sin gate
  // de existencia como "asistente" (Gemini), ya existe siempre para
  // cualquier usuario. `id` confirmado contra main.js/index.html:
  // coincide exacto con el data-seccion real del botón de nav, y ya
  // estaba en DEFAULT_ORDEN_NAV de main.js.
  //
  // Rename 2026-09-12 (pedido explícito): la etiqueta pasa de "Tiempo de
  // Estudio" a "Pomodoro" porque se cortaba en este listado — se cambia
  // SOLO el texto mostrado, `id` se deja intacto ("tiempo-estudio") para
  // no romper la coincidencia con main.js/index.html descrita arriba.
  //
  // Rename 2026-09-20 (pedido explícito): "Pomodoro" -> "Tiempo", para que
  // coincida con el botón del sidebar (index.html) y con el título de la
  // sección (tiempo-estudio.js). `id` intacto.
  { id: "tiempo-estudio", etiqueta: "Tiempo", icono: "ni-tiempo" },
  { id: "asistente", etiqueta: "Asistente", icono: "ni-asistente" },
];

function renderizarNavegacionOculta() {
  const cont = document.getElementById("lista-nav-oculta");
  if (!cont) return;
  cont.innerHTML = "";

  const ocultas = new Set(estado.datos.configuracion.navegacion_oculta || []);
  // window.obtenerOrdenNavegacion la expone main.js (mismo motivo que
  // aplicarVisibilidadNavegacion: evitar import circular, ya que
  // config-ajustes.js es importado POR main.js). Si por lo que sea no
  // está disponible todavía, se cae al orden fijo de SECCIONES_TOGGLEABLES
  // para no romper el render.
  const orden = typeof window.obtenerOrdenNavegacion === "function"
    ? window.obtenerOrdenNavegacion()
    : SECCIONES_TOGGLEABLES.map((s) => s.id);

  const hayClaveGemini = Boolean(estado.datos.configuracion.gemini_api_key);

  orden.forEach((id) => {
    const seccion = SECCIONES_TOGGLEABLES.find((s) => s.id === id);
    if (!seccion) return; // id huérfano (ej. una sección que ya no existe) — se ignora

    // Asistente IA (Gemini): gate de EXISTENCIA, no de preferencia — sin
    // clave guardada la sección no existe todavía, así que no tiene
    // sentido ofrecer un switch para ocultar/mostrar algo que no está
    // disponible. Su preferencia guardada en navegacion_oculta/
    // navegacion_orden no se toca ni se pierde: en cuanto haya clave,
    // reaparece acá con el mismo estado de switch y posición que tenía.
    if (id === "asistente" && !hayClaveGemini) return;

    const fila = document.createElement("div");
    fila.className = "fila-nav-orden row-between";
    fila.dataset.id = id;

    const izquierda = document.createElement("div");
    izquierda.className = "row";
    izquierda.style.cssText = "align-items:center; gap:10px; min-width:0;";

    const handle = document.createElement("span");
    handle.className = "handle-mover";
    handle.textContent = "⋮⋮";
    handle.title = "Arrastrá para reordenar";
    izquierda.appendChild(handle);

    // SVG real con el mismo icono del menú lateral (con innerHTML en un <span> el <use> no se dibuja).
    const icono = crearIconoSeccion(id);
    if (icono) izquierda.appendChild(icono);

    const texto = document.createElement("span");
    texto.textContent = traducirTextoInterfaz(seccion.etiqueta);
    izquierda.appendChild(texto);

    fila.appendChild(izquierda);

    const label = document.createElement("label");
    label.className = "switch switch-tema";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    // El switch representa "visible" (encendido = se muestra en el nav),
    // así que va invertido respecto a `ocultas` (que guarda lo OCULTO).
    chk.checked = !ocultas.has(id);
    chk.addEventListener("change", () => {
      const actuales = new Set(estado.datos.configuracion.navegacion_oculta || []);
      if (chk.checked) actuales.delete(id);
      else actuales.add(id);
      estado.datos.configuracion.navegacion_oculta = Array.from(actuales);
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      if (typeof window.aplicarVisibilidadNavegacion === "function") {
        window.aplicarVisibilidadNavegacion();
      }
    });
    const track = document.createElement("span");
    track.className = "track";
    track.innerHTML = '<span class="thumb"></span>';
    label.appendChild(chk);
    label.appendChild(track);
    fila.appendChild(label);

    cont.appendChild(fila);
  });

  habilitarArrastreNavegacion(cont);
}
// Se expone en window (mismo motivo de siempre: config-ajustes.js ya es
// importado POR main.js) para que aplicarVisibilidadBotonAsistente() en
// main.js pueda refrescar esta lista en vivo cuando se guarda/borra la
// clave de Gemini estando parado en otra pantalla de Ajustes.
window.renderizarNavegacionOculta = renderizarNavegacionOculta;

/**
 * Bug — duplicado en drag-and-drop de navegación (2026-08-07): reordena
 * `navegacion_orden` moviendo `idArrastrado` a la posición inmediatamente
 * ANTES de `idReferencia` (o al final, si `idReferencia` es null).
 *
 * Estructuralmente imposible que duplique un id: SIEMPRE parte del orden
 * canónico ya deduplicado (window.obtenerOrdenNavegacion(), que además se
 * autolimpia en cada llamada — ver obtenerOrdenNavegacionEfectivo en
 * main.js), le quita `idArrastrado` una única vez (filter) y lo vuelve a
 * insertar una única vez (splice/push). Nunca se lee ni se reconstruye el
 * arreglo final a partir de lo que hay pintado en el DOM.
 */
function reordenarSeccionNav(idArrastrado, idReferencia) {
  const ordenBase = typeof window.obtenerOrdenNavegacion === "function"
    ? window.obtenerOrdenNavegacion()
    : SECCIONES_TOGGLEABLES.map((s) => s.id);

  const sinArrastrado = ordenBase.filter((id) => id !== idArrastrado);
  const indiceDestino = idReferencia ? sinArrastrado.indexOf(idReferencia) : -1;

  const nuevoOrden = [...sinArrastrado];
  if (indiceDestino === -1) nuevoOrden.push(idArrastrado);
  else nuevoOrden.splice(indiceDestino, 0, idArrastrado);

  estado.datos.configuracion.navegacion_orden = nuevoOrden;
  sellarTimestamp(estado.datos.configuracion);
  marcarCambioPendiente();
  if (typeof window.aplicarVisibilidadNavegacion === "function") {
    window.aplicarVisibilidadNavegacion();
  }
  renderizarNavegacionOculta(); // reconstruye el DOM limpio desde el dato ya sano
}

/**
 * Ajustes — arrastrar para reordenar los switches de navegación
 * (2026-08-06): mismo motor por Pointer Events que la Fase 8 de
 * semestres-tarjetas.js (mouse y touch con el mismo código, más fiable en
 * teléfono que el HTML5 Drag&Drop nativo) — reusa a propósito las mismas
 * clases CSS (.handle-mover / .arrastrando / .arrastre-placeholder) para
 * que el gesto se sienta igual en toda la app. A diferencia de
 * criterios/asignaciones, acá el ícono de agarre queda SIEMPRE visible
 * (pedido explícito: lista corta y fija, sin el "modo bajo demanda").
 * Al soltar, delega en reordenarSeccionNav (ver arriba) — esa función es
 * la única que escribe estado.datos.configuracion.navegacion_orden.
 */
function habilitarArrastreNavegacion(contenedor) {
  contenedor.querySelectorAll(".fila-nav-orden").forEach((fila) => {
    const handle = fila.querySelector(".handle-mover");
    if (!handle) return;
    handle.style.touchAction = "none";
    handle.addEventListener("pointerdown", (evDown) => {
      if (evDown.button !== undefined && evDown.button !== 0) return; // solo click izq / touch
      evDown.preventDefault();
      evDown.stopPropagation();

      // Bug — duplicado en drag-and-drop de navegación (2026-08-07): se
      // captura el id ANTES de que `fila` se desprenda del DOM real. El
      // resultado final del drag nunca se arma leyendo `data-id` desde el
      // DOM (ver alSoltar/reordenarSeccionNav) — este id es el único dato
      // que el gesto necesita conservar del elemento arrastrado.
      const idArrastrado = fila.dataset.id;

      const rectInicial = fila.getBoundingClientRect();
      const anchoItem = rectInicial.width;
      const alturaItem = rectInicial.height;
      // Mantener el punto exacto de agarre dentro de la fila; no centrarla bajo el puntero.
      const agarreX = evDown.clientX - rectInicial.left;
      const agarreY = evDown.clientY - rectInicial.top;

      const placeholder = document.createElement("div");
      placeholder.className = "arrastre-placeholder";
      placeholder.style.height = alturaItem + "px";
      contenedor.insertBefore(placeholder, fila);

      fila.classList.add("arrastrando");
      fila.style.position = "fixed";
      fila.style.zIndex = "99998";
      fila.style.width = anchoItem + "px";
      fila.style.pointerEvents = "none";
      fila.style.left = rectInicial.left + "px";
      fila.style.top = rectInicial.top + "px";
      document.body.appendChild(fila);

      try {
        fila.setPointerCapture(evDown.pointerId);
      } catch (e) {
        // Si el navegador no puede capturar (raro), el arrastre sigue
        // funcionando igual — solo se pierde la garantía de recibir el
        // pointerup aunque el dedo salga del elemento.
      }

      const mover = (x, y) => {
        fila.style.left = x - agarreX + "px";
        fila.style.top = y - agarreY + "px";

        fila.style.display = "none";
        const elDebajo = document.elementFromPoint(x, y);
        fila.style.display = "";
        if (!elDebajo || !contenedor.contains(elDebajo)) return;

        const hijos = Array.from(contenedor.children).filter((h) => h !== placeholder && h !== fila);
        let referencia = null;
        for (const hijo of hijos) {
          const rect = hijo.getBoundingClientRect();
          if (y < rect.top + rect.height / 2) {
            referencia = hijo;
            break;
          }
        }
        if (referencia) contenedor.insertBefore(placeholder, referencia);
        else contenedor.appendChild(placeholder);
      };

      const alMover = (evMove) => mover(evMove.clientX, evMove.clientY);

      const alSoltar = () => {
        fila.removeEventListener("pointermove", alMover);
        fila.removeEventListener("pointerup", alSoltar);
        fila.removeEventListener("pointercancel", alSoltar);
        try {
          fila.releasePointerCapture(evDown.pointerId);
        } catch (e) {
          // nada que limpiar si nunca se pudo capturar
        }

        // Bug — duplicado en drag-and-drop de navegación (2026-08-07): única
        // lectura del DOM usada para decidir la posición final: qué fila
        // (por id) quedó inmediatamente DESPUÉS del placeholder, o null si
        // quedó al final. El arreglo persistido NUNCA se arma leyendo
        // querySelectorAll sobre el contenedor — eso era la causa raíz del
        // bug (nodo desprendido + re-render concurrente = doble data-id).
        const filaSiguiente = placeholder.nextElementSibling;
        const idReferencia =
          filaSiguiente && filaSiguiente.classList.contains("fila-nav-orden") ? filaSiguiente.dataset.id : null;

        // Se limpia el DOM temporal del drag ANTES de tocar los datos, así
        // `fila` nunca queda flotando fuera de #lista-nav-oculta mientras
        // se recalcula el orden. renderizarNavegacionOculta() (llamada
        // dentro de reordenarSeccionNav) reconstruye el DOM limpio desde
        // el dato ya sano.
        fila.remove();
        placeholder.remove();

        reordenarSeccionNav(idArrastrado, idReferencia);
      };

      fila.addEventListener("pointermove", alMover);
      fila.addEventListener("pointerup", alSoltar);
      fila.addEventListener("pointercancel", alSoltar);
    });
  });
}

/**
 * Secciones de Ajustes contraídas por defecto (pedido explícito). Las
 * cabeceras (<button class="ajuste-seccion-cabecera">) ya están fijas en
 * index.html, no se regeneran en cada render de Ajustes — por eso se usa
 * delegación de eventos sobre el contenedor estable #seccion-configuracion
 * en vez de un addEventListener por botón, que se duplicaría cada vez que
 * renderizarAjustes() se vuelve a llamar (cada cambio de pill, tema, etc.).
 * El dataset.accordionInit evita enganchar el delegado más de una vez.
 */
function inicializarAccesoDocumentosLegales() {
  document.querySelectorAll("[data-documento-legal]").forEach((boton) => {
    if (boton.dataset.legalInit) return;
    boton.dataset.legalInit = "1";
    boton.addEventListener("click", async () => {
      let modal = document.getElementById("modal-documento-legal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-documento-legal";
        modal.className = "modal-overlay";
        modal.setAttribute("role", "presentation");
        const tarjeta = document.createElement("section");
        tarjeta.className = "glass-card stack modal-card";
        tarjeta.style.width = "min(860px, calc(100vw - 28px))";
        tarjeta.style.maxHeight = "90dvh";
        tarjeta.style.overflow = "hidden";
        tarjeta.setAttribute("role", "dialog");
        tarjeta.setAttribute("aria-modal", "true");
        tarjeta.setAttribute("aria-labelledby", "titulo-modal-documento-legal");
        const encabezado = document.createElement("div");
        encabezado.className = "row";
        encabezado.style.justifyContent = "space-between";
        encabezado.style.alignItems = "center";
        const titulo = document.createElement("h2");
        titulo.id = "titulo-modal-documento-legal";
        titulo.style.margin = "0";
        const cerrar = document.createElement("button");
        cerrar.type = "button";
        cerrar.className = "btn btn-secondary";
        cerrar.textContent = traducirTextoInterfaz("Cerrar");
        cerrar.setAttribute("aria-label", traducirTextoInterfaz("Cerrar"));
        const contenido = document.createElement("div");
        contenido.id = "contenido-modal-documento-legal";
        contenido.style.textAlign = "left";
        contenido.style.overflowY = "auto";
        contenido.style.overscrollBehavior = "contain";
        contenido.style.padding = "16px 18px";
        contenido.style.borderRadius = "16px";
        contenido.style.border = "1px solid var(--border-glass)";
        contenido.style.lineHeight = "1.55";
        contenido.style.background = "var(--bg-card, rgba(128,128,128,.08))";
        contenido.style.maxHeight = "70vh";
        encabezado.append(titulo, cerrar);
        tarjeta.append(encabezado, contenido);
        modal.append(tarjeta);
        document.body.append(modal);
        const cerrarModal = () => {
          modal.classList.add("oculto");
          window.removeEventListener("keydown", modal._alTeclaDocumentoLegal);
          modal._botonRetornoDocumentoLegal?.focus();
        };
        modal._alTeclaDocumentoLegal = (ev) => { if (ev.key === "Escape") cerrarModal(); };
        cerrar.addEventListener("click", cerrarModal);
        modal.addEventListener("click", (ev) => { if (ev.target === modal) cerrarModal(); });
        modal._cerrarDocumentoLegal = cerrarModal;
        modal._tituloDocumentoLegal = titulo;
        modal._contenidoDocumentoLegal = contenido;
        modal._botonCerrarDocumentoLegal = cerrar;
      }

      const idioma = ({ en: "EN", it: "IT", fr: "FR" })[obtenerIdiomaActual()] || "ES";
      const archivos = boton.dataset.documentoLegal === "privacidad"
        ? { es: "PrivacyES", en: "PrivacyEN", it: "PrivacyIT", fr: "PrivacyFR" }
        : { es: "TermsES", en: "TermsEN", it: "TermsIT", fr: "TermsFR" };
      const clave = idioma.toLowerCase();
      const esPrivacidad = boton.dataset.documentoLegal === "privacidad";
      modal._botonRetornoDocumentoLegal = boton;
      modal._solicitudDocumentoLegal = (modal._solicitudDocumentoLegal || 0) + 1;
      const solicitud = modal._solicitudDocumentoLegal;
      modal._tituloDocumentoLegal.textContent = traducirTextoInterfaz(esPrivacidad ? "Política de privacidad" : "Términos y condiciones");
      modal._contenidoDocumentoLegal.textContent = traducirTextoInterfaz("Cargando…");
      modal.classList.remove("oculto");
      modal._botonCerrarDocumentoLegal.focus();
      window.addEventListener("keydown", modal._alTeclaDocumentoLegal);
      try {
        const respuesta = await fetch(`${esPrivacidad ? "PrivacyPolicies" : "TermsOfUse"}/${archivos[clave]}.md`, { cache: "no-cache" });
        if (!respuesta.ok) throw new Error(String(respuesta.status));
        const texto = await respuesta.text();
        if (solicitud === modal._solicitudDocumentoLegal) modal._contenidoDocumentoLegal.replaceChildren(renderizarMarkdownSimple(texto));
      } catch (_) {
        if (solicitud === modal._solicitudDocumentoLegal) modal._contenidoDocumentoLegal.textContent = traducirTextoInterfaz("No se pudo cargar el texto. Revisa tu conexión e inténtalo de nuevo.");
      }
    });
  });
}

/**
 * Tarjeta de usuario (arriba de todo en Configuración, siempre abierta): foto, saludo "Hola, Nombre!",
 * correo y, a la derecha, "Cambiar datos" (2026-11-04, parche 6). La foto, el nombre y el botón de
 * cambiar correo viven en la ventana que abre ese botón (abrirModalCambiarDatos).
 */
function renderizarUsuarioAjustes() {
  const tarjeta = document.getElementById("ajuste-usuario");
  if (!tarjeta || !estado.datos) return;
  const perfil = estado.datos.perfil || {};
  const foto = document.getElementById("ajuste-usuario-foto");
  const inicial = document.getElementById("ajuste-usuario-inicial");
  const nombreVisible = perfil.nombre_preferido || perfil.nombre || "";
  pintarAvatarUsuario(foto, inicial, perfil, nombreVisible);
  const saludo = document.getElementById("ajuste-usuario-saludo");
  if (saludo) {
    const primerNombre = nombreVisible.trim().split(/\s+/)[0] || "";
    saludo.textContent = primerNombre
      ? traducirTextoInterfaz("Hola, {nombre}!").replace("{nombre}", primerNombre)
      : traducirTextoInterfaz("Tu perfil");
  }
  const correo = document.getElementById("ajuste-usuario-correo");
  if (correo) correo.textContent = perfil.correo || "";
}
window.renderizarUsuarioAjustes = renderizarUsuarioAjustes;

/** Pone la foto (la elegida o la de Google) o, si no hay o no carga, las iniciales. */
function pintarAvatarUsuario(foto, inicial, perfil, nombreVisible) {
  if (!foto || !inicial) return;
  inicial.textContent = obtenerIniciales(nombreVisible || perfil.correo || "?");
  const src = obtenerFotoPerfil(perfil);
  foto.classList.add("oculto");
  inicial.classList.remove("oculto");
  if (!src) return;
  foto.onload = () => { foto.classList.remove("oculto"); inicial.classList.add("oculto"); };
  foto.onerror = () => { foto.classList.add("oculto"); inicial.classList.remove("oculto"); };
  if (foto.getAttribute("src") !== src) foto.src = src;
  else if (foto.complete && foto.naturalWidth) foto.onload();
  foto.alt = nombreVisible || "Foto de perfil";
}

/**
 * Ventana "Cambiar datos": foto (cambiar / volver a la de Google), nombre editable, correo (solo
 * lectura) y el botón de cambiar correo. El cambio de correo real (migrar la cuenta) necesita
 * verificar el correo nuevo en el servidor y todavía no está disponible: el botón lo avisa.
 */
function abrirModalCambiarDatos() {
  if (!estado.datos) return;
  document.getElementById("modal-cambiar-datos")?.remove();
  const perfil = estado.datos.perfil || (estado.datos.perfil = {});
  const overlay = document.createElement("div");
  overlay.id = "modal-cambiar-datos";
  overlay.className = "modal-overlay";
  overlay.style.zIndex = "900";
  const caja = document.createElement("div");
  caja.className = "glass-card modal-card stack";
  caja.style.cssText = "width:min(100%,440px); gap:14px;";
  caja.setAttribute("role", "dialog");
  caja.setAttribute("aria-modal", "true");
  caja.innerHTML = `
    <h2 style="margin:0;">Datos de tu cuenta</h2>
    <div class="ajuste-usuario-foto-col" style="align-self:center;">
      <button type="button" class="ajuste-usuario-avatar" id="cd-foto-btn" title="Cambiar foto" aria-label="Cambiar foto">
        <img id="cd-foto" class="oculto" alt="" referrerpolicy="no-referrer">
        <span id="cd-inicial" class="ajuste-usuario-inicial" aria-hidden="true"></span>
        <span class="ajuste-usuario-camara" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></span>
      </button>
      <button type="button" class="btn-discreto ajuste-usuario-quitar oculto" id="cd-foto-quitar">Usar la de Google</button>
    </div>
    <label class="stack" style="gap:6px;">
      <span class="form-label">Nombre para saludarte</span>
      <input id="cd-nombre" class="form-input" type="text" maxlength="60" autocomplete="given-name" placeholder="Tu nombre">
    </label>
    <div class="stack" style="gap:6px;">
      <span class="form-label">Correo</span>
      <input id="cd-correo" class="form-input" type="email" readonly tabindex="-1" aria-readonly="true">
      <button type="button" class="btn btn-secondary" id="cd-cambiar-correo">Cambiar correo</button>
    </div>
    <div class="row" style="gap:10px;">
      <button type="button" class="btn btn-secondary" id="cd-cancelar" style="flex:1;">Cancelar</button>
      <button type="button" class="btn btn-primary" id="cd-guardar" style="flex:1;">Guardar</button>
    </div>`;
  overlay.appendChild(caja);
  document.body.appendChild(overlay);

  const inputNombre = caja.querySelector("#cd-nombre");
  inputNombre.value = perfil.nombre_preferido || perfil.nombre || "";
  caja.querySelector("#cd-correo").value = perfil.correo || "";
  const btnQuitar = caja.querySelector("#cd-foto-quitar");
  const pintar = () => {
    const p = estado.datos?.perfil || {};
    pintarAvatarUsuario(caja.querySelector("#cd-foto"), caja.querySelector("#cd-inicial"), p, inputNombre.value.trim() || p.nombre || "");
    btnQuitar.classList.toggle("oculto", !p.foto_personalizada);
  };
  pintar();

  const cerrar = () => { overlay.remove(); document.removeEventListener("keydown", alTecla); };
  const alTecla = (ev) => { if (ev.key === "Escape") cerrar(); };
  document.addEventListener("keydown", alTecla);
  overlay.addEventListener("click", (ev) => { if (ev.target === overlay) cerrar(); });
  caja.querySelector("#cd-cancelar").addEventListener("click", cerrar);

  caja.querySelector("#cd-foto-btn").addEventListener("click", () => {
    elegirYGuardarFotoPerfil((ok, error) => {
      if (ok) { mostrarToast(traducirTextoInterfaz("Foto actualizada")); pintar(); }
      else mostrarToast(traducirTextoInterfaz(error?.message || "No se pudo cambiar la foto"));
    });
  });
  btnQuitar.addEventListener("click", () => {
    guardarFotoPersonalizada(null);
    mostrarToast(traducirTextoInterfaz("Volvió la foto de tu cuenta de Google"));
    pintar();
  });
  caja.querySelector("#cd-cambiar-correo").addEventListener("click", () => {
    mostrarToast(traducirTextoInterfaz("Cambiar el correo requiere verificar el correo nuevo. Esta función llegará pronto."));
  });
  caja.querySelector("#cd-guardar").addEventListener("click", () => {
    const nombre = inputNombre.value.trim().slice(0, 60);
    if (!nombre) { inputNombre.focus(); return; }
    if (nombre !== (estado.datos.perfil.nombre_preferido || "")) {
      estado.datos.perfil.nombre_preferido = nombre;
      sellarTimestamp(estado.datos.perfil);
      marcarCambioPendiente();
      window.renderizarPerfil?.();
      renderizarUsuarioAjustes();
      mostrarToast(traducirTextoInterfaz("Datos guardados"));
    }
    cerrar();
  });
  inputNombre.addEventListener("keydown", (ev) => { if (ev.key === "Enter") caja.querySelector("#cd-guardar").click(); });
}

function inicializarUsuarioAjustes() {
  const tarjeta = document.getElementById("ajuste-usuario");
  if (!tarjeta) return;
  if (!tarjeta.dataset.listo) {
    tarjeta.dataset.listo = "1";
    document.getElementById("btn-ajuste-cambiar-datos")?.addEventListener("click", abrirModalCambiarDatos);
  }
  renderizarUsuarioAjustes();
}

function inicializarAccordionAjustes() {
  const contenedor = document.getElementById("seccion-configuracion");
  if (!contenedor || contenedor.dataset.accordionInit) return;
  contenedor.dataset.accordionInit = "1";
  contenedor.addEventListener("click", (ev) => {
    const cabecera = ev.target.closest(".ajuste-seccion-cabecera");
    if (!cabecera) return;
    cabecera.closest(".ajuste-seccion")?.classList.toggle("colapsada");
  });
}

/**
 * Punto 4 (ronda visual, 2026-09-12): monta un pill switch (ver
 * construirPillSwitchBinario en ui/componentes.js) en el lugar donde hoy
 * vive un checkbox on/off estático de index.html, SIN tener que tocar
 * index.html — se ubica el checkbox viejo por id, se reemplaza su
 * envoltorio (el <label class="switch">...</label> que lo estiliza como
 * interruptor) por el pill switch nuevo la primera vez que corre.
 *
 * Es IDEMPOTENTE a propósito: renderizarAjustes() puede volver a llamarse
 * varias veces en la misma sesión (cambiar de paleta, editar otro campo,
 * etc.), y para ese momento el checkbox de `idViejo` ya no existe en el
 * DOM (se reemplazó la primera vez) — en vez de fallar silenciosamente o
 * reconstruir el pill switch de cero (perdiendo el listener/nodo y
 * parpadeando), en las llamadas siguientes solo se actualiza cuál opción
 * queda marcada .active, buscando el grupo ya montado por `dataAtributo`.
 */
/**
 * Punto 4 (ronda visual, 2026-09-12): monta un pill switch (ver
 * construirPillSwitchBinario en ui/componentes.js) en el lugar donde hoy
 * vive un checkbox on/off estático de index.html, SIN tener que tocar
 * index.html.
 *
 * Ronda 2 (mismo día, feedback directo): "Modo"/"Calidad" ya no van al
 * lado del switch (fila "etiqueta ... switch chico a la derecha", que es
 * como venía el checkbox original) — van APILADOS arriba de un switch que
 * ocupa todo el ancho de la tarjeta ("Solo debe decir: Modo / switch").
 * Para lograr esto sin tocar index.html se sube un nivel más: en vez de
 * reemplazar solo el `<label class="switch">`, se reemplaza toda la FILA
 * que lo contiene (`.closest('.switch').parentElement`, asumiendo que esa
 * fila hoy tiene la etiqueta de texto vieja + el switch como únicos 2
 * hijos — es la estructura típica de estos checkboxes en el proyecto) por
 * una fila nueva (.fila-pill-switch, ver design-system.css) con un caption
 * chico arriba y el pill switch abajo, ancho completo.
 *
 * Sigue siendo IDEMPOTENTE: renderizarAjustes() puede volver a llamarse
 * varias veces en la misma sesión, y para ese momento el checkbox de
 * `idViejo` ya no existe (se reemplazó la primera vez) — en las llamadas
 * siguientes solo se actualiza cuál opción queda .active y la posición del
 * thumb, buscando el grupo ya montado por `dataAtributo`, en vez de
 * reconstruir todo de cero (que perdería el listener y parpadearía).
 */
function montarPillSwitch(idViejo, dataAtributo, tituloCorto, opciones, valorActivo, onCambiar) {
  const existente = document.querySelector(`[data-pill-switch="${dataAtributo}"]`);
  if (existente) {
    const filaExistente = existente.closest(".fila-pill-switch");
    const tituloExistente = filaExistente?.querySelector(".fila-pill-switch-titulo");
    if (tituloExistente) tituloExistente.textContent = traducirTextoInterfaz(tituloCorto);
    existente.querySelectorAll(".pill-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.valor === valorActivo);
      btn.setAttribute("aria-pressed", String(btn.dataset.valor === valorActivo));
      const opcion = opciones.find((o) => o.valor === btn.dataset.valor);
      if (opcion) btn.textContent = traducirTextoInterfaz(opcion.texto);
    });
    const indiceActivo = opciones.findIndex((o) => o.valor === valorActivo);
    const thumb = existente.querySelector(".pill-switch-thumb");
    thumb?.classList.toggle("pill-switch-thumb--derecha", indiceActivo === 1);
    thumb?.classList.toggle("pill-switch-thumb--tercera", indiceActivo === 2);
    return;
  }
  const chkViejo = document.getElementById(idViejo);
  if (!chkViejo) return;
  const switchViejo = chkViejo.closest(".switch") || chkViejo;
  const fila = switchViejo.parentElement || switchViejo;

  const filaNueva = document.createElement("div");
  filaNueva.className = "fila-pill-switch";

  // Con título vacío no se pinta caption: el bloque ya trae su propia etiqueta en el HTML (evita "Calidad" repetido).
  const titulo = document.createElement("span");
  titulo.className = "fila-pill-switch-titulo";
  titulo.textContent = tituloCorto ? traducirTextoInterfaz(tituloCorto) : "";

  const pillSwitch = construirPillSwitchBinario(
    opciones.map((opcion) => ({ ...opcion, texto: traducirTextoInterfaz(opcion.texto) })),
    valorActivo,
    onCambiar
  );
  pillSwitch.dataset.pillSwitch = dataAtributo;

  if (tituloCorto) filaNueva.appendChild(titulo);
  filaNueva.appendChild(pillSwitch);
  fila.replaceWith(filaNueva);
}

/** Ajustes → Animación de apertura: selector entre cargador simple y folder animado. */
function inicializarAjusteIntroApertura() {
  const grupoIntro = document.getElementById("pill-intro-apertura");
  const btnVerNuevo = document.getElementById("btn-intro-ver");
  const cfgActual = estado.datos.configuracion;

  if (grupoIntro) {
    if (cfgActual.animacion_apertura !== undefined) espejarIntroAperturaLocal(cfgActual.animacion_apertura !== false);
    const pintarIntro = () => {
      const activa = introAperturaActivada(cfgActual);
      grupoIntro.querySelectorAll('[data-valor="simple"], [data-valor="folder"]').forEach((btn) => {
        btn.classList.toggle("active", (btn.dataset.valor === "folder") === activa);
      });
    };
    grupoIntro.querySelectorAll('[data-valor="simple"], [data-valor="folder"]').forEach((btn) => {
      btn.onclick = () => {
        const activar = btn.dataset.valor === "folder";
        cfgActual.animacion_apertura = activar;
        espejarIntroAperturaLocal(activar);
        sellarTimestamp(cfgActual);
        marcarCambioPendiente();
        pintarIntro();
      };
    });
    if (btnVerNuevo) {
      btnVerNuevo.onclick = async () => {
        const ok = await verAnimacionIntro(cfgActual);
        if (!ok) mostrarToast("No se puede reproducir ahora (movimiento reducido o carga en curso).");
      };
    }
    pintarIntro();
    return;
  }

  const interruptor = document.getElementById("switch-intro-apertura");
  const bloque = document.getElementById("intro-colores-bloque");
  const bolitas = Array.from(document.querySelectorAll("#intro-colores input[data-intro-color]"));
  const btnPaleta = document.getElementById("btn-intro-colores-paleta");
  const btnOriginal = document.getElementById("btn-intro-colores-original");
  const btnVer = document.getElementById("btn-intro-ver");
  if (!interruptor || !bloque || bolitas.length !== 6 || !btnPaleta || !btnOriginal || !btnVer) return;
  const cfg = estado.datos.configuracion;

  // Lo que dice la cuenta manda sobre el espejo local (p. ej. si se cambió en otro dispositivo).
  if (cfg.animacion_apertura !== undefined) espejarIntroAperturaLocal(cfg.animacion_apertura !== false);
  if (cfg.intro_colores !== undefined) espejarColoresIntroLocal(cfg.intro_colores);

  const guardarEnCuenta = () => {
    sellarTimestamp(cfg);
    marcarCambioPendiente();
  };
  const colorActual = () => bolitas.map((el) => el.value);
  const pintar = () => {
    const activa = introAperturaActivada(cfg);
    interruptor.checked = activa;
    bloque.classList.toggle("deshabilitado", !activa);
    const colores = coloresIntroEfectivos(cfg);
    bolitas.forEach((el, i) => {
      if (document.activeElement !== el) el.value = colores[i];
      el.parentElement.style.background = colores[i];
    });
    btnPaleta.setAttribute("aria-pressed", modoColoresIntro(cfg) === "paleta" ? "true" : "false");
  };

  interruptor.onchange = () => {
    cfg.animacion_apertura = interruptor.checked;
    espejarIntroAperturaLocal(interruptor.checked);
    guardarEnCuenta();
    pintar();
  };
  bolitas.forEach((el) => {
    // Mientras se arrastra el selector solo se actualiza lo local; a la cuenta se sube al soltar.
    el.oninput = () => {
      cfg.intro_colores = { modo: "personalizado", colores: colorActual() };
      espejarColoresIntroLocal(cfg.intro_colores);
      el.parentElement.style.background = el.value;
      btnPaleta.setAttribute("aria-pressed", "false");
    };
    el.onchange = () => {
      guardarEnCuenta();
      pintar();
    };
  });
  btnPaleta.onclick = () => {
    cfg.intro_colores = { modo: "paleta", colores: coloresDePaletaActual() };
    espejarColoresIntroLocal(cfg.intro_colores);
    guardarEnCuenta();
    pintar();
  };
  btnOriginal.onclick = () => {
    cfg.intro_colores = null;
    espejarColoresIntroLocal(null);
    guardarEnCuenta();
    pintar();
  };
  btnVer.onclick = () => {
    verAnimacionIntro(cfg, colorActual());
  };
  pintar();
}

function renderizarAjustes() {
  inicializarAccesoDocumentosLegales();
  inicializarTamanoTextoAjustes();
  inicializarIconosNavAjustes();
  inicializarEstiloGraficoAjustes();
  inicializarBorradoCuentaApp();
  inicializarAccordionAjustes();
  inicializarAsistenteAjustes();
  inicializarBandejaVozAjustes();
  inicializarSelectorLogo();
  aplicarLogoApp();
  inicializarAjusteIntroApertura();
  inicializarUsuarioAjustes();
  // Paletas — cada cuadro muestra su propio color real (punto 3)
  const grid = document.getElementById("grid-paletas");
  grid.innerHTML = "";
  PALETAS_DISPONIBLES.forEach((paleta) => {
    const sw = document.createElement("div");
    sw.className = "palette-swatch" + (paleta === estado.datos.configuracion.paleta ? " selected" : "");
    sw.style.background = paleta === "azucarado"
      ? FONDO_PREVIEW_AZUCARADO
      : `linear-gradient(135deg, ${COLORES_PREVIEW_PALETA[paleta].join(", ")})`;
    sw.style.color = TEXTO_PREVIEW_PALETA[paleta] || "#ffffff";
    sw.setAttribute("data-palette-preview", paleta);
    sw.setAttribute("role", "button");
    sw.setAttribute("tabindex", "0");
    sw.setAttribute("title", paleta.charAt(0).toUpperCase() + paleta.slice(1));
    sw.setAttribute("aria-label", "Paleta " + paleta);
    sw.setAttribute("aria-pressed", String(paleta === estado.datos.configuracion.paleta));
    sw.addEventListener("click", () => {
      estado.datos.configuracion.paleta = paleta;
      aplicarPaleta(paleta, obtenerModoTemaLocal());
      aplicarLogoApp();
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      renderizarAjustes();
    });
    sw.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); sw.click(); } });
    grid.appendChild(sw);
  });

  // v1.13: 15ª opción — "+ Crear mi paleta". Si el usuario ya tiene una
  // guardada, el cuadro muestra su propio degradado (accent1 → accent2) y
  // queda marcado como seleccionado igual que cualquier otra paleta; si
  // todavía no existe, muestra un degradado arcoíris invitando a crearla.
  const personalizada = estado.datos.configuracion.paleta_personalizada;
  const swPersonalizada = document.createElement("div");
  swPersonalizada.className = "palette-swatch ppz-swatch-crear"
    + (estado.datos.configuracion.paleta === "personalizada" ? " selected" : "");
  swPersonalizada.style.background = personalizada
    ? `linear-gradient(135deg, ${personalizada.colores.accent1}, ${personalizada.colores.accent2})`
    : "linear-gradient(135deg, #ef4444, #f59e0b, #22c55e, #06b6d4, #6366f1, #d946ef)";
  swPersonalizada.classList.add(personalizada ? "ppz-swatch-propia" : "ppz-swatch-nueva");
  swPersonalizada.setAttribute("role", "button");
  swPersonalizada.setAttribute("tabindex", "0");
  swPersonalizada.setAttribute("title", personalizada ? "Mi paleta" : "Crear mi paleta");
  swPersonalizada.setAttribute("aria-label", personalizada ? "Mi paleta personalizada" : "Crear mi paleta");
  swPersonalizada.setAttribute("aria-pressed", String(estado.datos.configuracion.paleta === "personalizada"));
  swPersonalizada.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); swPersonalizada.click(); } });
  swPersonalizada.addEventListener("click", () => {
    if (personalizada) {
      // Ya existe una guardada: un clic la activa directamente, igual que
      // cualquier otro cuadro del grid — para editarla de nuevo desde cero
      // se vuelve a entrar por el flujo completo con el botón de abajo.
      estado.datos.configuracion.paleta = "personalizada";
      aplicarPaleta("personalizada", obtenerModoTemaLocal(), personalizada.colores);
      aplicarLogoApp();
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      renderizarAjustes();
    } else {
      iniciarFlujoPaletaPersonalizada({ alGuardar: renderizarAjustes });
    }
  });
  grid.appendChild(swPersonalizada);

  // Botón aparte para volver a editar una paleta personalizada ya guardada
  // (evita perder los ajustes anteriores solo por querer retocar un color).
  if (personalizada) {
    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn btn-secondary ppz-btn-editar";
    btnEditar.textContent = "Editar mi paleta";
    btnEditar.addEventListener("click", () => {
      iniciarFlujoPaletaPersonalizada({ alGuardar: renderizarAjustes });
    });
    const acciones = document.createElement("div");
    acciones.className = "ppz-acciones-paleta";
    acciones.appendChild(btnEditar);

    // Reiniciar: borra la paleta personalizada guardada. Si estaba en uso, vuelve a la paleta por defecto.
    const btnReiniciar = document.createElement("button");
    btnReiniciar.type = "button";
    btnReiniciar.className = "btn btn-secondary ppz-btn-editar ppz-btn-reiniciar";
    btnReiniciar.textContent = "Reiniciar mi paleta";
    btnReiniciar.addEventListener("click", () => {
      if (btnReiniciar.dataset.confirmar !== "1") {
        btnReiniciar.dataset.confirmar = "1";
        btnReiniciar.textContent = "¿Seguro? Toca otra vez para borrarla";
        setTimeout(() => { if (btnReiniciar.isConnected) { delete btnReiniciar.dataset.confirmar; btnReiniciar.textContent = "Reiniciar mi paleta"; } }, 4000);
        return;
      }
      const cfg = estado.datos.configuracion;
      cfg.paleta_personalizada = null;
      try { localStorage.removeItem("tema_paleta_personalizada_colores"); } catch (_) {}
      if (cfg.paleta === "personalizada") {
        cfg.paleta = "azul";
        aplicarPaleta("azul", obtenerModoTemaLocal());
        aplicarLogoApp();
      }
      sellarTimestamp(cfg);
      marcarCambioPendiente();
      renderizarAjustes();
    });
    acciones.appendChild(btnReiniciar);
    grid.appendChild(acciones);
  }

  // Modo de calidad visual: los nombres históricos del checkbox se
  // conservan para localizar y reemplazar su fila en el HTML, pero el valor
  // real vive en localStorage (ver obtenerModoDisenoLocal y schema.js).
  // Leer el antiguo campo sincronizado hacía que un repintado tras cualquier
  // sync devolviera el pill a la opción anterior.
  montarPillSwitch(
    "switch-rendimiento",
    "pill-switch-diseno",
    "",
    [
      { valor: "optimizado", texto: "Optimizado" },
      { valor: "fancy", texto: "Fancy" },
    ],
    obtenerModoDisenoLocal(),
    (valor) => {
      // Calidad visual es una preferencia local del dispositivo. Si se
      // guardaba en configuración sincronizada, el siguiente pull fusionaba
      // el valor anterior y renderizarAjustes devolvía el pill a la opción
      // opuesta, aunque el cambio visual ya se hubiera aplicado.
      const modoDiseno = guardarModoDisenoLocal(valor);
      aplicarModoRendimiento(modoDiseno === "optimizado");
    }
  );

  // Menú lateral: «No contraer» (preferencia local del dispositivo) impide que la barra principal se contraiga nunca.
  // Mismo selector de píldoras que «Calidad», para que se vea igual que el resto de Personalizar.
  montarPillSwitch(
    "switch-no-contraer-menu",
    "pill-switch-menu-lateral",
    "",
    [
      { valor: "auto", texto: "Automático" },
      { valor: "fijo", texto: "No contraer" },
    ],
    menuLateralNoContraer() ? "fijo" : "auto",
    (valor) => fijarMenuLateralNoContraer(valor === "fijo")
  );

  // Switch general de sincronización con Google Calendar (Ajustes
  // Avanzados). Se acepte o no en el onboarding (ver
  // ofrecerActivarSincronizacionCalendario en main.js), queda disponible
  // acá para prender/apagar en cualquier momento. Todo el trabajo real
  // (crear/borrar el calendario secundario, (re)sincronizar Agenda +
  // Resumen Diario en lote) vive en core/notificaciones-calendario.js;
  // este switch solo dispara esas funciones y refleja su resultado.
  // FIX (2026-09-26, ronda 3): volvía a buscar el id viejo
  // "switch-notificaciones-push" (ya no existe en index.html, el real es
  // "switch-sync-calendario") y a llamar a las funciones de Web Push
  // retiradas — mismo bug ya resuelto antes, que volvió a aparecer. Ya no
  // aplica el chequeo de "el navegador no soporta notificaciones push":
  // Calendar entrega el recordatorio nativo del propio calendario.
  const chkNotificaciones = document.getElementById("switch-sync-calendario");
  if (chkNotificaciones) {
    chkNotificaciones.disabled = false;
    chkNotificaciones.checked = sincronizacionCalendarActiva();
    chkNotificaciones.onchange = async () => {
      // Se deshabilita mientras se resuelve la llamada a Google (crear el
      // calendario secundario / borrar lo espejado puede tardar) — vuelve
      // a habilitarse pase lo que pase.
      chkNotificaciones.disabled = true;
      if (chkNotificaciones.checked) {
        const activado = await activarSincronizacionCalendario();
        // Si falta el scope de Calendar, activarSincronizacionCalendario
        // ya mostró el modal bloqueante correspondiente
        // (avisarFaltaPermisoCalendar); si falló por otra razón, ya
        // mostró un toast. Acá solo se destilda el switch para que la UI
        // quede consistente con lo que realmente pasó.
        if (!activado) chkNotificaciones.checked = false;
      } else {
        await desactivarSincronizacionCalendario();
      }
      chkNotificaciones.disabled = false;
      // El switch general habilita/deshabilita los bloques de abajo — se
      // vuelven a pintar acá para que reflejen el nuevo estado al toque,
      // sin esperar a que el usuario navegue fuera y vuelva a Ajustes.
      renderizarNotificacionesRecordatorios();
      renderizarNotificacionesResumenDiario();
    };
  }
  renderizarNotificacionesRecordatorios();
  renderizarNotificacionesResumenDiario();

  // Ronda de ajustes visuales — punto 3: los 2 switches de Agenda que iban
  // acá ("Mostrar días sin eventos ni tareas" y "Mostrar clases ese día en
  // Agenda", agenda_mostrar_dias_vacios/agenda_mostrar_clases) se movieron
  // al modal de Ajustes de Agenda (#modal-agenda-ajustes, ver
  // inicializarFiltrosAgenda en agenda.js) — dejan de existir en esta
  // sección global. Los campos de configuracion siguen siendo los mismos,
  // solo cambió DÓNDE se editan.

  // Tres apariencias: claro, oscuro cromático (el modo oscuro previo) y
  // oscuro profundo. La preferencia se guarda solo en este dispositivo.
  document.querySelectorAll("#selector-modos-apariencia [data-modo-tema]").forEach((btn) => {
    const modo = obtenerModoTemaLocal();
    btn.classList.toggle("active", btn.dataset.modoTema === modo);
    btn.setAttribute("aria-pressed", String(btn.dataset.modoTema === modo));
    btn.onclick = () => {
      guardarModoTemaLocal(btn.dataset.modoTema);
      aplicarPaleta(estado.datos.configuracion.paleta, btn.dataset.modoTema,
        estado.datos.configuracion.paleta === "personalizada" ? personalizada?.colores : undefined);
      aplicarLogoApp();
      document.querySelectorAll("#selector-modos-apariencia [data-modo-tema]").forEach((b) => {
        const activo = b === btn; b.classList.toggle("active", activo); b.setAttribute("aria-pressed", String(activo));
      });
      dispararSyncConAntirrebote();
    };
  });

  // Ajustes por Universidad (2026-08-08): el selector de escala global que
  // vivía acá (#pill-escala-notas, leyendo/escribiendo
  // configuracion.escala_notas_global) se elimina — ese campo ya no existe
  // en el schema (ver migrarDatosAntiguos). La escala ahora es 100% por
  // plan, y se edita dentro de cada tarjeta (ver renderizarNotasAprobacion
  // más abajo, junto a nota de aprobación y redondeo).
  //
  // NOTA para quien toque index.html: el contenedor viejo #pill-escala-notas
  // queda huérfano en el HTML — ya no se busca ni se usa desde acá, se
  // puede borrar del markup con seguridad.

  // Fase 6, punto 5: nota de aprobación por universidad/plan — va justo
  // después de la escala de notas (mismo grupo "académico" dentro del
  // flujo de Ajustes: apariencia arriba, académico en el medio, formato
  // de texto al final).
  renderizarNotasAprobacion();

  // Formato de texto de nombres de materias/carrera (v5 #9)
  const grupoFormato = document.getElementById("pill-formato-texto");
  if (grupoFormato) {
    grupoFormato.querySelectorAll(".pill-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.valor === (estado.datos.configuracion.formato_texto_nombres || "titulo"));
      btn.onclick = () => {
        estado.datos.configuracion.formato_texto_nombres = btn.dataset.valor;
        sellarTimestamp(estado.datos.configuracion);
        marcarCambioPendiente();
        renderizarAjustes();
        if (typeof renderizarPlanEstudios === "function") renderizarPlanEstudios();
      };
    });
  }

  // Moneda preferida (Ajustes generales, 2026-08-10): preferencia GLOBAL
  // del usuario (no por universidad/plan) que usa Finanzas para formatear
  // montos.
  //
  // v1.15.13 (2026-08-10, pedido explícito: "hazlo como un selector...
  // ASEGURATE que mantenga el diseño general de la app como la usan en
  // escala de notas"): con 37 monedas un pill-group de botones sueltos no
  // entra bien en pantalla de teléfono (se desborda / se apila feo). Se
  // reemplaza por el MISMO componente ".select-custom" que ya usa "Escala
  // de notas" más abajo (ver renderizarNotasAprobacion) — botón + lista
  // propia reparentada a document.body, mismo fondo/tipografía/color del
  // tema (viene 100% de design-system.css), sin depender del <select>
  // nativo del navegador. Se construye dinámicamente desde
  // MONEDAS_DISPONIBLES, así la lista puede crecer sin tocar el markup.
  renderizarSelectorMoneda();

  // Ajustes — Horario: configuración de días
  renderizarConfigDiasHorario();

  // Ajustes — Horario: rango de horas visibles en el grid
  renderizarConfigRangoHorasHorario();

  // Ajustes — ocultar botones de navegación principal
  renderizarNavegacionOculta();

  // Ajustes — Finanzas: perfil + interruptores de los 4 módulos (0C)
  renderizarModulosFinanzasAjustes();

  // Ajustes — backup de seguridad rotativo a Drive (frecuencia + estado)
  renderizarSeccionBackupDrive();

  // Ajustes — respaldo de datos (exportar/importar JSON completo)
  renderizarSeccionDatos();

  // Ajustes — liberar espacio (borrado en lote de adjuntos, solo si hay
  // alguno guardado — ver hayAdjuntosGuardados en core/storage/storage-adjuntos.js)
  renderizarSeccionLiberarEspacio();

  actualizarIndicadorSync();
}

/**
 * Ajustes — Selector de moneda preferida (2026-08-10): mismo patrón visual
 * y de comportamiento que el dropdown de "Escala de notas" (ver más abajo,
 * dentro de renderizarNotasAprobacion) — se duplica la lógica en vez de
 * generalizarla a un helper porque los dos vivían en momentos distintos
 * del archivo con datos de origen distintos (uno por plan, este es
 * global); un helper compartido hoy exigiría un refactor más grande que
 * el pedido puntual de "que se vea igual". Si en el futuro aparece un
 * tercer selector custom, ahí sí vale la pena extraer el patrón.
 */
function renderizarSelectorMoneda() {
  const contenedor = document.getElementById("pill-moneda");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const monedaActualId = estado.datos.configuracion.moneda_preferida || "CRC";
  const selectMoneda = document.createElement("select");
  selectMoneda.hidden = true;
  selectMoneda.setAttribute("aria-hidden", "true");
  selectMoneda.tabIndex = -1;
  MONEDAS_DISPONIBLES.forEach((moneda) => {
    const opt = document.createElement("option");
    opt.value = moneda.id;
    opt.textContent = `${moneda.simbolo} ${moneda.etiqueta}`;
    selectMoneda.appendChild(opt);
  });
  selectMoneda.value = monedaActualId;

  const dropdownMoneda = document.createElement("div");
  dropdownMoneda.className = "select-custom";
  const botonMoneda = document.createElement("button");
  botonMoneda.type = "button";
  botonMoneda.className = "form-input select-custom-boton";
  const monedaInicial = MONEDAS_DISPONIBLES.find((m) => m.id === selectMoneda.value);
  botonMoneda.textContent = monedaInicial ? `${monedaInicial.simbolo} ${monedaInicial.etiqueta}` : "Elegir moneda";
  const listaMoneda = document.createElement("ul");
  listaMoneda.className = "select-custom-lista oculto";

  function posicionarListaMoneda() {
    const r = botonMoneda.getBoundingClientRect();
    listaMoneda.style.position = "fixed";
    listaMoneda.style.top = `${r.bottom + 6}px`;
    listaMoneda.style.left = `${r.left}px`;
    listaMoneda.style.width = `${r.width}px`;
  }
  function cerrarListaMoneda() {
    listaMoneda.classList.add("oculto");
    botonMoneda.setAttribute("aria-expanded", "false");
    if (listaMoneda.parentElement === document.body) dropdownMoneda.appendChild(listaMoneda);
    window.removeEventListener("scroll", cerrarSiScrollExternoMoneda, true);
    window.removeEventListener("resize", cerrarListaMoneda);
  }
  function cerrarSiScrollExternoMoneda(e) {
    if (listaMoneda.contains(e.target)) return;
    cerrarListaMoneda();
  }
  function abrirListaMoneda() {
    document.querySelectorAll(".select-custom-lista").forEach((l) => {
      if (l !== listaMoneda) {
        l.classList.add("oculto");
        if (l.parentElement === document.body && l._volverA) l._volverA.appendChild(l);
      }
    });
    listaMoneda._volverA = dropdownMoneda;
    document.body.appendChild(listaMoneda);
    posicionarListaMoneda();
    listaMoneda.classList.remove("oculto");
    botonMoneda.setAttribute("aria-expanded", "true");
    window.addEventListener("scroll", cerrarSiScrollExternoMoneda, true);
    window.addEventListener("resize", cerrarListaMoneda);
  }

  MONEDAS_DISPONIBLES.forEach((moneda) => {
    const item = document.createElement("li");
    item.className = "select-custom-opcion";
    item.textContent = `${moneda.simbolo} ${moneda.etiqueta}`;
    if (moneda.id === selectMoneda.value) item.classList.add("activa");
    item.addEventListener("click", () => {
      selectMoneda.value = moneda.id;
      botonMoneda.textContent = `${moneda.simbolo} ${moneda.etiqueta}`;
      listaMoneda.querySelectorAll(".select-custom-opcion").forEach((li) => li.classList.remove("activa"));
      item.classList.add("activa");
      cerrarListaMoneda();
      selectMoneda.dispatchEvent(new Event("change"));
    });
    listaMoneda.appendChild(item);
  });
  botonMoneda.setAttribute("aria-expanded", "false");
  botonMoneda.addEventListener("click", (e) => {
    e.stopPropagation();
    if (listaMoneda.classList.contains("oculto")) abrirListaMoneda();
    else cerrarListaMoneda();
  });
  document.addEventListener("click", (e) => {
    if (!dropdownMoneda.contains(e.target) && !listaMoneda.contains(e.target)) {
      cerrarListaMoneda();
    }
  });
  selectMoneda.addEventListener("change", () => {
    estado.datos.configuracion.moneda_preferida = selectMoneda.value;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
  });

  dropdownMoneda.appendChild(botonMoneda);
  dropdownMoneda.appendChild(listaMoneda);
  dropdownMoneda.appendChild(selectMoneda);
  contenedor.appendChild(dropdownMoneda);
}

/**
 * Ajustes — Backup de seguridad rotativo a Drive (2026-08-10): elegir la
 * frecuencia e informar cuándo fue el último backup exitoso. El ciclo en
 * sí (crear/rotar backup_reciente.json / backup_anterior.json dentro de
 * AppAcademica/) corre SOLO, enganchado al ciclo normal de sync — ver
 * ejecutarBackupSiToca en core/storage/storage-sync.js. Esta función nunca dispara
 * un backup a mano, solo lee/escribe la preferencia y muestra el estado.
 */
function renderizarSeccionBackupDrive() {
  const contFrecuencia = document.getElementById("pill-frecuencia-backup");
  if (contFrecuencia) {
    contFrecuencia.innerHTML = "";
    const cfgBackup = estado.datos.configuracion.backup_drive || crearBackupDriveDefault();
    contFrecuencia.appendChild(construirSelectCustomAjustes({
      opciones: FRECUENCIAS_BACKUP_DRIVE.map((f) => ({ valor: f.id, etiqueta: f.etiqueta })),
      valorInicial: cfgBackup.frecuencia || "semanal",
      onCambiar: (valor) => {
        estado.datos.configuracion.backup_drive =
          estado.datos.configuracion.backup_drive || crearBackupDriveDefault();
        estado.datos.configuracion.backup_drive.frecuencia = valor;
        sellarTimestamp(estado.datos.configuracion);
        marcarCambioPendiente();
      },
    }));
  }

  const elEstado = document.getElementById("texto-ultimo-backup");
  if (elEstado) {
    const cfgBackup = estado.datos.configuracion.backup_drive;
    elEstado.textContent =
      cfgBackup && cfgBackup.ultimo_backup_iso
        ? `Último backup: ${new Date(cfgBackup.ultimo_backup_iso).toLocaleString()}`
        : "Todavía no se hizo ningún backup automático — se hará en la próxima sincronización.";
  }

  // Botón "Hacer backup ahora" (2026-08-10, pedido explícito): fuerza el
  // mismo ciclo real de rotación (ver forzarBackupManual en
  // core/storage/storage-sync.js), ignorando el intervalo de la frecuencia
  // elegida. A diferencia del backup automático, acá SÍ se avisa el
  // resultado (éxito o error) porque es una acción que la persona pidió a
  // mano y espera confirmación.
  const btnManual = document.getElementById("btn-backup-manual");
  if (btnManual && !btnManual.dataset.enganchado) {
    btnManual.dataset.enganchado = "1";
    btnManual.addEventListener("click", async () => {
      btnManual.disabled = true;
      const textoOriginal = btnManual.textContent;
      btnManual.textContent = "Haciendo backup…";
      try {
        await forzarBackupManual();
        mostrarToast("✓ Backup completado");
        renderizarSeccionBackupDrive();
      } catch (e) {
        console.warn("No se pudo completar el backup manual:", e);
        mostrarToast("No se pudo hacer el backup. Intenta de nuevo.");
      } finally {
        btnManual.disabled = false;
        btnManual.textContent = textoOriginal;
      }
    });
  }
}

/**
 * Ajustes — Respaldo de datos (exportar / importar JSON completo): permite
 * bajar un archivo .json con TODO lo que vive en estado.datos (perfil,
 * configuración, planes, semestres, notas, agenda, profesores, compañeros,
 * adjuntos) y restaurarlo más adelante — mismo archivo que ya usás para
 * respaldos manuales.
 *
 * EXPORTAR es de solo lectura: no muta nada, no pide confirmación.
 *
 * IMPORTAR es DESTRUCTIVO — reemplaza el 100% de estado.datos actual — por
 * eso sigue 4 pasos, en orden, y aborta sin tocar nada si cualquiera falla:
 *   1. Valida que el archivo sea JSON y tenga la forma mínima esperada
 *      (objeto con version_esquema + las colecciones principales) — un
 *      archivo random no debe poder dejar la app en un estado roto a medias.
 *   2. Pide confirmación explícita con window.confirm, dejando clarísimo que
 *      es irreversible y sugiriendo exportar antes por las dudas.
 *   3. Corre migrarDatosAntiguos() sobre el JSON importado ANTES de
 *      aplicarlo — el mismo paso que corre cualquier dato que entra a la
 *      app (cache local o Drive), así un backup viejo (de una versión
 *      anterior del schema) se pone al día solo en vez de faltarle campos
 *      nuevos (ver schema.js).
 *   4. Muta estado.datos EN EL MISMO OBJETO (vacía sus llaves y copia las
 *      nuevas con Object.assign) en vez de reasignar estado.datos =
 *      nuevoObjeto — igual que el resto de la app, que nunca reasigna
 *      estado.datos en ningún lado, solo muta sus propiedades.
 *
 * Después de aplicar, llama a marcarCambioPendiente() (mismo mecanismo que
 * cualquier otro cambio) y recarga la página: reemplazar TODO el estado de
 * punta a punta (agenda, finanzas, horario, comunidad — secciones que este
 * archivo ni siquiera importa) sin recargar implicaría reconstruir a mano
 * el render de cada sección desde acá; recargar es la única forma de
 * garantizar que TODA la UI, no solo Ajustes, quede consistente con los
 * datos nuevos.
 */
const LLAVES_MINIMAS_DATOS_VALIDOS = ["version_esquema", "configuracion", "semestres", "planes_estudio"];

function formatearFechaArchivo(fecha) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
}

function exportarDatos() {
  const datosExportados = JSON.parse(JSON.stringify(estado.datos));
  if (datosExportados.configuracion) delete datosExportados.configuracion.gemini_api_key;
  const json = JSON.stringify(datosExportados);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `academica-backup-${formatearFechaArchivo(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Delay antes de revocar el object URL: algunos navegadores (Safari en
  // particular) cancelan la descarga si se revoca demasiado rápido.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function datosParecenValidos(datos) {
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) return false;
  return LLAVES_MINIMAS_DATOS_VALIDOS.every((llave) => llave in datos);
}

function importarDatosDesdeArchivo(archivo, elEstado) {
  const lector = new FileReader();
  lector.onload = () => {
    let datosImportados;
    try {
      datosImportados = JSON.parse(lector.result);
    } catch (err) {
      elEstado.textContent = "❌ Ese archivo no es un JSON válido. No se tocó nada.";
      return;
    }

    if (!datosParecenValidos(datosImportados)) {
      elEstado.textContent = "❌ Ese archivo no tiene la forma de un respaldo de esta app (le faltan campos básicos). No se tocó nada.";
      return;
    }

    const confirmado = window.confirm(
      "Esto va a REEMPLAZAR TODOS tus datos actuales (planes, semestres, notas, agenda, profesores, todo) por lo que hay en este archivo.\n\n" +
      "Esta acción no se puede deshacer desde la app. Si no exportaste un respaldo de lo que tenés ahora mismo, cancelá y hacelo primero.\n\n" +
      "¿Confirmás que querés continuar?"
    );
    if (!confirmado) {
      elEstado.textContent = "Importación cancelada — no se tocó nada.";
      return;
    }

    try {
      migrarDatosAntiguos(datosImportados);

      Object.keys(estado.datos).forEach((llave) => delete estado.datos[llave]);
      Object.assign(estado.datos, datosImportados);

      marcarCambioPendiente();

      elEstado.textContent = "✅ Datos importados. Recargando...";
      setTimeout(() => window.location.reload(), 700);
    } catch (err) {
      console.error("Error importando datos:", err);
      elEstado.textContent = "❌ Ocurrió un error aplicando el archivo. Por las dudas, recargá la página antes de seguir usando la app.";
    }
  };
  lector.onerror = () => {
    elEstado.textContent = "❌ No se pudo leer el archivo.";
  };
  lector.readAsText(archivo);
}

function renderizarSeccionDatos() {
  const contenedor = document.getElementById("seccion-datos-respaldo");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const panel = document.createElement("div");
  panel.className = "glass-panel";
  panel.style.cssText = "padding:12px; display:flex; flex-direction:column; gap:10px;";

  const explicacion = document.createElement("p");
  explicacion.className = "muted";
  explicacion.style.cssText = "font-size:0.8rem; margin:0;";
  explicacion.textContent = "Exportá un archivo .json con absolutamente todos tus datos (planes, semestres, notas, agenda, profesores, compañeros) para guardarlo como respaldo, o importá uno para restaurarlo.";
  panel.appendChild(explicacion);

  const filaBotones = document.createElement("div");
  filaBotones.style.cssText = "display:flex; gap:8px; flex-wrap:wrap;";

  const btnExportar = document.createElement("button");
  btnExportar.type = "button";
  btnExportar.className = "btn btn-secondary";
  btnExportar.style.cssText = "flex:1 1 160px;";
  btnExportar.textContent = "⬇️ Exportar datos (JSON)";
  filaBotones.appendChild(btnExportar);

  const btnImportar = document.createElement("button");
  btnImportar.type = "button";
  btnImportar.className = "btn btn-danger";
  btnImportar.style.cssText = "flex:1 1 160px;";
  btnImportar.textContent = "⬆️ Importar datos (JSON)";
  filaBotones.appendChild(btnImportar);

  panel.appendChild(filaBotones);

  const inputArchivo = document.createElement("input");
  inputArchivo.type = "file";
  inputArchivo.accept = "application/json,.json";
  inputArchivo.hidden = true;
  panel.appendChild(inputArchivo);

  const estadoTexto = document.createElement("p");
  estadoTexto.className = "muted";
  estadoTexto.style.cssText = "font-size:0.78rem; margin:0; min-height:1em;";
  panel.appendChild(estadoTexto);

  btnExportar.addEventListener("click", () => {
    exportarDatos();
    estadoTexto.textContent = "✅ Descarga iniciada.";
  });

  btnImportar.addEventListener("click", () => {
    estadoTexto.textContent = "";
    inputArchivo.value = "";
    inputArchivo.click();
  });

  inputArchivo.addEventListener("change", () => {
    const archivo = inputArchivo.files && inputArchivo.files[0];
    if (!archivo) return;
    estadoTexto.textContent = "Leyendo archivo...";
    importarDatosDesdeArchivo(archivo, estadoTexto);
  });

  contenedor.appendChild(panel);


}

/**
 * Ajustes — Liberar espacio (borrado en lote de adjuntos): solo se muestra
 * si hayAdjuntosGuardados() dice que hay algo para borrar — si no, el
 * contenedor #seccion-liberar-espacio queda vacío y oculto (ver el "oculto"
 * ya presente en el markup de index.html).
 *
 * Dos modos:
 *   - Por semestre (selector): "Cronograma" (adjuntos de materia —
 *     cronograma, reglas, libros) y "Tareas" (adjuntos de EventoAgenda de
 *     ese semestre) por separado, más un botón "Borrar todo este semestre"
 *     que hace ambos de una.
 *   - Global, sin selector: eventos sueltos (no asociados a ningún
 *     semestre).
 *
 * Cada botón pide confirmación (mismo patrón que el resto de la app,
 * abrirConfirmacion) antes de borrar — es destructivo e irreversible (borra
 * también el archivo real en Drive, no solo la referencia local).
 */
function renderizarSeccionLiberarEspacio() {
  const contenedor = document.getElementById("seccion-liberar-espacio");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  if (!hayAdjuntosGuardados()) {
    contenedor.classList.add("oculto");
    return;
  }
  contenedor.classList.remove("oculto");

  const panel = document.createElement("div");
  panel.className = "glass-panel";
  panel.style.cssText = "padding:12px; display:flex; flex-direction:column; gap:10px;";

  const titulo = document.createElement("span");
  titulo.className = "form-label";
  titulo.textContent = "Liberar espacio";
  panel.appendChild(titulo);

  const explicacion = document.createElement("p");
  explicacion.className = "muted";
  explicacion.style.cssText = "font-size:0.8rem; margin:0;";
  explicacion.textContent =
    "Borra en lote los archivos y enlaces adjuntos que ya no necesitás. Esto borra también el archivo real en tu Drive — no se puede deshacer.";
  panel.appendChild(explicacion);

  const estadoTexto = document.createElement("p");
  estadoTexto.className = "muted";
  estadoTexto.style.cssText = "font-size:0.78rem; margin:0; min-height:1em;";

  function confirmarYBorrar({ titulo, mensaje, accion }) {
    abrirConfirmacion({
      titulo,
      mensaje,
      textoConfirmar: "Borrar",
      onConfirmar: async () => {
        estadoTexto.textContent = "Borrando…";
        try {
          await accion();
          estadoTexto.textContent = "✅ Listo.";
          renderizarSeccionLiberarEspacio();
        } catch (err) {
          console.error("Error liberando espacio:", err);
          estadoTexto.textContent = "❌ No se pudo completar el borrado. Intenta de nuevo.";
        }
      },
    });
  }

  // --- Por semestre ---
  const semestres = obtenerSemestresOrdenCronologico();
  if (semestres.length > 0) {
    const filaSelector = document.createElement("div");
    filaSelector.style.cssText = "display:flex; flex-direction:column; gap:6px;";

    const etiquetaSelector = document.createElement("span");
    etiquetaSelector.className = "muted";
    etiquetaSelector.style.fontSize = "0.78rem";
    etiquetaSelector.textContent = "Por semestre:";
    filaSelector.appendChild(etiquetaSelector);

    const selectSemestre = { value: semestres[0]?.id || null };
    filaSelector.appendChild(construirSelectCustomAjustes({
      opciones: semestres.map((s) => ({ valor: s.id, etiqueta: s.nombre })),
      valorInicial: selectSemestre.value,
      onCambiar: (valor) => {
        selectSemestre.value = valor;
      },
    }));

    const filaBotonesSemestre = document.createElement("div");
    filaBotonesSemestre.style.cssText = "display:flex; gap:8px; flex-wrap:wrap;";

    const btnCronograma = document.createElement("button");
    btnCronograma.type = "button";
    btnCronograma.className = "btn btn-secondary";
    btnCronograma.style.cssText = "flex:1 1 140px;";
    btnCronograma.textContent = "Cronograma";
    btnCronograma.addEventListener("click", () => {
      const semestre = semestres.find((s) => s.id === selectSemestre.value);
      if (!semestre) return;
      confirmarYBorrar({
        titulo: "Borrar adjuntos de Cronograma",
        mensaje: `¿Borrar todos los archivos y enlaces adjuntos del Cronograma (materia) de "${semestre.nombre}"? Esta acción no se puede deshacer.`,
        accion: () => eliminarAdjuntosDeCronogramaDeSemestre(semestre.id),
      });
    });
    filaBotonesSemestre.appendChild(btnCronograma);

    const btnTareas = document.createElement("button");
    btnTareas.type = "button";
    btnTareas.className = "btn btn-secondary";
    btnTareas.style.cssText = "flex:1 1 140px;";
    btnTareas.textContent = "Tareas";
    btnTareas.addEventListener("click", () => {
      const semestre = semestres.find((s) => s.id === selectSemestre.value);
      if (!semestre) return;
      confirmarYBorrar({
        titulo: "Borrar adjuntos de Tareas",
        mensaje: `¿Borrar todos los archivos y enlaces adjuntos de las tareas de "${semestre.nombre}"? Esta acción no se puede deshacer.`,
        accion: () => eliminarAdjuntosDeTareasDeSemestre(semestre.id),
      });
    });
    filaBotonesSemestre.appendChild(btnTareas);

    const btnTodoSemestre = document.createElement("button");
    btnTodoSemestre.type = "button";
    btnTodoSemestre.className = "btn btn-danger";
    btnTodoSemestre.style.cssText = "flex:1 1 140px;";
    btnTodoSemestre.textContent = "Todo el semestre";
    btnTodoSemestre.addEventListener("click", () => {
      const semestre = semestres.find((s) => s.id === selectSemestre.value);
      if (!semestre) return;
      confirmarYBorrar({
        titulo: "Borrar todos los adjuntos del semestre",
        mensaje: `¿Borrar TODOS los archivos y enlaces adjuntos (Cronograma y Tareas) de "${semestre.nombre}"? Esta acción no se puede deshacer.`,
        accion: () => eliminarAdjuntosDeSemestre(semestre.id),
      });
    });
    filaBotonesSemestre.appendChild(btnTodoSemestre);

    filaSelector.appendChild(filaBotonesSemestre);
    panel.appendChild(filaSelector);
  }

  // --- Global, sin selector ---
  const filaGlobal = document.createElement("div");
  filaGlobal.style.cssText = "display:flex; flex-direction:column; gap:6px;";

  const etiquetaGlobal = document.createElement("span");
  etiquetaGlobal.className = "muted";
  etiquetaGlobal.style.fontSize = "0.78rem";
  etiquetaGlobal.textContent = "Eventos sueltos (no asociados a un semestre):";
  filaGlobal.appendChild(etiquetaGlobal);

  const btnEventosSueltos = document.createElement("button");
  btnEventosSueltos.type = "button";
  btnEventosSueltos.className = "btn btn-danger btn-block";
  btnEventosSueltos.textContent = "Borrar adjuntos de eventos sueltos";
  btnEventosSueltos.addEventListener("click", () => {
    confirmarYBorrar({
      titulo: "Borrar adjuntos de eventos sueltos",
      mensaje: "¿Borrar todos los archivos y enlaces adjuntos de eventos que no pertenecen a ningún semestre? Esta acción no se puede deshacer.",
      accion: () => eliminarAdjuntosDeEventosSueltos(),
    });
  });
  filaGlobal.appendChild(btnEventosSueltos);

  panel.appendChild(filaGlobal);
  panel.appendChild(estadoTexto);

  contenedor.appendChild(panel);
}

/**
 * Ajustes por Universidad (2026-08-08) — una tarjeta por CADA plan que el
 * usuario tenga creado (no solo los activos de Modo Hardcore: si mañana
 * reactiva uno, ya tiene todo configurado). Cada tarjeta edita 3 cosas del
 * plan, las 3 con efecto inmediato (sellarTimestamp + marcarCambioPendiente
 * al toque, mismo patrón que el resto de Ajustes):
 *
 *  - Escala de notas (`parametros_universidad.escala_notas`): selector
 *    desplegable con TODAS las opciones de ESCALAS_DISPONIBLES (schema.js).
 *    Reemplaza al viejo pill de escala GLOBAL — ver nota en renderizarAjustes.
 *    Cambiar de escala acá NUNCA reescribe notas ya cargadas: las
 *    asignaciones siguen guardando su nota cruda tal cual se tipeó, y el
 *    motor de cálculo simplemente la reinterpreta contra la escala vigente
 *    en el momento de calcular (ver obtenerEscalaNotasMateria) — por eso el
 *    cambio de escala es reversible infinitas veces sin perder ni corromper
 *    ningún dato ya registrado.
 *
 *  - Nota de aprobación (`parametros_universidad.nota_aprobacion`): el
 *    ALMACENAMIENTO sigue siendo 0-100 SIEMPRE (nota_final de una materia
 *    ya es internamente 0-100 pase lo que pase por la escala de captura —
 *    ver calcularPuntosAsignacion en schema.js), pero la UI ahora la
 *    MUESTRA y la EDITA en la escala elegida en la misma tarjeta.
 *
 *    FIX (reporte "puse escala 0-10 y de 36 pasó a 360"): antes este campo
 *    mostraba/aceptaba SIEMPRE el número crudo en 0-100, sin importar la
 *    escala del select de al lado — así que escribir "7" pensando en una
 *    escala 0-10 en realidad guardaba 7/100 (un 7% de aprobación), y
 *    cualquier lectura posterior contra esa escala multiplicaba en vez de
 *    dividir el número mostrado (36 → 360 es exactamente ×10, el factor
 *    entre 0-100 y 0-10). Ahora `convertirA100`/`convertirDesde100` son el
 *    único punto de conversión entre "lo que se ve" (en la escala activa)
 *    y "lo que se guarda" (siempre 0-100) — ver más abajo.
 *
 *  - Redondeo al 5 más cercano (`parametros_universidad.redondeo_activo`):
 *    switch — existía en el schema desde Fase 6.2 pero nunca tuvo control
 *    en la UI a pesar del comentario "editable en Ajustes".
 *
 *  - "Pasás raspando con": AHORA EDITABLE a mano (antes era de solo
 *    lectura, calculado siempre desde nota_aprobacion). Al escribir un
 *    valor a mano se guarda como override explícito
 *    (`parametros_universidad.raspando_override`, en la MISMA escala que
 *    nota_aprobacion — 0-100 interno, mostrado en la escala activa); al
 *    vaciar el campo, vuelve a calcularse solo desde nota_aprobacion (ver
 *    calcularObjetivoPasarRaspando en schema.js). Esto reabre, a pedido
 *    explícito, la decisión de 2026-08-03 de no tener un número aparte —
 *    ver el comentario en schema.js junto a calcularObjetivoPasarRaspando
 *    para el razonamiento original, que ya no aplica tal cual.
 *
 * LAYOUT (pedido explícito): el switch de redondeo queda SIEMPRE en la
 * misma posición vertical, tanto apagado como encendido — antes vivía
 * junto al texto "Redondear al 5 más cercano" en una fila que solo
 * aparecía cuando había espacio, y el bloque de "Pasás raspando con"
 * empujaba todo hacia abajo al aparecer. Ahora la estructura es fija:
 *   1. Fila superior: "Redondear" + el switch, siempre en el mismo lugar.
 *   2. Fila inferior: "Pasás raspando con" — se muestra/oculta con
 *      classList.toggle("oculto", ...) en vez de sacarla del DOM, así el
 *      switch de arriba nunca se reacomoda cuando esta fila aparece o
 *      desaparece.
 */
function formatearNumeroCorto(numero) {
  const n = Number(numero);
  if (!Number.isFinite(n)) return "—";
  // Fase 6.2: algunas escalas (gpa4) usan 1 decimal con sentido real —
  // toFixed(2) fijo aplastaba esa precisión visualmente sin necesidad
  // (ej. "3.7" se mostraba "3.70", no es un error pero no hace falta).
  // Se conserva el toFixed(2)+Number() de siempre para no romper el
  // formato ya usado en el resto de la tarjeta; solo se le quitan ceros
  // de más al final, igual que antes.
  return Number(n.toFixed(2)).toString();
}

/**
 * FIX (reporte "puse escala 0-10 y de 36 pasó a 360"): `nota_aprobacion`
 * (y ahora `raspando_override`) siempre se GUARDAN en 0-100 — es la unidad
 * interna estable de todo el motor de notas (ver docblock de arriba). Pero
 * mostrarle a la persona ese número crudo sin convertirlo a la escala que
 * ELLA eligió en el selector de al lado no tiene sentido: en una escala
 * 0-10, "nota de aprobación 70" (70/100) debe leerse y escribirse como
 * "7" (7/10), no como "70". Estas dos funciones son el ÚNICO punto de
 * conversión entre "lo que se ve en el input" (en la escala activa) y "lo
 * que se guarda" (siempre 0-100) — todo el resto de la tarjeta pasa por
 * acá, nunca lee/escribe el crudo directo salvo estas dos.
 *
 * "letras" no tiene una conversión numérica razonable (A+/A/A-/... no son
 * un rango 0-N) — para esa escala el campo sigue mostrando/guardando
 * directo en 0-100, sin convertir (mismo comportamiento que ya existía
 * antes de este fix).
 */
function convertirA100(valorEnEscala, escala) {
  const n = Number(valorEnEscala);
  if (!Number.isFinite(n)) return NaN;
  if (!escala || escala.tipo === "letras" || !escala.max) return n;
  return (n / escala.max) * 100;
}
function convertirDesde100(valorEn100, escala) {
  const n = Number(valorEn100);
  if (!Number.isFinite(n)) return NaN;
  if (!escala || escala.tipo === "letras" || !escala.max) return n;
  return (n / 100) * escala.max;
}

function renderizarNotasAprobacion() {
  const contenedor = document.getElementById("seccion-notas-aprobacion");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const planes = estado.datos.planes_estudio || [];
  if (planes.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "muted";
    vacio.style.cssText = "font-size:0.85rem; margin:0;";
    vacio.textContent = "Todavía no tenés ningún plan de estudios creado.";
    contenedor.appendChild(vacio);
    return;
  }

  planes.forEach((plan) => {
    plan.parametros_universidad = plan.parametros_universidad || {};

    const tarjeta = document.createElement("div");
    tarjeta.className = "glass-panel";
    tarjeta.style.cssText = "padding:12px; margin-bottom:10px;";

    const titulo = document.createElement("p");
    titulo.style.cssText = "margin:0 0 8px; font-weight:700; font-size:0.9rem;";
    titulo.textContent = `${plan.universidad.siglas} · ${aplicarFormatoTexto(plan.nombre_carrera)}`;
    tarjeta.appendChild(titulo);

    // Escala activa de ESTE plan — se resuelve una sola vez acá arriba
    // porque tanto el input de aprobación como el de raspando dependen de
    // ella para convertir a/desde 0-100 (ver convertirA100/convertirDesde100).
    let escalaActiva = obtenerEscalaPorId(plan.parametros_universidad.escala_notas ?? 100);

    const fila = document.createElement("div");
    fila.style.cssText = "display:flex; flex-wrap:wrap; gap:10px;";

    // Bloque 1: escala de notas (selector desplegable — NO switch de 2
    // opciones, tiene que caber cualquier cantidad de escalas)
    const bloqueEscala = document.createElement("div");
    bloqueEscala.style.cssText = "flex:1 1 140px;";
    const labelEscala = document.createElement("label");
    labelEscala.className = "muted";
    labelEscala.style.cssText = "display:block; font-size:0.75rem; margin-bottom:4px;";
    labelEscala.textContent = "Escala de notas";
    const selectEscala = document.createElement("select");
    selectEscala.hidden = true;
    selectEscala.setAttribute("aria-hidden", "true");
    selectEscala.tabIndex = -1;
    ESCALAS_DISPONIBLES.forEach((escala) => {
      const opt = document.createElement("option");
      opt.value = String(escala.id);
      opt.textContent = escala.etiqueta;
      selectEscala.appendChild(opt);
    });
    selectEscala.value = String(plan.parametros_universidad.escala_notas ?? 100);

    // v1.15.11 (2026-08-08 — el <select> nativo seguía viéndose feo pese al
    // CSS anterior: el popup de <option> lo pinta cada navegador con SU
    // propio criterio — color-scheme/background-color en <option> es, en la
    // práctica, territorio no confiable entre Chrome/Firefox/Safari. En vez
    // de seguir peleando con eso, el <select> de arriba queda oculto como
    // única fuente de verdad (mantiene .value y dispara 'change' normal,
    // así el resto del archivo no cambia un carácter), y la parte VISIBLE
    // es este botón + lista propios, 100% CSS nuestro — mismo look que
    // cualquier otro elemento del tema, sin sorpresas de navegador.
    const dropdownEscala = document.createElement("div");
    dropdownEscala.className = "select-custom";
    const botonEscala = document.createElement("button");
    botonEscala.type = "button";
    botonEscala.className = "form-input select-custom-boton";
    const escalaInicial = ESCALAS_DISPONIBLES.find((e) => String(e.id) === selectEscala.value);
    botonEscala.textContent = escalaInicial ? escalaInicial.etiqueta : "Elegir escala";
    const listaEscala = document.createElement("ul");
    listaEscala.className = "select-custom-lista oculto";

    // v1.15.12 (2026-08-08 — "la lista no tiene fondo / se mete detrás de
    // la tarjeta siguiente"): las tarjetas usan glass-panel (backdrop-filter),
    // y eso crea un contexto de apilamiento PROPIO por tarjeta — ningún
    // z-index adentro de esta tarjeta puede ganarle a la tarjeta de al
    // lado, sin importar qué tan alto sea (limitación real de CSS, no
    // cuestión de subir el número). La solución es sacar la lista de la
    // tarjeta por completo mientras está abierta: se reparenta a
    // document.body (con posición calculada acá, en JS, según dónde esté
    // el botón en pantalla) y vuelve a su lugar original al cerrarse — así
    // nunca queda flotando huérfana si la sección de Ajustes se
    // re-renderiza mientras está cerrada.
    function posicionarListaEscala() {
      const r = botonEscala.getBoundingClientRect();
      listaEscala.style.position = "fixed";
      listaEscala.style.top = `${r.bottom + 6}px`;
      listaEscala.style.left = `${r.left}px`;
      listaEscala.style.width = `${r.width}px`;
    }
    function cerrarListaEscala() {
      listaEscala.classList.add("oculto");
      botonEscala.setAttribute("aria-expanded", "false");
      if (listaEscala.parentElement === document.body) dropdownEscala.appendChild(listaEscala);
      window.removeEventListener("scroll", cerrarSiScrollExterno, true);
      window.removeEventListener("resize", cerrarListaEscala);
    }
    // FIX (2026-08-08 — "el scroll no funciona, se sale del selector"): el
    // listener de scroll usa capture:true a propósito (scroll no burbujea,
    // así que es la única forma de enterarse de un scroll en CUALQUIER
    // contenedor de la página) — pero eso también lo hace disparar con el
    // scroll INTERNO de la propia lista (su overflow-y:auto), cerrándola
    // apenas la persona intentaba usar la rueda o arrastrar la scrollbar.
    // Este wrapper ignora los eventos que se originan adentro de la lista.
    function cerrarSiScrollExterno(e) {
      if (listaEscala.contains(e.target)) return;
      cerrarListaEscala();
    }
    function abrirListaEscala() {
      // Solo puede haber un dropdown propio abierto a la vez en toda la
      // pantalla — cierra cualquier otro antes de abrir este (incluye
      // repatriar cualquier lista de OTRA tarjeta que haya quedado en body).
      document.querySelectorAll(".select-custom-lista").forEach((l) => {
        if (l !== listaEscala) {
          l.classList.add("oculto");
          if (l.parentElement === document.body && l._volverA) l._volverA.appendChild(l);
        }
      });
      listaEscala._volverA = dropdownEscala;
      document.body.appendChild(listaEscala);
      posicionarListaEscala();
      listaEscala.classList.remove("oculto");
      botonEscala.setAttribute("aria-expanded", "true");
      // Cerrar al hacer scroll de la PÁGINA (adentro o afuera de la
      // tarjeta) o al cambiar el tamaño de ventana — reposicionar en vivo
      // agregaría complejidad para un dropdown que en general se usa y se
      // suelta rápido; cerrar es más predecible que dejarlo desalineado.
      // El scroll DENTRO de la lista (para ver más opciones) queda afuera
      // de esto — ver cerrarSiScrollExterno.
      window.addEventListener("scroll", cerrarSiScrollExterno, true);
      window.addEventListener("resize", cerrarListaEscala);
    }

    ESCALAS_DISPONIBLES.forEach((escala) => {
      const item = document.createElement("li");
      item.className = "select-custom-opcion";
      item.textContent = escala.etiqueta;
      if (String(escala.id) === selectEscala.value) item.classList.add("activa");
      item.addEventListener("click", () => {
        selectEscala.value = String(escala.id);
        botonEscala.textContent = escala.etiqueta;
        listaEscala.querySelectorAll(".select-custom-opcion").forEach((li) => li.classList.remove("activa"));
        item.classList.add("activa");
        cerrarListaEscala();
        // El <select> oculto sigue siendo el dueño real del valor — acá
        // solo se dispara el evento que ya escucha el resto del código,
        // como si el cambio hubiera venido de un <select> normal.
        selectEscala.dispatchEvent(new Event("change"));
      });
      listaEscala.appendChild(item);
    });
    botonEscala.setAttribute("aria-expanded", "false");
    botonEscala.addEventListener("click", (e) => {
      e.stopPropagation();
      if (listaEscala.classList.contains("oculto")) abrirListaEscala();
      else cerrarListaEscala();
    });
    document.addEventListener("click", (e) => {
      if (!dropdownEscala.contains(e.target) && !listaEscala.contains(e.target)) {
        cerrarListaEscala();
      }
    });
    dropdownEscala.appendChild(botonEscala);
    dropdownEscala.appendChild(listaEscala);
    dropdownEscala.appendChild(selectEscala);

    bloqueEscala.appendChild(labelEscala);
    bloqueEscala.appendChild(dropdownEscala);
    fila.appendChild(bloqueEscala);

    // Bloque 2: nota de aprobación — mostrada y editada en la escala
    // activa (ver FIX arriba), guardada siempre en 0-100.
    const bloqueAprobacion = document.createElement("div");
    bloqueAprobacion.style.cssText = "flex:1 1 140px;";
    const labelAprobacion = document.createElement("label");
    labelAprobacion.className = "muted";
    labelAprobacion.style.cssText = "display:block; font-size:0.75rem; margin-bottom:4px;";
    const inputAprobacion = document.createElement("input");
    inputAprobacion.type = "number";
    inputAprobacion.autocomplete = "off";
    inputAprobacion.className = "form-input";
    inputAprobacion.style.width = "100%";

    function actualizarLimitesAprobacion() {
      const esLetras = escalaActiva.tipo === "letras";
      labelAprobacion.textContent = esLetras ? "Nota de aprobación (0–100)" : `Nota de aprobación (0–${formatearNumeroCorto(escalaActiva.max)})`;
      inputAprobacion.min = "0";
      inputAprobacion.max = esLetras ? "100" : String(escalaActiva.max);
      inputAprobacion.step = escalaActiva.paso ? String(escalaActiva.paso) : "0.1";
    }
    actualizarLimitesAprobacion();
    inputAprobacion.value = formatearNumeroCorto(convertirDesde100(plan.parametros_universidad.nota_aprobacion ?? 70, escalaActiva));

    bloqueAprobacion.appendChild(labelAprobacion);
    bloqueAprobacion.appendChild(inputAprobacion);
    fila.appendChild(bloqueAprobacion);

    tarjeta.appendChild(fila);

    // ---------- Fila fija: "Redondear" + switch, SIEMPRE en la misma
    // posición vertical (pedido explícito) — nunca se mueve al aparecer o
    // desaparecer "Pasás raspando con", que ahora vive en su PROPIA fila,
    // debajo, oculta/mostrada con classList.toggle en vez de agregarse o
    // quitarse del DOM. ----------
    const filaRedondeo = document.createElement("div");
    filaRedondeo.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:10px;";

    const labelSwitch = document.createElement("span");
    labelSwitch.style.cssText = "font-size:0.8rem;";
    // Pedido explícito: "Redondear al 5 más cercano" → "Redondear" (el
    // switch, justo al lado, ya deja claro qué se está prendiendo/apagando).
    labelSwitch.textContent = "Redondear";
    const labelToggle = document.createElement("label");
    labelToggle.className = "switch switch-tema";
    const chkRedondeo = document.createElement("input");
    chkRedondeo.type = "checkbox";
    chkRedondeo.checked = plan.parametros_universidad.redondeo_activo !== false;
    const trackRedondeo = document.createElement("span");
    trackRedondeo.className = "track";
    trackRedondeo.innerHTML = '<span class="thumb"></span>';
    labelToggle.appendChild(chkRedondeo);
    labelToggle.appendChild(trackRedondeo);
    filaRedondeo.appendChild(labelSwitch);
    filaRedondeo.appendChild(labelToggle);
    tarjeta.appendChild(filaRedondeo);

    // ---------- Fila propia para "Pasás raspando con" — debajo de la fila
    // fija de arriba, nunca la desplaza. Ahora EDITABLE (pedido explícito):
    // un valor escrito a mano queda como override explícito
    // (raspando_override, en la misma escala 0-100 interna que
    // nota_aprobacion); vaciar el campo vuelve al cálculo automático. ----------
    const bloqueRaspando = document.createElement("div");
    bloqueRaspando.style.cssText = "margin-top:10px;";
    const labelRaspando = document.createElement("label");
    labelRaspando.className = "muted";
    labelRaspando.style.cssText = "display:block; font-size:0.75rem; margin-bottom:4px;";
    labelRaspando.textContent = "Pasás raspando con";
    const inputRaspando = document.createElement("input");
    inputRaspando.type = "number";
    inputRaspando.autocomplete = "off";
    inputRaspando.className = "form-input";
    inputRaspando.style.width = "100%";
    bloqueRaspando.appendChild(labelRaspando);
    bloqueRaspando.appendChild(inputRaspando);
    tarjeta.appendChild(bloqueRaspando);

    function actualizarRaspando() {
      const activo = plan.parametros_universidad.redondeo_activo !== false;
      // classList.toggle("oculto", ...) en vez de sacar el elemento del
      // DOM (antes era display:none inline en un bloque que además vivía
      // en la MISMA fila que el switch, empujándolo hacia abajo al
      // aparecer) — así el layout de arriba (switch de Redondear) nunca
      // se reacomoda, sea cual sea el estado de esta fila.
      bloqueRaspando.classList.toggle("oculto", !activo);
      if (!activo) return;

      const esLetras = escalaActiva.tipo === "letras";
      inputRaspando.min = "0";
      inputRaspando.max = esLetras ? "100" : String(escalaActiva.max);
      inputRaspando.step = escalaActiva.paso ? String(escalaActiva.paso) : "0.1";

      const notaActual = Number(plan.parametros_universidad.nota_aprobacion) || 70;
      const tieneOverride = plan.parametros_universidad.raspando_override !== null
        && plan.parametros_universidad.raspando_override !== undefined;
      const valorEn100 = tieneOverride
        ? plan.parametros_universidad.raspando_override
        : calcularObjetivoPasarRaspando(notaActual);
      // No pisar lo que la persona está escribiendo AHORA MISMO — solo se
      // resincroniza el valor mostrado cuando el campo no tiene foco (ej.
      // al cambiar de escala, o al editar la nota de aprobación desde el
      // otro input).
      if (document.activeElement !== inputRaspando) {
        inputRaspando.value = formatearNumeroCorto(convertirDesde100(valorEn100, escalaActiva));
      }
    }
    actualizarRaspando();

    // ---------- Eventos ----------

    selectEscala.addEventListener("change", () => {
      // Los ids numéricos (7,10,12,...,100) viajan como string en
      // selectEscala.value — hay que volver a Number salvo para "letras"
      // y las escalas gpa*, que son ids de texto. Number("letras") da NaN,
      // así que el chequeo isNaN decide cuál de las dos ramas corresponde.
      const crudo = selectEscala.value;
      const comoNumero = Number(crudo);
      const escalaIdNueva = Number.isNaN(comoNumero) ? crudo : comoNumero;
      const escalaIdVieja = plan.parametros_universidad.escala_notas ?? 100;
      if (escalaIdNueva === escalaIdVieja) return;

      // FIX (2026-08-08 — ronda 4, bug real reportado: "nota en escala 10
      // sigue mostrando 37, no se convirtió" / "puntaje x10"): la versión
      // anterior de este handler NUNCA tocaba las notas ya cargadas —
      // decisión de diseño explícita que en la práctica dejaba las notas
      // viejas sin sentido apenas cambiabas de escala (ver el comentario
      // que reemplaza este). Ahora sí se migran de verdad, ANTES de pisar
      // el id guardado (se necesita la escala VIEJA para saber desde dónde
      // convertir) — ver migrarNotasAsignacionesEscalaPlan en schema.js.
      migrarNotasAsignacionesEscalaPlan(estado.datos, plan.id, escalaIdVieja, escalaIdNueva);

      plan.parametros_universidad.escala_notas = escalaIdNueva;
      escalaActiva = obtenerEscalaPorId(escalaIdNueva);
      sellarTimestamp(plan);
      marcarCambioPendiente();
      // Los DOS campos numéricos de esta tarjeta (aprobación y raspando) se
      // repintan igual que antes — su valor GUARDADO (0-100) no cambió,
      // solo su valor MOSTRADO depende de la escala recién elegida. Las
      // notas de las asignaciones, en cambio, SÍ se migraron arriba porque
      // están guardadas directo en unidades de escala, no en 0-100.
      actualizarLimitesAprobacion();
      inputAprobacion.value = formatearNumeroCorto(convertirDesde100(plan.parametros_universidad.nota_aprobacion ?? 70, escalaActiva));
      actualizarRaspando();
    });

    chkRedondeo.addEventListener("change", () => {
      plan.parametros_universidad.redondeo_activo = chkRedondeo.checked;
      sellarTimestamp(plan);
      marcarCambioPendiente();
      actualizarRaspando();
    });

    inputAprobacion.addEventListener("change", () => {
      let valorEnEscala = Number(inputAprobacion.value);
      const tope = escalaActiva.tipo === "letras" ? 100 : escalaActiva.max;
      if (!Number.isFinite(valorEnEscala)) valorEnEscala = convertirDesde100(70, escalaActiva);
      valorEnEscala = Math.min(Math.max(valorEnEscala, 0), tope);
      inputAprobacion.value = formatearNumeroCorto(valorEnEscala);
      // Conversión a la unidad de guardado (0-100) — ver FIX arriba. Este
      // es el punto exacto donde antes faltaba la conversión y el número
      // se guardaba crudo en la escala equivocada.
      plan.parametros_universidad.nota_aprobacion = convertirA100(valorEnEscala, escalaActiva);
      sellarTimestamp(plan);
      marcarCambioPendiente();
      actualizarRaspando();
    });

    inputRaspando.addEventListener("change", () => {
      const texto = inputRaspando.value.trim();
      if (texto === "") {
        // Campo vaciado a propósito: se vuelve al cálculo automático desde
        // nota_aprobacion — se borra el override en vez de guardar null,
        // así una fusión de sync entre dispositivos ve un campo que
        // realmente dejó de existir, no un null "editado a la nada".
        delete plan.parametros_universidad.raspando_override;
        sellarTimestamp(plan);
        marcarCambioPendiente();
        actualizarRaspando();
        return;
      }
      let valorEnEscala = Number(texto);
      const tope = escalaActiva.tipo === "letras" ? 100 : escalaActiva.max;
      if (!Number.isFinite(valorEnEscala)) {
        actualizarRaspando(); // input inválido: se descarta, se repinta el valor real
        return;
      }
      valorEnEscala = Math.min(Math.max(valorEnEscala, 0), tope);
      inputRaspando.value = formatearNumeroCorto(valorEnEscala);
      plan.parametros_universidad.raspando_override = convertirA100(valorEnEscala, escalaActiva);
      sellarTimestamp(plan);
      marcarCambioPendiente();
    });

    contenedor.appendChild(tarjeta);
  });
}

export {
  renderizarAjustes,
  renderizarSeccionBackupDrive,
  renderizarSeccionLiberarEspacio,
  aplicarModoRendimiento,
  DIAS_SEMANA_CONFIG,
};



