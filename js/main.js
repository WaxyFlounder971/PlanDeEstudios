/* =========================================================================
   ARRANQUE DE LA APP
   Login con Google, decide qué sección mostrar, conecta e inicializa
   todos los demás módulos.
   ========================================================================= */

import { aplicarModoRendimiento, renderizarAjustes } from "./config/config-ajustes.js";
import { inicializarModalEnlace, renderizarEnlacesRapidos } from "./config/config-enlaces.js";
import { aplicarEstiloGrafico } from "./ui/estilo-grafico.js";
import { buscarOCrearArchivoDatos, habiaIniciadoSesionAntes, leerMotivoSesion, registrarMotivoSesion, restaurarRefreshTokenDeRespaldo, cerrarSesionGoogle, hayRetornoRedireccion, inicializarGoogleAuth, iniciarSesionConGoogle, obtenerMetadatosArchivo, obtenerPerfilGoogle } from "./core/auth.js";
import { migrarDatosAntiguos, sellarTimestamp } from "./core/schema.js";
import { fusionarDatos } from "./core/storage/storage-merge.js";
import { actualizarIndicadorSync, asegurarTokenValido, avisarCierreSesionAOtrasPestanas, forzarSincronizacion, haySesionGuardada, recuperarConexionEscalonada, inicializarCanalEntrePestanas, inicializarPullToRefresh, inicializarReconexionAlVolverOnline, inicializarSondeoAlVolver, intentarSincronizar, marcarCambioPendiente, mostrarAvisoReconexion, programarRefrescoProactivo, sincronizarAlIniciar, sondearCambiosRemotos, temporizadorRefrescoProactivo } from "./core/storage/storage-sync.js";
import { borrarCacheLocal, borrarTokenCache, establecerTokenActivo, estado, guardarCacheLocal, guardarRespaldoPendiente, leerCacheLocal, leerRespaldoPendiente, leerTokenCacheValido, resolverAuthListo } from "./core/storage/storage.js";
import { MODO_DEMO, PREVIEW_DEMO, activarEstadoDemo, cargarDatosDemo, registrarAperturaDemo } from "./core/demo-mode.js";
import { configurarCorreoAnalitica, inicializarAnaliticaUso, registrarAnaliticaUso } from "./core/analitica.js";
import { inicializarTutorialDesdeAjustes, mostrarOnboardingNuevoUsuario, mostrarTutorialPrimeraVez } from "./core/onboarding.js";
import { aplicarLogoApp } from "./core/marca.js";
import "./ui/topbar-contexto.js"; // barra superior contextual (solo <900px): Resumen, Asistente y Notas
import { abrirIntroCarga, cancelarIntroCarga, iniciarIntroCarga, introEnCurso } from "./core/intro-apertura.js";
import { inicializarInstalacionApp, mostrarInvitacionInstalacion } from "./core/instalacion-app.js";
import { obtenerIniciales } from "./core/utils.js";
// Sincronización con Google Calendar (2026-08-25, reemplaza Web Push) -
// ver core/notificaciones-calendario.js.
import {
  actualizarResumenDiarioDelDia,
  inicializarModalPermisoCalendario,
  ofrecerActivarSincronizacionCalendario,
} from "./core/notificaciones-calendario.js";
import { inicializarComunidad, renderizarComunidad } from "./comunidad/comunidad.js";
import { renderizarFinanzas } from "./finanzas/finanzas.js";
import { hayBorradorFinanzasPendiente } from "./finanzas/finanzas-semestres.js";
import { inicializarModalCategoria, inicializarModalCategoriaMaterias } from "./plan/plan-categorias.js";
import { inicializarModalDesbloquea, inicializarModalHistorial, inicializarModalRequisito } from "./plan/plan-detalle.js";
import { inicializarModalCrearPlan, inicializarModalMateriaManual, inicializarModalVincularOptativa } from "./plan/plan-esquema.js";
import { inicializarModalEditarPlanInfo, inicializarModalGestionPlanes, renderizarModoHardcore, renderizarSelectorPlan } from "./plan/plan-gestionar.js";
import { inicializarModalCapturasPDF, inicializarModalInstruccionesImportacion } from "./plan/plan-importacion.js";
import { inicializarResponsivoListaPlan, renderizarPlanEstudios } from "./plan/plan-vista-lista.js";
import { renderizarSemestres } from "./semestres/semestres.js";
import { revisarWrappedAutomatico } from "./semestres/semestres-wrapped.js";
import { inicializarModoDesarrollador } from "./core/modo-desarrollador.js";
import { inicializarResumen, renderizarResumen } from "./resumen/resumen.js";
import { inicializarAgenda, renderizarAgenda } from "./agenda/agenda.js";
import "./tiempo-estudio/tiempo-estudio-angosto.js"; // Tiempo <900px: encabezado en la barra superior, barra inferior y "+" flotante
import "./agenda/agenda-angosta.js"; // Agenda <900px: encabezado en la barra superior, barra inferior y "+" flotante
import { inicializarHorario, renderizarHorario } from "./horario/horario.js";
import { inicializarTiempoEstudio, renderizarTiempoEstudio } from "./tiempo-estudio/tiempo-estudio.js";
import { revisarLinkInvitacionAlCargar } from "./tiempo-estudio/tiempo-estudio-competencias.js";
import { procesarAsociacionPendienteDeAmigo, iniciarRefrescoPeriodicoAmigos } from "./horario/horario-amigos.js";
// Asistente IA (Gemini): mismo patrón que horario.js/agenda.js arriba -
// este import no se usa directo acá, existe para que el navegador cargue
// el módulo y su línea `window.renderizarAsistente = renderizarAsistente`
// se ejecute (mostrarSeccion() más abajo la llama vía window, no vía
// import directo, para no acoplar main.js a cada sección una por una).
import "./asistente/asistente.js";
import { inicializarBloqueoScrollModales } from "./ui/modal-scroll.js";
import { abrirConfirmacion, agregarLongPress, inicializarAutoScrollSelectoresEnModales, inicializarBotonesCerrarModal, inicializarLayoutResponsivo, inicializarModalConfirmacion, inicializarNavegacionBotonesMouse, mostrarPantallaCargaSesion as mostrarPantallaCargaSesionBase, mostrarToast, mostrarToastAccion, ocultarPantallaCargaSesion as ocultarPantallaCargaSesionBase, restaurarEstadoSidebar } from "./ui/componentes.js";
import { confirmarUniversidadNoInvertida } from "./ui/aviso-universidad.js";
import { aplicarPaleta, aplicarTemaGuardadoLocalmente, obtenerModoTemaLocal, obtenerModoDisenoLocal, guardarModoTemaLocal } from "./ui/tema.js";
import { inicializarIdiomas, traducirTextoInterfaz } from "./core/i18n.js";
import { inicializarNotas, renderizarNotas } from "./notas/notas.js";

// La vista embebida del onboarding recibe los cambios visuales en vivo para
// evitar reiniciar la demo cada vez que se prueba un tema, color o logo.
if (MODO_DEMO && PREVIEW_DEMO && window.parent !== window) {
  window.addEventListener("message", (evento) => {
    if (evento.origin !== window.location.origin || evento.source !== window.parent
      || evento.data?.type !== "APP_PREVIEW_UPDATE" || !estado.datos?.configuracion) return;
    const { paleta, modo, colores, logo, logoData, calidad, geminiActivo } = evento.data;
    const cfg = estado.datos.configuracion;
    if (typeof paleta === "string") cfg.paleta = paleta;
    if (["light", "dark", "true-dark"].includes(modo)) {
      cfg.modo = modo;
      guardarModoTemaLocal(modo);
    }
    if (colores && typeof colores === "object" && !Array.isArray(colores)) cfg.paleta_personalizada = { ...(cfg.paleta_personalizada || {}), colores };
    if (["folder", "birrete", "personalizado"].includes(logo)) cfg.logo_app = logo;
    cfg.logo_app_url = typeof logoData === "string" && logoData.startsWith("data:image/") ? logoData : null;
    if (PREVIEW_DEMO) cfg.gemini_api_key = geminiActivo ? "PREVIEW_KEY_CONFIGURED" : null;
    if (["optimizado", "fancy"].includes(calidad)) aplicarModoRendimiento(calidad === "optimizado");
    aplicarPaleta(cfg.paleta || "azul", cfg.modo || "dark", cfg.paleta_personalizada?.colores);
    aplicarLogoApp();
  });
}

// Idioma de interfaz local al dispositivo. El idioma español estático es
// el respaldo si el archivo de traducción elegido no existe o está incompleto.
inicializarIdiomas();
inicializarNotas();

/* ===================== PWA: registro del Service Worker ===================== */
/*
   Se registra en el evento 'load' (no en DOMContentLoaded): así el
   registro del SW nunca compite por recursos con el arranque real de la
   app (login, primera carga de datos, etc.), que es justo lo que pide el
   punto 3 del prompt ("verificar que no rompa nada del flujo de
   autenticación ni del arranque normal"). Todo el bloque está guardado
   por el feature-check de arriba, así que en un navegador sin soporte
   simplemente no hace nada - la app sigue funcionando igual que antes,
   solo sin capacidad offline/instalable.

   Flujo de actualización (para que quede documentado en un solo lugar):
     1. El navegador detecta un service-worker.js distinto en el servidor
        (algo cambió) y lo empieza a instalar en segundo plano, en
        paralelo al que ya está activo - esto es 100% nativo del browser,
        no hace falta programarlo.
     2. 'updatefound' avisa que ese SW nuevo se está instalando. Cuando
        termina (state === "installed") Y YA HABÍA un SW controlando esta
        pestaña (navigator.serviceWorker.controller existe), eso significa
        que hay una versión nueva LISTA Y ESPERANDO - se muestra el aviso
        no intrusivo con mostrarToastAccion(). Si "controller" NO existe
        todavía, es la primera instalación de siempre (primera visita del
        usuario a la app) y no hay nada que avisar.
     3. El SW nuevo se queda en estado "esperando" (waiting) sin tomar
        control de nada - NUNCA se llama skipWaiting() de forma automática
        (eso vive del lado del propio service-worker.js, y solo reacciona
        a un mensaje explícito). Si el usuario no hace nada, sigue
        trabajando tranquilo con la versión vieja indefinidamente; no se
        le fuerza ni se le corta nada a mitad de un formulario.
     4. Si el usuario aprieta "Recargar" en el aviso, recién ahí se le
        manda el mensaje SKIP_WAITING al SW en espera. Este toma control
        (evento 'controllerchange') y ahí SÍ se recarga la página una
        única vez, ya con el usuario habiendo dado el visto bueno.
     5. Como esta app puede quedar con la pestaña abierta durante horas
        (mismo motivo que programarRefrescoProactivo() ya contempla para
        el token de Google en storage-sync.js), se le pide al navegador
        que revise si hay una versión nueva cada una hora y también cada
        vez que la pestaña vuelve a primer plano - si no, una
        actualización podría tardar en detectarse hasta el próximo cierre
        y apertura real de la app.
*/
if ("serviceWorker" in navigator && !MODO_DEMO) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then((registro) => {
        registro.addEventListener("updatefound", () => {
          const swInstalando = registro.installing;
          if (!swInstalando) return;
          swInstalando.addEventListener("statechange", () => {
            if (swInstalando.state === "installed" && navigator.serviceWorker.controller) {
              // Solo avisar si esa versión sigue esperando ser activada.
              // Si ya tomó control o el estado cambió durante la instalación,
              // el diálogo sería un falso positivo que interrumpe al usuario.
              setTimeout(() => {
                if (registro.waiting === swInstalando && navigator.serviceWorker.controller) {
                  mostrarAvisoActualizacionObligatoria(registro);
                }
              }, 0);
            }
          });
        });

        // Si el navegador ya tenía una versión esperando (por ejemplo, la
        // pestaña estuvo abierta mientras terminó de instalarse), también
        // se presenta el aviso bloqueante al volver a abrir la app.
        if (registro.waiting && navigator.serviceWorker.controller) {
          mostrarAvisoActualizacionObligatoria(registro);
        }

        setInterval(() => registro.update(), 60 * 60 * 1000); // cada 1h
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") registro.update();
        });
      })
      .catch((e) => {
        // No crítico: la app sigue funcionando 100% normal sin service
        // worker, solo sin capacidad offline/instalable.
        console.warn("No se pudo registrar el service worker:", e);
      });

    // Se dispara una única vez, cuando el SW nuevo por fin toma control
    // tras el SKIP_WAITING que manda el botón "Recargar" de arriba. El
    // guard evita un doble reload si el navegador disparara el evento más
    // de una vez.
    let yaRecargandoPorActualizacion = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (yaRecargandoPorActualizacion) return;
      yaRecargandoPorActualizacion = true;
      window.location.reload();
    });

    // Número de versión en Configuración → pie de página (2026-08-23):
    // se lo pedimos al Service Worker que esté controlando la pestaña
    // (navigator.serviceWorker.ready espera a que haya uno activo, tanto
    // en la primera visita como en cualquier carga posterior) en vez de
    // escribirlo a mano en index.html. Así el único lugar que hay que
    // tocar para subir de versión es la constante VERSION en
    // service-worker.js - index.html y main.js nunca vuelven a
    // necesitar edición manual por esto.
    navigator.serviceWorker.addEventListener("message", (evento) => {
      if (evento.data && evento.data.type === "VERSION") {
        const pie = document.getElementById("pie-version");
        if (pie) pie.textContent = evento.data.version;
      }
    });
    navigator.serviceWorker.ready.then((registro) => {
      registro.active?.postMessage({ type: "GET_VERSION" });
    });
  });
}

/* ---------------------------- Arranque ---------------------------- */

/* --------------------- Intro de apertura (folder) ---------------------
   El cargador de sesión de siempre (#overlay-carga-sesion) sigue igual: estos
   dos envoltorios solo le añaden el folder ENCIMA cuando corresponde (ver
   core/intro-apertura.js). Si la intro está apagada o no aplica, no hacen nada
   más que llamar a las funciones originales.
   - mostrarPantallaCargaSesion(): empieza a cargar -> el folder saca y mete
     sus pestañas en bucle hasta que la app esté lista.
   - ocultarPantallaCargaSesion(): si se oculta SIN que haya app (login, error)
     el folder se retira con un fundido. Dentro de mostrarApp() NO se retira:
     ahí la app sí está lista y es abrirIntroCarga() quien lo abre. */
let dentroDeMostrarApp = false;

function iniciarIntroDeCarga(configuracion) {
  iniciarIntroCarga({
    demo: MODO_DEMO || PREVIEW_DEMO,
    modoOptimizado: obtenerModoDisenoLocal() !== "fancy",
    configuracion,
  });
}

function mostrarPantallaCargaSesion() {
  mostrarPantallaCargaSesionBase();
  iniciarIntroDeCarga(estado.datos?.configuracion);
}

function ocultarPantallaCargaSesion() {
  ocultarPantallaCargaSesionBase();
  if (!dentroDeMostrarApp) cancelarIntroCarga();
}

/* Rendimiento de la intro (2026-10-11).
   El folder se monta y, en el arranque con sesión en caché, mostrarApp() corría EN LA MISMA TAREA:
   el render de todas las secciones bloqueaba el hilo principal ANTES del primer cuadro, así que el
   folder ni se pintaba (pantalla en blanco/congelada) y su animación arrancaba justo al final,
   compitiendo con lo que quedaba por ejecutar. Ahora:
   - trasPrimerPintado(fn): deja que el folder se pinte (lo anima el compositor, no el hilo principal)
     y ENTONCES hace el trabajo pesado: se ve el folder desde el primer instante y sigue moviéndose
     mientras la app se arma. Sin folder activo, fn corre de inmediato (igual que antes).
   - trasLaIntro(fn): lo que abre diálogos o hace trabajo opcional (universidades incompletas,
     Wrapped, onboarding, invitación a instalar) espera a que el folder termine de abrirse en vez
     de competir con sus cuadros. Sin folder activo, fn corre de inmediato (igual que antes). */
function trasPrimerPintado(fn) {
  if (!introEnCurso()) { fn(); return; }
  let hecho = false;
  const correr = () => { if (hecho) return; hecho = true; fn(); };
  requestAnimationFrame(() => setTimeout(correr, 0));
  setTimeout(correr, 150); // si la pestaña pasa a segundo plano rAF no corre: no esperar de más
}

const pendientesTrasIntro = [];
function trasLaIntro(fn) {
  if (introEnCurso()) pendientesTrasIntro.push(fn);
  else fn();
}
function vaciarTrasIntro() {
  pendientesTrasIntro.splice(0).forEach((fn) => {
    try { fn(); } catch (error) { console.error("Tarea posterior a la intro falló:", error); }
  });
}

// El botón de salida de la demo añade este parámetro para que el siguiente
// arranque muestre el login, aunque exista una sesión real guardada en caché.
const FORZAR_LOGIN_DESDE_DEMO = new URLSearchParams(window.location.search).get("salir-demo") === "1";

window.addEventListener("DOMContentLoaded", () => {
  inicializarModoDesarrollador();
  inicializarInstalacionApp();
  if (MODO_DEMO) {
    iniciarAplicacionDemo();
    return;
  }
  // v9.2 (ajuste v1.8.7, punto 6 - pull-to-refresh no funciona en teléfono
  // real aunque sí funciona arrastrando con mouse en compu): esto es
  // consecuencia de un mecanismo del NAVEGADOR que compite con el gesto
  // propio de la app y que las herramientas de emulación táctil de
  // escritorio no reproducen fielmente - el "rebote"/recarga nativa que
  // Chrome/Safari de teléfono activan al arrastrar hacia abajo estando ya
  // en el tope de la página, ANTES incluso de que nuestro pointermove
  // pueda hacer nada. `overscroll-behavior` es la propiedad hecha
  // específicamente para apagar ESE mecanismo del navegador (no tiene
  // relación con touch-action ni con nuestro preventDefault propio, así
  // que no debería competir con el gesto ya arreglado - a diferencia de un
  // intento anterior, el umbral de compromiso de 12px ya está en su lugar,
  // que es lo que de verdad evitaba que este ajuste conviviera bien con la
  // selección de texto). Si el gesto real sigue sin activarse en un
  // teléfono después de esto, lo más probable es que haya un
  // touch-action conflictivo en css/design-system.css - no tengo ese
  // archivo, así que no puedo revisarlo directamente.
  document.documentElement.style.overscrollBehaviorY = "contain";
  document.body.style.overscrollBehaviorY = "contain";

  aplicarTemaGuardadoLocalmente(); // para que no haya "flash" de color al cargar

  const btnLogin = document.getElementById("btn-login-google");
  const textoOriginalBtnLogin = btnLogin.textContent;
  const uaLogin = navigator.userAgent || "";
  const esWebViewMovil = /;\s*wv\)|FBAN|FBAV|Instagram|Line\/|TikTok|MicroMessenger|Snapchat|LinkedInApp|WhatsApp/i.test(uaLogin)
    || (/iPhone|iPad|iPod/i.test(uaLogin) && /AppleWebKit/i.test(uaLogin) && !/Safari/i.test(uaLogin));
  if (esWebViewMovil) document.getElementById("aviso-navegador-integrado")?.classList.remove("oculto");
  // Bug 1 (v8): se define aquí arriba porque alListo (más abajo) la lee, pero
  // su valor real se fija después de leer la caché - como es una closure
  // sobre la variable (no una copia), para cuando alListo se dispare (async,
  // tras cargar el script de Google) ya va a tener el valor correcto.
  let habiaCacheAlCargar = false;

  // Mientras el script de Google no esté listo, el botón queda deshabilitado
  // en vez de fallar en silencio al hacer click (esta espera es la causa
  // raíz de que antes el login fallara "al azar").
  btnLogin.disabled = true;
  btnLogin.textContent = "Cargando inicio de sesión…";

  inicializarGoogleAuth({
    alObtenerToken: onLoginExitoso,
    alListo: async () => {
      // Fix urgente de sesión: si localStorage perdió el refresh_token pero queda su copia, se restaura ANTES de decidir
      // si hay sesión (así no se cae al login). También se pide almacenamiento persistente en cada arranque.
      try { await restaurarRefreshTokenDeRespaldo(); } catch (e) { /* el respaldo nunca debe impedir el arranque */ }
      btnLogin.disabled = false;
      btnLogin.textContent = textoOriginalBtnLogin;
      if (hayRetornoRedireccion()) return; // auth.js ya está canjeando el code
      // Bug 1 (v8): si esta carga viene de una sesión guardada en caché
      // (usuario recurrente), la pantalla de login nunca se muestra y por lo
      // tanto iniciarSesionConGoogle() nunca se llama - sin esto, estado.token
      // se quedaba en null para siempre y la sincronización con Drive jamás
      // se intentaba (fallaba en silencio, sin ningún error en consola).
      // La caché de datos y la sesión de Google son persistencias distintas.
      // Si el navegador limpia app_academica_cache (p. ej. al liberar espacio)
      // pero conserva google_refresh_token, no mostrar el login: recuperar la
      // sesión silenciosamente y volver a cargar los datos desde Drive.
      const haySesionPrevia = habiaCacheAlCargar || haySesionGuardada();
      if (haySesionPrevia) {
        // v9 (punto 2): antes de pedirle nada a Google, se revisa si ya
        // había un access_token cacheado que todavía no expiró. Si lo hay,
        // se usa directamente - CERO llamadas a Google en esta carga. Esto
        // es lo que corrige "cada vez que recargo se abre la pantalla de
        // Google": antes se pedía un token nuevo (aunque fuera en silencio)
        // en cada carga sin revisar primero si el que ya se tenía servía.
        const tokenCache = leerTokenCacheValido();
        if (tokenCache) {
          estado.token = tokenCache.token;
          estado.conexionDrive = "ok";
          programarRefrescoProactivo(Math.round((tokenCache.expiraEn - Date.now()) / 1000));
          resolverAuthListo();
          // v1.15.2: antes esto era `if (estado.pendienteSync)
          // intentarSincronizar();` - solo SUBÍA cambios locales
          // pendientes, nunca bajaba lo que ya hubiera de nuevo en Drive
          // desde otro dispositivo. sincronizarAlIniciar() hace el pull real
          // (y sigue subiendo lo pendiente después, si corresponde).
          if (habiaCacheAlCargar) {
            sincronizarAlIniciar();
          } else {
            onLoginExitoso(tokenCache.token, Math.round((tokenCache.expiraEn - Date.now()) / 1000));
          }
        } else {
          const recuperarSesionGuardada = () => asegurarTokenValido().then((ok) => {
            resolverAuthListo();
            if (ok) {
              if (habiaCacheAlCargar) sincronizarAlIniciar();
              else {
                const tokenRenovado = leerTokenCacheValido();
                if (tokenRenovado) onLoginExitoso(tokenRenovado.token, Math.round((tokenRenovado.expiraEn - Date.now()) / 1000));
              }
            } else if (!habiaCacheAlCargar) {
              if (haySesionGuardada()) {
                // Un fallo temporal del Worker/red NO equivale a cerrar la
                // sesión. Mantener la pantalla de recuperación y reintentar
                // sin obligar a autorizar Google otra vez.
                setTimeout(recuperarSesionGuardada, 15000);
              } else {
                ocultarPantallaCargaSesion();
                avisarMotivoSesionPerdida();
                document.getElementById("pantalla-login").classList.remove("oculto");
              }
            }
          });
          recuperarSesionGuardada();
        }
      } else {
        // No había sesión en caché: recién ACÁ se confirma que de verdad
        // hace falta una acción del usuario, así que es el único momento en
        // que se revela la tarjeta de login real (con el botón) en vez del
        // loader de marca propia que estaba tapándola desde que cargó la
        // página (ver overlay-carga-sesion en index.html). No hay nada que
        // sincronizar todavía, así que la "inicialización de auth" se da
        // por terminada de inmediato.
        ocultarPantallaCargaSesion();
        document.getElementById("pantalla-login").classList.remove("oculto");
        resolverAuthListo();
      }
    },
    alFallar: () => {
      btnLogin.textContent = textoOriginalBtnLogin;
      btnLogin.disabled = false; // se reactiva para permitir reintentar
      // El script de Google nunca cargó: si esta carga NO venía de una
      // sesión en caché, no hay forma de seguir sin una acción del usuario
      // (reintentar), así que se revela la tarjeta de login real acá
      // también, igual que en el camino "sin caché" de arriba.
      if (!habiaCacheAlCargar) {
        ocultarPantallaCargaSesion();
        document.getElementById("pantalla-login").classList.remove("oculto");
      }
      const aviso = document.getElementById("aviso-login-bloqueado");
      aviso.textContent =
        "No se pudo cargar el inicio de sesión de Google. Revisa tu conexión a internet y recarga la página.";
      aviso.classList.remove("oculto");
      // Sin esto, si el script de Google nunca carga, authListo se queda
      // pendiente para siempre y cualquier intento de sync/sondeo quedaría
      // esperando indefinidamente en vez de simplemente no tener nada que
      // hacer sin token.
      // FIX: antes, con sesión en caché, aquí se marcaba "desconectado" sin intentar nada. Renovar el token va por el
      // Worker y NO necesita el script de Google, así que se intenta igual; el estado lo decide asegurarTokenValido.
      estado.conexionDrive = "ok";
      actualizarIndicadorSync();
      resolverAuthListo();
      if (habiaCacheAlCargar) {
        asegurarTokenValido().then((ok) => { if (ok) sincronizarAlIniciar(); });
      }
    },
    alRechazarPermiso: (motivo) => {
      // FIX (bug reportado: "no le da permisos la primera vez y se rompe el
      // inicio de sesión"): el temporizador arrancado por
      // programarAvisoLoginBloqueado() en el click seguía corriendo en
      // segundo plano aunque Google SÍ hubiera respondido (con un rechazo
      // de permiso). Si el usuario tardaba más de 6s en cerrar el popup de
      // consentimiento, ese temporizador disparaba después y pisaba este
      // aviso -el correcto, "te faltó aceptar Drive"- con el mensaje
      // genérico de "VPN/bloqueador de anuncios", que no tenía nada que
      // ver con lo que en verdad pasó. Se cancela aquí explícitamente,
      // igual que ya hacía ocultarAvisoLoginBloqueado() en el camino de
      // éxito.
      clearTimeout(temporizadorAvisoLogin);
      if (!estado.datos) { ocultarPantallaCargaSesion(); document.getElementById("pantalla-login").classList.remove("oculto"); }
      // FIX (2026-08-25): clearTimeout arriba solo cancela el timer si
      // TODAVÍA no disparó - si el usuario tardó más de 6s en el popup real
      // de Google (algo normal, no un bloqueo), el banner de "VPN/bloqueador
      // de anuncios" ya puede estar visible en pantalla para cuando este
      // callback corre. Sin esto, quedaba mostrado AL MISMO TIEMPO que el
      // aviso de acá abajo - dos mensajes contradictorios juntos, ninguno
      // de los dos siendo realmente lo que pasó.
      document.getElementById("aviso-login-bloqueado").classList.add("oculto");
      btnLogin.textContent = textoOriginalBtnLogin;
      btnLogin.disabled = false;
      const aviso = document.getElementById("aviso-permiso-rechazado");
      // Ajuste (v8): mensaje específico cuando sí se completó el login pero
      // sin la casilla de Drive marcada, para que quede claro qué faltó.
      // FIX (2026-08-25, MIGRACIÓN oauth code+refresh_token): "canje_fallido"
      // es un caso DISTINTO - el usuario SÍ aceptó el permiso de Drive
      // (auth.js ya revisó eso antes de intentar el canje), lo que falló fue
      // la llamada POST /oauth/exchange contra el Worker (caído, con un
      // endpoint que no responde, sin red, etc.). Antes esto reusaba el
      // mensaje genérico de "te faltó aceptar Drive", que es literalmente
      // falso en este caso y no le da al usuario ninguna pista real de qué
      // pasó ni qué reintentar.
      if (motivo === "fallo_canje_code") {
        aviso.textContent =
          "Aceptaste el permiso de Google Drive correctamente, pero no se pudo completar la conexión con el servidor de la app. Puede ser un problema temporal de conexión - espera un momento y vuelve a intentarlo. Si sigue fallando, avisa a soporte.";
      } else if (motivo === "permiso_drive_no_otorgado") {
        aviso.textContent =
          "No se completó el inicio de sesión: aceptaste tu cuenta de Google pero no marcaste el permiso de Google Drive, que es obligatorio para poder guardar tus datos. Vuelve a intentarlo y esta vez acepta también el permiso de Drive.";
      } else {
        aviso.textContent =
          "No se completó el inicio de sesión: para usar la app necesitas aceptar el permiso de Google Drive. Vuelve a intentarlo y acepta el permiso cuando Google te lo pida.";
      }
      aviso.classList.remove("oculto");
    },
  });

  // Punto 8: el click debe llamar iniciarSesionConGoogle() de forma directa
  // e inmediata (sin async/await de por medio) para no romper el gesto de
  // usuario en navegadores móviles.
  btnLogin.addEventListener("click", () => {
    ocultarAvisoLoginBloqueado();
    iniciarSesionConGoogle();
    programarAvisoLoginBloqueado();
  });

  document.getElementById("btn-logout").addEventListener("click", pedirConfirmacionCerrarSesion);
  document.getElementById("btn-logout-popover").addEventListener("click", pedirConfirmacionCerrarSesion);
  // Ajuste 1: ya no hay botón separado de sincronizar; el propio indicador
  // reacciona a mantener-presionado (~500ms) o clic derecho.
  agregarLongPress(document.getElementById("indicador-sync"), forzarSincronizacion);
  // FIX 2026-09-27: este archivo tenía su PROPIO listener de "online" acá,
  // duplicado con el que ya registra inicializarReconexionAlVolverOnline()
  // (storage-sync.js, ver más abajo). El de acá llamaba a
  // intentarSincronizar() directo, sin pasar por mostrarIndicadorConexion -
  // así que al reconectar, el indicador se saltaba el amarillo
  // "Reconectando" y podía terminar en cualquier estado según cuál de los
  // 2 listeners terminara corriendo último. Se deja un solo punto de
  // verdad para "qué pasa cuando vuelve la conexión".

  // Aviso NATIVO del navegador (no personalizable, restricción de seguridad)
  // si se intenta recargar/cerrar la pestaña con cambios sin sincronizar.
  window.addEventListener("beforeunload", (e) => {
    if (window.__redirigiendoALogin) return; // login por redirección: los cambios ya están en la caché local
    if (estado.pendienteSync || hayBorradorFinanzasPendiente()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  inicializarLayoutResponsivo();
  inicializarModalEnlace();
  inicializarModalConfirmacion();
  inicializarNavegacionSecciones();
  // v2.8.9 (punto 10): botones "atrás"/"adelante" de un mouse de 5 botones
  // navegan entre secciones - se registra acá, junto al resto de
  // inicializaciones de gestos/eventos globales del arranque (mismo
  // criterio que agregarLongPress unas líneas arriba), y ANTES de
  // mostrarApp()/mostrarSeccion() más abajo, aunque no depende de que la
  // app ya esté visible (solo agrega un listener global de document, sin
  // tocar nada del DOM que dependa de haber iniciado sesión).
  inicializarNavegacionBotonesMouse();
  // Comunidad - Parte 3: se inyecta ANTES de inicializarBotonesCerrarModal()
  // (así sus 2 modales dinámicos también reciben el botón "✕" automático) y
  // ANTES del posible mostrarApp() por caché unas líneas más abajo (así
  // #seccion-comunidad ya existe si esa es la última sección que el usuario
  // tenía activa).
  inicializarComunidad();
  inicializarResumen();
  inicializarAgenda();
  inicializarHorario();
  // Tiempo de Estudio (Parte 1): se inicializa acá (junto al resto de
  // secciones) y no de forma lazy, porque el indicador persistente
  // (badge-tiempo-estudio) debe quedar suscrito al motor del timer desde el
  // arranque - tiene que poder aparecer en CUALQUIER sección, no solo
  // cuando se entra a "Tiempo de Estudio" por primera vez.
  inicializarTiempoEstudio();
  inicializarBotonesCerrarModal();
  inicializarAutoScrollSelectoresEnModales();
  inicializarBloqueoScrollModales();
  inicializarPullToRefresh();

  const cache = FORZAR_LOGIN_DESDE_DEMO ? null : leerCacheLocal();
  if (FORZAR_LOGIN_DESDE_DEMO) {
    const destino = new URL(window.location.href);
    destino.searchParams.delete("salir-demo");
    window.history.replaceState({}, "", destino.href);
  }
  // Intro de apertura: con sesión previa (caché o guardada) la app va a
  // cargar sí o sí, así que el folder arranca ya. Sin sesión no se monta: lo
  // que sigue es la pantalla de login (ahí lo arranca el login real).
  if ((cache && cache.datos) || haySesionGuardada()) iniciarIntroDeCarga(cache?.datos?.configuracion);
  if (cache && cache.datos) {
    // Ya había una sesión local: mostramos la app de inmediato (offline-first).
    // estado.token queda en null aquí a propósito - se obtiene en segundo
    // plano en alListo() de arriba, vía asegurarTokenValido(), sin
    // bloquear el primer render de la app.
    habiaCacheAlCargar = true;
    estado.datos = migrarDatosAntiguos(cache.datos);
    estado.fileId = cache.fileId;
    // storage.js persiste el indicador junto con los datos; restaurarlo es
    // indispensable para que offline-first no trate cambios locales como
    // si ya se hubieran guardado en Drive.
    estado.pendienteSync = Boolean(cache.pendienteSync);
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    trasPrimerPintado(mostrarApp);
  }

  document.getElementById("btn-reconectar-sesion").addEventListener("click", () => {
    // FIX 2026-09-25 v2 (pedido explícito: "sin tener que estar dándole a
    // Google continuar... que se guarde la sesión"): MIGRACIÓN 2026-08-25
    // asumía que este botón solo podía aparecer cuando de verdad no
    // quedaba ningún refresh_token utilizable, así que iba derecho al login
    // interactivo con popup real. Eso dejó de ser cierto: desde el fix de
    // manejarFalloDeRed (storage-sync.js), la píldora también se prende
    // ante CUALQUIER fallo de red pasajero - casos en los que el
    // refresh_token sigue perfecto y ni hace falta molestar a Google. Ahora
    // se chequea primero (haySesionGuardada(), síncrono, sin red): si hay
    // sesión guardada, se reintenta en silencio (asegurarTokenValido, nunca
    // abre ventanas) y listo - sin popup, sin "Continuar". Solo si de
    // verdad no queda ninguna sesión guardada (o el Worker ya la invalidó,
    // ver borrarRefreshTokenGoogle en asegurarTokenValido) se cae al login
    // completo, llamado de forma DIRECTA (sin await antes) para no romper
    // el gesto de usuario en navegadores móviles.
    document.getElementById("modal-sin-conexion").classList.add("oculto");

    // 2026-10-05: si la recuperación escalonada ya agotó las vías silenciosas,
    // este toque ES el gesto que Google exige: login directo, sin await antes.
    if (estado.requiereRenovarLogin) {
      document.getElementById("pill-sin-conexion").classList.add("oculto");
      iniciarSesionConGoogle();
      return;
    }

    if (haySesionGuardada()) {
      mostrarToast("Reconectando…");
      recuperarConexionEscalonada().then((ok) => {
        if (ok) {
          if (estado.pendienteSync) intentarSincronizar();
          else sondearCambiosRemotos();
        } else if (estado.requiereRenovarLogin) {
          mostrarToast("Toca Reconectar otra vez para renovar tu sesión de Google.");
          document.getElementById("modal-sin-conexion").classList.remove("oculto");
        } else {
          // Si Google confirmó invalid_grant, asegurarTokenValido ya quitó
          // el refresh_token. En ese caso los reintentos automáticos no
          // pueden recuperar esta sesión: hay que pedir una autorización
          // interactiva en un nuevo toque (el popup debe nacer de un gesto
          // directo para que navegadores móviles no lo bloqueen).
          mostrarToast(
            haySesionGuardada()
              ? "No se pudo conectar con Drive ahora. La app seguirá intentando cuando vuelva la conexión."
              : "La sesión de Google venció. Toca Reconectar otra vez para volver a autorizar Drive."
          );
        }
        // Si falló, la píldora se queda encendida sola (mostrarAvisoReconexion
        // ya corrió dentro de asegurarTokenValido) y los reintentos
        // automáticos (online/9s/45s) van a seguir probando sin más toques.
      });
      return;
    }

    // Sin refresh_token guardado: no hay nada que reintentar en silencio,
    // hace falta el login completo. Acá sí se oculta la píldora de una,
    // porque el popup de Google va a reemplazar la pantalla por completo.
    document.getElementById("pill-sin-conexion").classList.add("oculto");
    iniciarSesionConGoogle();
  });

  // Punto 4: el indicador del sidebar (>=900px) también sirve de botón de
  // reconexión directo cuando está en el 3er estado ("Sin conexión con
  // Drive - toca para reconectar"), sin pasar por ningún modal - ahí ya es
  // chico y discreto de por sí, no hace falta la explicación extra.
  document.getElementById("indicador-sync").addEventListener("click", () => {
    if (estado.conexionDrive === "desconectado") {
      document.getElementById("btn-reconectar-sesion").click();
    }
  });

  // 2026-09-24: la píldora de móvil, en cambio, abre el modal con la
  // explicación tranquila en vez de reconectar directo al primer toque -
  // pedido explícito (que "sentirse offline" no dé la sensación de que algo
  // se rompió). "Reconectar" real queda un toque más adentro, en el modal.
  document.getElementById("pill-sin-conexion").addEventListener("click", () => {
    document.getElementById("modal-sin-conexion").classList.remove("oculto");
  });
  document.getElementById("btn-cerrar-modal-sin-conexion").addEventListener("click", () => {
    document.getElementById("modal-sin-conexion").classList.add("oculto");
  });

  // FIX 2026-09-25 v2 (pedido explícito: "que se guarde la sesión"): antes
  // acá se registraba cerrarSesion() como hook para que storage-sync.js
  // pudiera forzar un cierre de sesión automático tras varios fallos
  // seguidos de reconexión. Ese mecanismo se quitó (ver manejarFalloReconexion
  // en storage-sync.js): ya nunca se cierra la sesión sola por reintentos
  // fallidos, así que este registro ya no hace falta.

  // Bug 1 (v8): reintento periódico - antes, si un intento de sincronización
  // fallaba (token vencido, red inestable, etc.), no volvía a intentarse
  // hasta el próximo cambio del usuario o el próximo evento "online". Esto
  // cubre el caso de que la app se quede abierta sin que el usuario edite
  // nada más, pero con cambios (o una reconexión) todavía pendientes.
  // FIX 2026-09-28 (pedido explícito: "máximo máximo 30 segundos para
  // actualizar, nunca diferencias entre dispositivos"): 45s por sí solo ya
  // superaba el tope pedido en el peor caso (un fallo justo después de un
  // tick espera casi los 45s completos hasta el próximo). Bajado a 20s.
  // Además, antes este tick solo reintentaba la SUBIDA (intentarSincronizar);
  // si lo que fallaba era la BAJADA (ej. este dispositivo no tiene cambios
  // propios pendientes, pero tampoco se enteró de un cambio remoto por lo
  // que sea), no había ninguna red de contención acá - dependía enteramente
  // del sondeo de 9s. Ahora este tick también sondea, como respaldo
  // adicional con un timer independiente.
  setInterval(() => {
    if (estado.pendienteSync || !estado.token) intentarSincronizar();
    sondearCambiosRemotos();
  }, 20000);

  // v9 (punto 5 - sondeo multi-dispositivo): cada ~9s revisa SOLO el
  // modifiedTime del archivo en Drive (llamada barata, ver
  // obtenerMetadatosArchivo en auth.js) para detectar cambios guardados
  // desde otro dispositivo/pestaña. Se registra aquí, en el arranque, sin
  // depender de ningún gesto del usuario (a diferencia del pull-to-refresh,
  // que es un mecanismo aparte). Antes esta función existía en auth.js pero
  // nunca se llamaba desde ningún lado - por eso los cambios de un
  // dispositivo nunca llegaban al otro.
  setInterval(sondearCambiosRemotos, 9000);

  // v9.3: fuerza un sondeo inmediato al volver a esta pestaña (ver
  // comentario en inicializarSondeoAlVolver, storage-sync.js) - es lo que
  // evita que datos viejos en memoria pisen lo último guardado desde otro
  // dispositivo mientras esta pestaña estuvo minimizada/en segundo plano.
  inicializarSondeoAlVolver();

  // Bug 2, punto 1 (2026-09-04): el comentario de arriba ("hasta el próximo
  // evento 'online'") daba por hecho que este listener ya existía - nunca
  // se había llegado a registrar. Sin esto, recuperar la conexión no
  // disparaba nada por sí solo: había que esperar hasta 45s (el retry
  // periódico) o 9s (el sondeo) para que la app se enterara. Ahora se
  // reintenta apenas el navegador confirma que la conexión volvió, sin que
  // el usuario tenga que tocar nada.
  inicializarReconexionAlVolverOnline();

  // Blindaje 2026-09-17 (puntos 1.3 y 3.4): canal entre pestañas del mismo
  // navegador - una pestaña avisa a las demás cuando sube datos nuevos a
  // Drive (para que la de atrás no siga editando sobre un estado viejo) y
  // cuando se cierra sesión (para que ninguna quede sincronizando con un
  // token muerto). Degrada a no-op si el navegador no tiene
  // BroadcastChannel, ver storage-sync.js.
  inicializarCanalEntrePestanas();
});

async function iniciarAplicacionDemo() {
  try {
    // La demo nunca montaba el folder (solo el flujo con sesión/login lo hacía): por eso en demo
    // se veía siempre el cargador viejo. Se omite solo en la vista previa embebida (iframe).
    if (!PREVIEW_DEMO) {
      iniciarIntroDeCarga();
      await new Promise(trasPrimerPintado);
    }
    const datos = await cargarDatosDemo();
    activarEstadoDemo(datos);
    // Métricas agregadas: apertura, secciones y categorías de acciones;
    // nunca contenido ni datos académicos del visitante.
    void registrarAperturaDemo();
    configurarCorreoAnalitica("");
    inicializarAnaliticaUso();
    estado.token = null;
    estado.fileId = null;
    estado.datos = datos;
    estado.pendienteSync = false;
    estado.conexionDrive = "ok";
    estado.ultimoModifiedTimeConocido = null;
    aplicarTamanoTexto(estado.datos);
    aplicarEstiloIconosNav(estado.datos);
    aplicarEstiloGrafico(estado.datos);
    iniciarAnchoSidebarAutomatico();
    // El arranque normal también registra navegación y eventos de cada
    // módulo. La demo omite deliberadamente auth/sync, así que inicializa
    // aquí solo las piezas de interfaz que necesita para funcionar.
    inicializarLayoutResponsivo();
    inicializarModalEnlace();
    inicializarModalConfirmacion();
    inicializarNavegacionSecciones();
    inicializarNavegacionBotonesMouse();
    inicializarComunidad();
    inicializarResumen();
    inicializarAgenda();
    inicializarHorario();
    iniciarRefrescoPeriodicoAmigos();
    inicializarTiempoEstudio();
    inicializarBotonesCerrarModal();
    inicializarAutoScrollSelectoresEnModales();
  inicializarBloqueoScrollModales();
    document.title = PREVIEW_DEMO ? "App Académica" : "Demo Académico";
    document.getElementById("pantalla-login")?.classList.add("oculto");
    document.querySelectorAll('#app-shell img[alt="Logo App Académica"]').forEach((logo) => {
      logo.alt = PREVIEW_DEMO ? "Logo App Académica" : "Logo Demo Académico";
      const titulo = logo.closest("h3");
      if (titulo) {
        const texto = titulo.querySelector(".texto");
        if (texto) {
          texto.textContent = PREVIEW_DEMO ? "App Académica" : "Demo Académico";
        } else {
          const nodoTexto = [...titulo.childNodes].find((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.textContent.trim());
          if (nodoTexto) nodoTexto.textContent = PREVIEW_DEMO ? " App Académica" : " Demo Académico";
        }
      }
    });
    const panelConfiguracion = document.getElementById("seccion-configuracion");
    if (!PREVIEW_DEMO && panelConfiguracion && !document.getElementById("demo-funciones-simuladas")) {
      const tarjeta = document.createElement("section");
      tarjeta.id = "demo-funciones-simuladas";
      tarjeta.className = "glass-card stack";
      tarjeta.innerHTML = '<h2 style="margin:0">Funciones de demostración</h2><p class="muted" style="margin:0">Los datos de esta sección son de ejemplo. Los cambios se quedan en esta pestaña y se descartan al recargar.</p><div class="row" style="flex-wrap:wrap;gap:8px"><span class="badge badge-warning">Notificaciones: simuladas</span><span class="badge badge-info">Analítica: uso agregado por sección</span><span class="badge badge-purple">Gemini: opcional, clave temporal</span></div><p class="muted" style="margin:0;font-size:.84rem">La demo cuenta aperturas, secciones y categorías de acciones de forma agregada, sin asociarlas a una cuenta ni guardar contenido de materias, tareas o mensajes. Gemini solo se consulta si introduces tu propia clave; esa clave y el historial se borran al recargar.</p>';
      panelConfiguracion.insertBefore(tarjeta, panelConfiguracion.firstChild);
    }
    const btnBorrarDemo = document.getElementById("btn-borrar-cuenta-app");
    btnBorrarDemo?.closest(".glass-card")?.classList.add("oculto");
    const backupDemo = document.getElementById("btn-backup-manual");
    if (backupDemo) { backupDemo.disabled = true; backupDemo.title = "No disponible en modo demo"; }
    const syncCalendar = document.getElementById("switch-sync-calendario");
    if (syncCalendar) { syncCalendar.disabled = true; syncCalendar.title = "Simulado en modo demo"; }
    const indicador = document.getElementById("indicador-sync");
    if (indicador) { indicador.textContent = "Demo · cambios temporales"; indicador.removeAttribute("title"); }
    // La demo reutiliza las mismas acciones de salida que la app normal.
    // El arranque de demo omite el bloque de autenticación, así que sus
    // listeners se conectan aquí y ambos botones regresan al login real.
    document.getElementById("btn-logout")?.addEventListener("click", salirDeDemo);
    document.getElementById("btn-logout-popover")?.addEventListener("click", salirDeDemo);
    mostrarApp();
    const indicadorDemo = document.getElementById("indicador-sync");
    if (indicadorDemo) indicadorDemo.textContent = "Demo · cambios temporales";
  } catch (error) {
    console.error("No se pudo iniciar la demo:", error);
    ocultarPantallaCargaSesion();
    document.getElementById("app-shell")?.classList.add("oculto");
    document.getElementById("pantalla-login")?.classList.remove("oculto");
    const aviso = document.getElementById("aviso-login-bloqueado");
    if (aviso) {
      aviso.replaceChildren();
      const detalle = document.createElement("span");
      detalle.textContent = `No se pudo cargar la demo: ${error?.message || "error inesperado"}`;
      const reintentar = document.createElement("button");
      reintentar.type = "button";
      reintentar.className = "btn btn-secondary btn-block";
      reintentar.textContent = "Reintentar demo";
      reintentar.addEventListener("click", () => {
        const destino = new URL(window.location.href);
        destino.searchParams.set("demo", "1");
        destino.searchParams.delete("salir-demo");
        window.location.assign(destino.href);
      });
      aviso.append(detalle, reintentar);
      aviso.classList.remove("oculto");
    }
  }
}

/* ============== Arranque de los módulos del Plan de Estudios ==============
 * v11 (migración a módulos): antes era el propio
 * window.addEventListener("DOMContentLoaded", …) al final de plan.js. Se
 * mantiene como un segundo listener separado (en vez de fusionarlo a mano
 * con el de arriba) para no arriesgar el orden/las dependencias del
 * arranque de login mientras se migraba la estructura de archivos. */
window.addEventListener("DOMContentLoaded", () => {
  // v1.14.2: cada inicialización va en su propio try/catch - antes, un solo
  // error en cualquiera de estas (ej. un id que no existe en el HTML) hacía
  // que TODAS las que venían después de esa línea nunca se ejecutaran (un
  // throw sin capturar corta el resto del bloque), rompiendo "la mayoría de
  // los botones" por un solo bug puntual. Ahora, si una falla, se avisa en
  // consola con su nombre y las demás igual se inicializan con normalidad.
  [
    inicializarModalCrearPlan,
    inicializarModalCategoria,
    inicializarModalCategoriaMaterias,
    inicializarModalMateriaManual,
    inicializarModalVincularOptativa,
    inicializarModalGestionPlanes,
    inicializarModalEditarPlanInfo,
    inicializarModalDesbloquea,
    inicializarModalInstruccionesImportacion,
    inicializarModalCapturasPDF,
    inicializarModalRequisito,
    inicializarModalHistorial,
    inicializarResponsivoListaPlan,
    inicializarModalCompletarUniversidades,
    // 2026-08-26: mismo patrón que inicializarModalCompletarUniversidades
    // de arriba - modal bloqueante propio, ver core/notificaciones-calendario.js.
    inicializarModalPermisoCalendario,
  ].forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error(`[main.js] Falló ${fn.name}() al inicializar - el resto de los modales se inicializó igual:`, e);
    }
  });
});

/* ------------------------------ Login ------------------------------ */

let temporizadorAvisoLogin = null;

function programarAvisoLoginBloqueado() {
  clearTimeout(temporizadorAvisoLogin);
  temporizadorAvisoLogin = setTimeout(() => {
    const aviso = document.getElementById("aviso-login-bloqueado");
    if (!aviso) return;
    // Si auth.js ya mostró el error real de Google, no lo pisa con el genérico.
    if (!aviso.classList.contains("oculto")) return;
    aviso.textContent =
      "Google todavía no respondió. Revisa tu conexión e inténtalo de nuevo.";
    aviso.classList.remove("oculto");
  }, 6000);
}

function ocultarAvisoLoginBloqueado() {
  clearTimeout(temporizadorAvisoLogin);
  const aviso = document.getElementById("aviso-login-bloqueado");
  if (aviso) aviso.classList.add("oculto");
  const avisoPermiso = document.getElementById("aviso-permiso-rechazado");
  if (avisoPermiso) avisoPermiso.classList.add("oculto");
}

async function onLoginExitoso(token, expiresIn) {
  ocultarAvisoLoginBloqueado();
  establecerTokenActivo(token, expiresIn);
  // Este login es la primera vez que la app sabe si hay token o no en esta
  // carga (no venía de una sesión en caché) - resuelve authListo aquí por
  // si algún sondeo/sincronización quedó esperándola.
  resolverAuthListo();
  // Login real recién completado: se usa el mismo loader de marca propia
  // del arranque en vez de mostrarCargando() (los "3 puntitos" genéricos)
  // mientras se trae el archivo de datos de Drive - pedido explícito de que
  // esta espera puntual no se vea "como el default de carga".
  mostrarPantallaCargaSesion();
  // v8.3: le pide al navegador que este sitio quede en la lista de
  // almacenamiento "persistente" (no elegible para borrado automático por
  // presión de espacio) - reduce el riesgo de que un móvil borre la sesión
  // en caché sin que el usuario haya cerrado sesión a propósito.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  try {
    const datosLocalesPrevios = estado.datos;
    const fileIdLocalPrevio = estado.fileId;
    const correoLocalPrevio = String(datosLocalesPrevios?.perfil?.correo || "").trim().toLocaleLowerCase("en-US");
    const pendientesLocalesPrevios = estado.pendienteSync;
    const { fileId, datos, esArchivoNuevo } = await buscarOCrearArchivoDatos(token);
    estado.fileId = fileId;
    const remotoMigrado = migrarDatosAntiguos(datos);
    const perfilGoogle = await obtenerPerfilGoogle(token);
    const correoCuenta = String(perfilGoogle?.correo || "").trim().toLocaleLowerCase("en-US");
    const cuentaLocalInciertaODistinta = Boolean(correoLocalPrevio && correoLocalPrevio !== correoCuenta);
    if (cuentaLocalInciertaODistinta) {
      // Nunca mezclar una caché de otro usuario dentro del archivo Drive de
      // la cuenta actual. Si tenía cambios, separarlos bajo su propio email
      // para recuperarlos cuando vuelva esa cuenta.
      if (pendientesLocalesPrevios) {
        guardarRespaldoPendiente(correoLocalPrevio, datosLocalesPrevios, fileIdLocalPrevio);
      }
      estado.datos = null;
      estado.pendienteSync = false;
    }
    const respaldoPendiente = correoCuenta ? leerRespaldoPendiente(correoCuenta) : null;

    // v1.15 (FIX bug crítico "se me borró todo lo de PC al abrir en el
    // teléfono"): antes esta línea era `estado.datos = migrarDatosAntiguos
    // (datos)` - un reemplazo TOTAL, sin comparar nada. Si este dispositivo
    // ya traía algo cargado en estado.datos (offline-first: el bloque de
    // "const cache = leerCacheLocal()" de más arriba ya corrió mostrarApp()
    // con la caché local ANTES de que este login terminara), ese reemplazo
    // ciego pisaba lo local con lo remoto sin importar cuál era más nuevo.
    // Ahora, si ya había algo cargado (offline-first) Y el archivo de Drive
    // ya existía de antes (no se acaba de crear ahora mismo), se FUNDE por
    // entidad - cada materia/semestre/plan gana según su propio
    // `_actualizadoEn` real (ver storage-merge.js), nunca por "quién llegó
    // último a escribir". Si es la primera vez que este usuario entra
    // (archivo recién creado) o este dispositivo no tenía nada cargado
    // todavía, no hay nada con qué fundir y se usa lo remoto tal cual.
    if (respaldoPendiente) {
      const localPendiente = migrarDatosAntiguos(respaldoPendiente.datos);
      estado.datos = esArchivoNuevo ? localPendiente : fusionarDatos(localPendiente, remotoMigrado);
      estado.pendienteSync = true;
    } else if (estado.datos && !esArchivoNuevo) {
      estado.datos = fusionarDatos(estado.datos, remotoMigrado);
    } else {
      estado.datos = remotoMigrado;
    }
    // Recupera el timer global tras autenticar y fundir el estado de Drive.
    // Su reloj usa timestamps y sobrevive al cierre de sesión en este
    // dispositivo, así que se reconcilia sin detenerlo ni reiniciarlo.
    window.sincronizarTimerDesdeDatosCompartidos?.();

    // Punto 6: nombre + foto de perfil de Google.
    if (perfilGoogle) {
      estado.datos.perfil.nombre = perfilGoogle.nombre;
      estado.datos.perfil.foto_url = perfilGoogle.foto_url;
      estado.datos.perfil.correo = perfilGoogle.correo || estado.datos.perfil.correo;
    }

    estado.pendienteSync = true;
    guardarCacheLocal();
    // v1.15: si la fusión de arriba encontró entidades locales más
    // recientes que las de Drive (ej. cambios hechos offline en este mismo
    // dispositivo antes de este login), esas entidades quedaron en
    // estado.datos pero Drive todavía no las tiene - hay que subirlas. Sin
    // esto, quedarían fundidas solo en memoria/caché local y nunca
    // llegarían a Drive ni a los demás dispositivos.
    intentarSincronizar();

    // Punto 5: fija la base de comparación del sondeo multi-dispositivo con
    // la versión que se acaba de leer/crear, para no confundirla luego con
    // un cambio hecho desde otro dispositivo.
    try {
      const meta = await obtenerMetadatosArchivo(token, fileId);
      estado.ultimoModifiedTimeConocido = meta.modifiedTime;
    } catch (e) {
      // No crítico: si falla, el primer sondeo simplemente fija la base.
    }
    mostrarApp();

    // Sincronización con Google Calendar - onboarding (2026-08-25,
    // reemplaza a Web Push): se ofrece la primera vez que este
    // usuario abre la app por primera vez. La marca vive en configuración
    // de la cuenta (Drive), para no repetir el diálogo en otros dispositivos.
    // A diferencia del viejo mecanismo, esto NO depende de que el navegador
    // soporte notificaciones (era
    // `soportaNotificacionesPush()`) ni de `Notification.permission` - la
    // sincronización con Calendar no usa la API de Notification del
    // navegador en absoluto, así que esos 2 checks ya no aplican y se
    // eliminan sin reemplazo (ofrecerActivarSincronizacionCalendario ya
    // revisa por su cuenta si el usuario otorgó el scope de Calendar antes
    // de hacer nada, y no hace nada si no lo otorgó). La marca se guarda
    // aunque se acepte, rechace o cierre el diálogo. El
    // switch de Ajustes Avanzados sigue disponible siempre
    // para prender/apagar a mano (ver config-ajustes.js). Se dispara
    // después de mostrarApp() y sin `await`: es un diálogo de confirmación
    // no bloqueante, no debe demorar la entrada a la app.
    if (estado.datos.configuracion.sincronizacion_calendario_ofrecida !== true) {
      estado.datos.configuracion.sincronizacion_calendario_ofrecida = true;
      sellarTimestamp(estado.datos.configuracion);
      marcarCambioPendiente();
      ofrecerActivarSincronizacionCalendario();
    }

    // Resumen Diario - contenido real del día + renovación del horizonte
    // de la recurrencia (2026-08-26, reportado: "llena el calendario hasta
    // que me muera" + "debería decir qué es el resumen, no un texto fijo").
    // Se llama una vez por carga; la propia función se deduplica sola
    // contra configuracion.resumen_diario_actualizado_el para no pegarle a
    // la API de Calendar más de una vez por día. Sin await: best-effort,
    // no debe demorar la entrada a la app (mismo criterio que la línea de
    // arriba).
    actualizarResumenDiarioDelDia();
  } catch (e) {
    // v1.15.1 (fix real del reporte "inicio sesión y como que no inicia,
    // tengo que recargar y volver a intentar"): antes este try no tenía
    // catch. Si buscarOCrearArchivoDatos (o cualquier llamada a Drive de
    // aquí adentro) fallaba por una red inestable o un error pasajero de
    // Google, el error quedaba como un rechazo de promesa sin atrapar:
    // mostrarApp() nunca se llegaba a llamar (está más abajo en el mismo
    // try), así que la pantalla de login se quedaba ahí sin ningún aviso,
    // y el botón de login no se reactivaba. La única forma de recuperarse
    // era recargar toda la página y volver a intentar - y como casi
    // siempre era un fallo pasajero, el segundo intento sí funcionaba,
    // dando la falsa impresión de que "se arregló solo". Ahora se avisa
    // explícitamente qué pasó y se deja el botón listo para reintentar
    // de inmediato, sin recargar nada.
    console.error("No se pudo completar el inicio de sesión (falló la conexión con Drive):", e);
    const btnLoginEl = document.getElementById("btn-login-google");
    if (btnLoginEl) btnLoginEl.disabled = false;
    const aviso = document.getElementById("aviso-login-bloqueado");
    if (aviso) {
      aviso.textContent =
        "No se pudo completar el inicio de sesión: falló la conexión con Google Drive. Revisa tu internet e intenta de nuevo (no hace falta recargar la página).";
      aviso.classList.remove("oculto");
    }
  } finally {
    ocultarPantallaCargaSesion();
  }
}

/**
 * Universidad - separación nombre_completo/siglas (2026-08-22, Parte 0).
 *
 * `revisarUniversidadesIncompletas()`: se llama al final de mostrarApp().
 * Busca planes con `universidad.siglas === ""` (dejados así a propósito
 * por migrarDatosAntiguos en core/schema.js) y, si encuentra alguno,
 * arma una fila editable por plan dentro del modal bloqueante y lo
 * muestra. Si no hay ninguno incompleto, no hace nada - la inmensa
 * mayoría de las cargas de la app pasan por acá sin efecto visible.
 *
 * `inicializarModalCompletarUniversidades()`: se llama una sola vez al
 * arrancar (ver lista de inicializadores en DOMContentLoaded) - solo
 * engancha el listener del botón "Guardar", que lee TODAS las filas
 * presentes en ese momento (pueden ser varias, una por plan afectado) y
 * las persiste de una sola vez.
 *
 * El modal es intencionalmente imposible de saltar: sin "X" (ver
 * exclusión en inicializarBotonesCerrarModal, ui/componentes.js), sin
 * click-afuera (nunca se registra ese listener acá, a diferencia del
 * resto de los modales de la app) y con el botón "Guardar" deshabilitado
 * hasta que TODAS las filas tengan ambos campos no vacíos.
 */
function inicializarModalCompletarUniversidades() {
  document.getElementById("btn-guardar-completar-universidades").addEventListener("click", async () => {
    const btnGuardar = document.getElementById("btn-guardar-completar-universidades");
    const filas = Array.from(document.querySelectorAll("#lista-completar-universidades .fila-completar-universidad"));

    // Validación de siglas/nombre invertidos (aviso bloqueante de 5 s, ver
    // ui/aviso-universidad.js). Se revisan TODAS las filas una por una ANTES
    // de escribir nada en los planes, así el guardado sigue siendo de una
    // sola vez (todo o nada) aunque haya varios avisos seguidos. El botón se
    // deshabilita mientras tanto contra dobles clicks.
    const resueltas = [];
    btnGuardar.disabled = true;
    try {
      for (const fila of filas) {
        const plan = estado.datos.planes_estudio.find((p) => p.id === fila.dataset.planId);
        if (!plan) continue;
        const revisada = await confirmarUniversidadNoInvertida({
          siglas: fila.querySelector(".input-completar-siglas").value,
          nombre_completo: fila.querySelector(".input-completar-nombre").value,
          nombrePlan: plan.nombre_carrera,
        });
        resueltas.push({ plan, revisada });
      }
    } finally {
      btnGuardar.disabled = false;
    }

    resueltas.forEach(({ plan, revisada }) => {
      plan.universidad.nombre_completo = revisada.nombre_completo;
      plan.universidad.siglas = revisada.siglas;
      // FIX sync: cada plan se funde por su propio _actualizadoEn
      // (fusionarPlan en storage-merge.js) - sin sellar acá, el llenado
      // se perdería en el próximo sync igual que otros bugs ya
      // documentados en este archivo (ver comentarios de plan-esquema.js
      // y plan-gestionar.js sobre el mismo patrón).
      sellarTimestamp(plan);
    });
    marcarCambioPendiente();
    document.getElementById("modal-completar-universidades").classList.add("oculto");
    renderizarSelectorPlan();
    renderizarModoHardcore();
    if (typeof renderizarPlanEstudios === "function") renderizarPlanEstudios();
    if (typeof renderizarSemestres === "function") renderizarSemestres();
  });
}

function revisarUniversidadesIncompletas() {
  const incompletos = (estado.datos.planes_estudio || []).filter((p) => !p.universidad.siglas);
  if (incompletos.length === 0) return;

  const cont = document.getElementById("lista-completar-universidades");
  const btnGuardar = document.getElementById("btn-guardar-completar-universidades");
  cont.innerHTML = "";

  function actualizarHabilitado() {
    const todasCompletas = Array.from(cont.querySelectorAll(".fila-completar-universidad")).every(
      (fila) =>
        fila.querySelector(".input-completar-nombre").value.trim() &&
        fila.querySelector(".input-completar-siglas").value.trim()
    );
    btnGuardar.disabled = !todasCompletas;
  }

  incompletos.forEach((plan) => {
    const fila = document.createElement("div");
    fila.className = "fila-completar-universidad stack";
    fila.style.cssText = "gap:8px; padding:10px; border:1px solid var(--color-borde); border-radius:10px;";
    fila.dataset.planId = plan.id;

    const etiquetaPlan = document.createElement("p");
    etiquetaPlan.className = "muted";
    etiquetaPlan.style.margin = "0";
    etiquetaPlan.textContent = plan.nombre_carrera;
    fila.appendChild(etiquetaPlan);

    const campoNombre = document.createElement("div");
    const labelNombre = document.createElement("span");
    labelNombre.className = "form-label";
    labelNombre.textContent = "Nombre completo";
    const inputNombre = document.createElement("input");
    inputNombre.type = "text";
    inputNombre.className = "form-input input-completar-nombre";
    // Precargado con el nombre_completo que ya trae de la migración (el
    // string viejo tal cual estaba guardado) - el usuario solo tiene que
    // revisarlo/corregirlo si hace falta, no escribirlo de cero.
    inputNombre.value = plan.universidad.nombre_completo || "";
    campoNombre.appendChild(labelNombre);
    campoNombre.appendChild(inputNombre);
    fila.appendChild(campoNombre);

    const campoSiglas = document.createElement("div");
    const labelSiglas = document.createElement("span");
    labelSiglas.className = "form-label";
    labelSiglas.textContent = "Siglas";
    const inputSiglas = document.createElement("input");
    inputSiglas.type = "text";
    inputSiglas.className = "form-input input-completar-siglas";
    inputSiglas.placeholder = "Ej. TEC";
    campoSiglas.appendChild(labelSiglas);
    campoSiglas.appendChild(inputSiglas);
    fila.appendChild(campoSiglas);

    inputNombre.addEventListener("input", actualizarHabilitado);
    inputSiglas.addEventListener("input", actualizarHabilitado);

    cont.appendChild(fila);
  });

  actualizarHabilitado();
  document.getElementById("modal-completar-universidades").classList.remove("oculto");
}

/**
 * Deep links por query param - ambos se limpian enseguida (`replaceState`)
 * para que un refresh posterior no vuelva a saltar de sección solo:
 *   "?abrir=agenda"  - notificación push vieja (Web Push, dada de baja
 *                       2026-08-25, ver 'notificationclick' en
 *                       service-worker.js - ese archivo no se revisó en
 *                       esta sesión, puede tener código muerto si seguía
 *                       generando este link).
 *   "?abrir=resumen" - (2026-08-25) el `source.url` del evento recurrente
 *                       del Resumen Diario en el calendario secundario de
 *                       Google (ver sincronizarResumenDiario en
 *                       core/notificaciones-calendario.js) - al tocar la
 *                       alarma nativa del calendario, el sistema operativo
 *                       abre esta URL en el navegador.
 *
 * FIX 2026-09-26 (reportado: "toco 'Ver origen' en la notificación de
 * Calendar y no pasa absolutamente nada"): esta lógica vivía SOLO adentro
 * de mostrarApp(), que corre una única vez al arrancar la página (caché o
 * login). En Android, tocar el link de una notificación con la PWA/pestaña
 * de esta app ya abierta de fondo normalmente NO dispara una carga nueva
 * de página (ni DOMContentLoaded ni un mostrarApp() nuevo) - el sistema
 * simplemente trae al frente la pestaña/actividad ya existente, que sigue
 * viva con la URL vieja en memoria y nunca se entera de que se tocó un
 * link con un query param distinto. Se factorea esta lógica a su propia
 * función para poder volver a llamarla, además de desde mostrarApp(),
 * desde los listeners de 'pageshow' y 'visibilitychange' agregados más
 * abajo - ambos SÍ disparan cuando una pestaña/actividad ya abierta vuelve
 * a primer plano, con `window.location.search` ya actualizado si el
 * navegador llegó a procesar la navegación (aunque sea sin recarga
 * completa). Si el sistema operativo directamente ignora el link y ni
 * siquiera actualiza la URL de la pestaña existente, esto no alcanza a
 * arreglarlo - es una limitación del lado del SO/navegador, no de este
 * código; lo único adicional que se podría intentar es registrar un
 * Web Share Target / intent-filter más agresivo del lado del manifest,
 * fuera del alcance de este archivo.
 */
function procesarDeepLinkAbrir() {
  const parametroAbrir = new URLSearchParams(window.location.search).get("abrir");
  if (parametroAbrir === "agenda") {
    mostrarSeccion("agenda");
    window.history.replaceState({ ...(window.history.state || {}), appNav: true, appSeccion: "agenda" }, "", window.location.pathname);
  } else if (parametroAbrir === "resumen") {
    mostrarSeccion("resumen");
    window.history.replaceState({ ...(window.history.state || {}), appNav: true, appSeccion: "resumen" }, "", window.location.pathname);
  }
}

// Re-chequeo defensivo del deep link (ver comentario de procesarDeepLinkAbrir
// arriba) para cuando la pestaña/PWA ya estaba abierta y el tap de la
// notificación solo la trae al frente sin recargar la página entera.
window.addEventListener("pageshow", procesarDeepLinkAbrir);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") procesarDeepLinkAbrir();
});

function mostrarApp() {
  dentroDeMostrarApp = true;
  try {
    mostrarAppInterno();
  } finally {
    dentroDeMostrarApp = false;
    // La app ya está pintada (o falló): se abre el folder, si había uno cargando.
    // Cuando termina (o se salta) se ejecuta lo que esperaba (trasLaIntro).
    Promise.resolve(abrirIntroCarga()).finally(vaciarTrasIntro);
    setTimeout(vaciarTrasIntro, 6000); // red de seguridad: nada se queda esperando para siempre
  }
}

function mostrarAppInterno() {
  // Cubre los 2 caminos que llegan acá: sesión restaurada desde caché
  // (mostrarApp() se llama casi de inmediato al arrancar, ver
  // DOMContentLoaded) y login real recién completado (onLoginExitoso) - en
  // ambos, el loader de marca propia ya cumplió su función.
  ocultarPantallaCargaSesion();
  document.getElementById("pantalla-login").classList.add("oculto");
  document.getElementById("app-shell").classList.remove("oculto");
  configurarCorreoAnalitica(MODO_DEMO ? "" : estado.datos?.perfil?.correo || "", MODO_DEMO ? "" : estado.token || "", MODO_DEMO ? false : estado.datos?.configuracion?.analitica_flujos_aceptada === true);
  inicializarAnaliticaUso();
  if (!MODO_DEMO && !window.__analiticaAperturaRegistrada) {
    window.__analiticaAperturaRegistrada = true;
    registrarAnaliticaUso("resumen", "Apertura");
  }
  // BUG FIX v1.15.4 (causa raíz de "se aplica y a los segundos vuelve a
  // blanco"): faltaba el 3er argumento acá. aplicarPaleta(paleta, modo)
  // sin coloresPersonalizados, cuando paleta === "personalizada", cae en
  // la rama que LIMPIA todas las propiedades inline (ver tema.js) - así
  // que cada vez que se llegaba a esta función (login, y cualquier otro
  // flujo que la dispare) se borraba visualmente la paleta guardada, aun
  // cuando el dato en sí seguía intacto en estado.datos. Mismo patrón que
  // el bug de abajo en storage-sync.js.
  const cfg = estado.datos.configuracion;
  window.procesarNotasCompartidas?.();
  aplicarTamanoTexto(estado.datos);
  aplicarEstiloIconosNav(estado.datos);
  aplicarEstiloGrafico(estado.datos);
  iniciarAnchoSidebarAutomatico();
  const modoVistaDemo = new URLSearchParams(location.search).get("preview") === "1" ? (cfg.modo || "dark") : "dark";
  aplicarPaleta(cfg.paleta, MODO_DEMO ? modoVistaDemo : obtenerModoTemaLocal(), cfg.paleta === "personalizada" ? cfg.paleta_personalizada?.colores : undefined);
  aplicarLogoApp();
  // Fix v1.16.1 (2026-08-23 - "switch de fancy necesita varios clicks"):
  // aplicarModoRendimiento() solo se llamaba desde el onchange del switch
  // en Ajustes, nunca al arrancar. El atributo [data-rendimiento] en <html>
  // (de donde depende toda la CSS del modo fancy/rendimiento) quedaba sin
  // inicializar hasta el primer toque del switch - el primer click movía
  // el dato guardado pero no cambiaba nada visible (porque el estado visual
  // de partida ya estaba desincronizado), y recién el segundo click se
  // notaba. Mismo lugar y mismo criterio que aplicarPaleta arriba: se
  // aplica acá, apenas se conocen los datos reales del usuario, ANTES de
  // que pueda entrar a Ajustes.
  const calidadDemoPreview = PREVIEW_DEMO ? new URLSearchParams(location.search).get("previewQuality") : null;
  aplicarModoRendimiento(calidadDemoPreview ? calidadDemoPreview === "optimizado" : obtenerModoDisenoLocal() !== "fancy");
  renderizarSelectorPlan();
  renderizarAjustes();
  inicializarTutorialDesdeAjustes({ navegar: mostrarSeccion, toast: mostrarToast });
  renderizarModoHardcore();
  renderizarEnlacesRapidos();
  renderizarPerfil();
  if (!MODO_DEMO) restaurarEstadoSidebar();
  aplicarVisibilidadNavegacion();
  // Asistente IA (revisado 2026-08-22): ya redundante con la línea de
  // arriba (el gate de clave vive dentro de aplicarVisibilidadNavegacion
  // ahora), pero se deja esta llamada porque además refresca la lista de
  // switches de Ajustes > Navegación si estuviera montada - es idempotente,
  // no hace daño llamarla dos veces seguidas.
  aplicarVisibilidadBotonAsistente();
  if (typeof renderizarPlanEstudios === "function") renderizarPlanEstudios();
  if (typeof renderizarSemestres === "function") renderizarSemestres();
  if (typeof renderizarComunidad === "function") renderizarComunidad();
  if (typeof renderizarFinanzas === "function") renderizarFinanzas();
  if (typeof renderizarResumen === "function") renderizarResumen();
  if (typeof renderizarAgenda === "function") renderizarAgenda();
  if (typeof renderizarHorario === "function") renderizarHorario();
  // Horario entre Amigos - Parte 3: revisa si amigos.html dejó un pendiente
  // de "Asociar a mi cuenta" en localStorage (ver horario-amigos-publico.js).
  // Va DESPUÉS de renderizarHorario() para que, si se confirma, el próximo
  // renderizarHorario (disparado por marcarCambioPendiente → sync → re-render,
  // o el de Parte 3b que refresca el overlay) ya tenga el amigo recién
  // vinculado en estado.datos.
  if (!MODO_DEMO) {
    iniciarRefrescoPeriodicoAmigos();
    procesarAsociacionPendienteDeAmigo();
  }
  // Bug 3: antes mostrarSeccion() solo se llamaba desde clics del nav, así que
  // tras un refresh la sección de Plan de Estudios se quedaba con la clase
  // "oculto" del HTML aunque su contenido sí se hubiera renderizado.
  mostrarSeccion(MODO_DEMO ? (new URLSearchParams(location.search).get("previewSection") || "resumen") : localStorage.getItem(CLAVE_SECCION_ACTIVA) || "resumen");
  if (!MODO_DEMO) setTimeout(() => window.procesarColaWapper?.(), 0);
  // Deep links por query param — extraído a procesarDeepLinkAbrir() (ver
  // esa función, definida más abajo) para poder re-chequearlo también
  // desde 'pageshow'/'visibilitychange', no solo acá.
  procesarDeepLinkAbrir();
  // Deep link "?comp=<id>" - invitación a una competencia de Tiempo de
  // Estudio (ver construirLinkInvitacion en tiempo-estudio-competencias.js,
  // es lo que arma el botón "Enlace" de cada tarjeta). Mismo criterio que
  // los "?abrir=..." de arriba, pero la limpieza del query param y el chequeo
  // de "ya soy parte" quedan DENTRO de revisarLinkInvitacionAlCargar() (así
  // esa función sigue siendo llamable sola, sin depender de este bloque, si
  // el archivo de competencias necesita re-chequear en otro momento). Se
  // manda a la sección de Tiempo de Estudio de una vez, así la persona ve el
  // resultado (la competencia ya en su lista) apenas cierra el modal, en vez
  // de quedarse en "resumen" sin contexto de qué pasó.
  if (new URLSearchParams(window.location.search).get("comp")) {
    mostrarSeccion("tiempo-estudio");
    revisarLinkInvitacionAlCargar(renderizarTiempoEstudio);
  }
  // Universidad - separación nombre_completo/siglas (2026-08-22): va AL
  // FINAL de mostrarApp() a propósito, después de todos los renders de
  // arriba - así el modal bloqueante (si hace falta) queda por encima de
  // una app ya completamente pintada, en vez de interrumpir a mitad de
  // los renders con la UI todavía a medio construir.
  // Con folder activo estas tareas (diálogos y trabajo opcional) esperan a que termine de abrirse.
  trasLaIntro(() => {
    revisarUniversidadesIncompletas();
    if (!MODO_DEMO) revisarWrappedAutomatico();
    if ((!MODO_DEMO && cfg.onboarding_v1_completado === false) || (MODO_DEMO && !PREVIEW_DEMO)) {
      // La configuración visual/nombre es obligatoria; plan y mini tutorial
      // ofrecen opciones explícitas para continuar después.
      mostrarOnboardingNuevoUsuario({ navegar: mostrarSeccion, toast: mostrarToast });
    }
    if (!MODO_DEMO) mostrarInvitacionInstalacion();
  });
}

// Color de los iconos del menú lateral (Ajustes > Personalizar). Solo pone un
// atributo en <html>; los colores salen de CSS (ver "Parche 9" en
// design-system.css), así que cambiar de estilo no recarga ni dibuja nada.
// Sin valor guardado (o valor desconocido) = "fijo", el multicolor de siempre.
function aplicarEstiloIconosNav(datos) {
  const valores = ["fijo", "logo", "paleta"];
  const elegido = datos?.configuracion?.estilo_iconos_nav;
  document.documentElement.dataset.iconosNav = valores.includes(elegido) ? elegido : "fijo";
}

// Ancho de la sidebar (escritorio): el que pide el texto más largo del menú (o el título), con 230px de mínimo, para que
// nada se corte con letra grande ni en idiomas de palabras largas. Solo escribe --sidebar-ancho; el CSS lo aplica.
let observadorAnchoSidebar = null;
function ajustarAnchoSidebar() {
  const barra = document.getElementById("app-sidebar");
  if (!barra) return;
  const num = (valor) => parseFloat(valor) || 0; // "normal" / "" -> 0
  const visible = (el) => el.getClientRects().length > 0;
  const ancho = (el) => el.getBoundingClientRect().width; // offsetWidth no existe en el <svg> de los iconos
  const cs = getComputedStyle(barra);
  let necesario = 0;
  barra.querySelectorAll(".btn-nav:not(.oculto)").forEach((btn) => {
    const texto = btn.querySelector(".texto-nav");
    if (!texto || !visible(btn)) return;
    const bs = getComputedStyle(btn);
    const otros = Array.from(btn.children).filter((el) => el !== texto && visible(el));
    const extras = otros.reduce((suma, el) => suma + ancho(el), 0) + num(bs.columnGap) * otros.length;
    // Texto completo (scrollWidth, aunque esté recortado) + icono/insignias + hueco + relleno + borde del botón.
    necesario = Math.max(necesario, texto.scrollWidth + extras + num(bs.paddingLeft) + num(bs.paddingRight) + 2);
  });
  // Título: se suma el ancho de sus piezas (logo + texto). Su scrollWidth no sirve: nunca baja del ancho de la barra.
  const titulo = barra.querySelector(".sidebar-titulo");
  if (titulo) {
    const piezas = Array.from(titulo.children).filter(visible);
    const hueco = num(getComputedStyle(titulo).columnGap) * Math.max(0, piezas.length - 1);
    necesario = Math.max(necesario, piezas.reduce((suma, el) => suma + ancho(el), 0) + hueco);
  }
  // + relleno de la barra + margen para la barra de scroll fina de la lista.
  const total = Math.ceil(necesario + num(cs.paddingLeft) + num(cs.paddingRight) + 10);
  const valor = Math.min(Math.max(total, 230), Math.round(window.innerWidth * 0.4));
  document.documentElement.style.setProperty("--sidebar-ancho", `${valor}px`);
}

function iniciarAnchoSidebarAutomatico() {
  ajustarAnchoSidebar();
  if (observadorAnchoSidebar) return;
  let pendiente = false;
  const reprogramar = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; ajustarAnchoSidebar(); });
  };
  const barra = document.getElementById("app-sidebar");
  observadorAnchoSidebar = new MutationObserver(reprogramar);
  // Cambia el texto (idioma), se muestran/ocultan secciones o se agrega una insignia.
  if (barra) observadorAnchoSidebar.observe(barra, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "hidden"] });
  // Cambia el tamaño de letra o el idioma de la página.
  observadorAnchoSidebar.observe(document.documentElement, { attributes: true, attributeFilter: ["data-text-size", "lang"] });
  window.addEventListener("resize", reprogramar);
  document.fonts?.ready?.then(reprogramar);
}

function aplicarTamanoTexto(datos) {
  const valores = ["pequeno", "mediano", "grande", "muy-grande", "enorme"];
  const elegido = datos?.configuracion?.tamano_texto;
  document.documentElement.dataset.textSize = valores.includes(elegido) ? elegido : "mediano";
}

// Notificaciones push - mismo caso que el query param de arriba, pero para
// cuando la app YA estaba abierta en una pestaña al tocar la notificación:
// el service worker no puede navegar una pestaña ya abierta con un query
// param nuevo sin recargarla, así que en ese caso le manda un mensaje
// directo (ver 'notificationclick' en service-worker.js) y acá se atiende.
if ("serviceWorker" in navigator && !MODO_DEMO) {
  navigator.serviceWorker.addEventListener("message", (evento) => {
    if (evento.data && evento.data.tipo === "abrir-agenda") {
      mostrarSeccion("agenda");
    }
  });
}

/* --------------------------- Cerrar sesión --------------------------- */

/** Punto 9 (Parte 2): si hay cambios sin sincronizar, se advierte antes de
 *  cerrar sesión - perderlos del dispositivo sería irreversible. */

function pedirConfirmacionCerrarSesion() {
  if (MODO_DEMO) {
    salirDeDemo();
    return;
  }
  togglePerfilPopover(true);
  // FIX blindaje 2026-09-17 (punto 3.5 de la auditoría): una sesión de
  // estudio EN CURSO no está en `estado.datos` todavía -
  // detenerTimerEstudio() es lo que la escribe en
  // `estado.datos.sesiones_estudio` (ver tiempo-estudio-timer.js), y
  // mientras corre solo existe como snapshot en localStorage de ESTE
  // dispositivo. Por eso `estado.pendienteSync` era false y se podía cerrar
  // sesión con el cronómetro corriendo sin ningún aviso, perdiendo lo
  // estudiado hasta ese momento. Se consulta por `window` a propósito (mismo
  // patrón que window.renderizarTiempoEstudio y compañía) para no meter un
  // import nuevo entre main.js y el módulo del timer - este archivo ya
  // arrastró bugs de import circular/TDZ antes.
  const hayTimerCorriendo = typeof window.hayTimerActivo === "function" && window.hayTimerActivo();

  if (!estado.pendienteSync && !hayTimerCorriendo) {
    cerrarSesion();
    return;
  }

  let mensaje;
  if (estado.pendienteSync && hayTimerCorriendo) {
    mensaje = "Tienes cambios sin sincronizar y una sesión de estudio en curso. Tus cambios se guardarán en este dispositivo y se subirán cuando vuelvas a iniciar sesión con esta misma cuenta. El tiempo seguirá corriendo. ¿Deseas cerrar sesión?";
  } else if (hayTimerCorriendo) {
    mensaje = "La sesión de estudio seguirá corriendo aunque cierres sesión. El timer se basa en sus tiempos y podrás detenerlo cuando vuelvas a entrar. ¿Deseas cerrar sesión?";
  } else {
    mensaje = "Tienes cambios sin sincronizar. Se guardarán en este dispositivo y se subirán a Drive cuando vuelvas a iniciar sesión con esta misma cuenta. ¿Deseas cerrar sesión?";
  }

  abrirConfirmacion({
    titulo: traducirTextoInterfaz(hayTimerCorriendo && !estado.pendienteSync ? "⚠️ Sesión de estudio en curso" : "⚠️ Cambios sin sincronizar"),
    mensaje: traducirTextoInterfaz(mensaje),
    textoConfirmar: traducirTextoInterfaz("Cerrar sesión de todas formas"),
    onConfirmar: cerrarSesion,
  });
}

function salirDeDemo() {
  const destino = new URL(window.location.href);
  destino.searchParams.delete("demo");
  destino.searchParams.set("salir-demo", "1");
  window.location.replace(destino.href);
}

function mostrarAvisoActualizacionObligatoria(registro) {
  if (document.getElementById("aviso-actualizacion-obligatoria")) return;
  const overlay = document.createElement("div");
  overlay.id = "aviso-actualizacion-obligatoria";
  overlay.className = "actualizacion-obligatoria-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "actualizacion-obligatoria-titulo");
  overlay.innerHTML = `
    <section class="actualizacion-obligatoria-card">
      <div class="actualizacion-obligatoria-icono" aria-hidden="true">✦</div>
      <p class="actualizacion-obligatoria-etiqueta">App Académica</p>
      <h2 id="actualizacion-obligatoria-titulo">Hay una actualización lista</h2>
      <p>Para seguir usando la app, primero instala la versión más reciente. Tus datos guardados no se borrarán.</p>
      <button type="button" class="btn btn-primary" id="btn-aplicar-actualizacion">Actualizar ahora</button>
      <span class="actualizacion-obligatoria-nota">La app se recargará al terminar.</span>
    </section>`;
  document.body.appendChild(overlay);
  const aplicar = () => registro.waiting?.postMessage({ type: "SKIP_WAITING" });
  overlay.querySelector("#btn-aplicar-actualizacion")?.addEventListener("click", aplicar);
  // Es una actualización obligatoria: no se cierra al tocar el fondo ni con
  // Escape. El único camino es aplicar la versión que ya está instalada.
  overlay.addEventListener("click", (evento) => {
    if (evento.target === overlay) evento.preventDefault();
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && overlay.isConnected) evento.preventDefault();
  }, true);
  overlay.querySelector("#btn-aplicar-actualizacion")?.focus();
}

/** Si este dispositivo YA había iniciado sesión y aun así se llega al login, dice por qué (queda en el aviso del login). */
function avisarMotivoSesionPerdida() {
  if (!habiaIniciadoSesionAntes()) return;
  const evento = leerMotivoSesion();
  const reciente = evento && Date.now() - Number(evento.t) < 3 * 24 * 3600 * 1000;
  let texto;
  if (reciente && evento.motivo === "google_invalid_grant") {
    texto = "Google ya no aceptó la sesión guardada en este dispositivo (venció o se revocó el permiso). Vuelve a iniciar sesión; tus datos siguen en tu Drive.";
  } else if (reciente && evento.motivo === "cierre_manual") {
    return; // la persona cerró sesión a propósito: no hace falta explicar nada
  } else {
    texto = "El navegador borró los datos de sesión de este dispositivo (suele pasar en el teléfono con poco espacio o al limpiar datos del sitio). Vuelve a iniciar sesión; tus datos siguen en tu Drive.";
    registrarMotivoSesion("datos_de_sesion_borrados_por_el_navegador");
  }
  const aviso = document.getElementById("aviso-login-bloqueado");
  if (aviso) { aviso.textContent = texto; aviso.classList.remove("oculto"); }
}

function cerrarSesion() {
  registrarMotivoSesion("cierre_manual");
  clearTimeout(temporizadorRefrescoProactivo);
  // Punto 3.4: antes de borrar nada, avisar a las demás pestañas de este
  // navegador para que dejen de sincronizar con un token que ya está muerto
  // (si no, quedan reintentando en loop y mostrando datos de una sesión
  // cerrada). Ver inicializarCanalEntrePestanas en storage-sync.js.
  if (estado.pendienteSync && estado.datos) {
    const correo = estado.datos?.perfil?.correo;
    if (!guardarRespaldoPendiente(correo, estado.datos, estado.fileId)) {
      mostrarToast("No se pudo crear el respaldo local. Mantén esta sesión abierta e intenta sincronizar antes de salir.");
      return;
    }
  }
  avisarCierreSesionAOtrasPestanas();
  cerrarSesionGoogle();
  // El respaldo pendiente queda separado de la caché activa: así los datos
  // de una cuenta no se mezclan ni se muestran si se inicia otra cuenta.
  borrarCacheLocal();
  borrarTokenCache();
  estado.token = null;
  estado.fileId = null;
  estado.datos = null;
  estado.conexionDrive = "ok";
  estado.ultimoModifiedTimeConocido = null;
  document.getElementById("app-shell").classList.add("oculto");
  document.getElementById("pantalla-login").classList.remove("oculto");
}

/* --------------------------- Navegación entre secciones --------------------------- */

const CLAVE_SECCION_ACTIVA = "seccion_activa_v1";

function inicializarNavegacionSecciones() {
  document.querySelectorAll(".btn-nav[data-seccion]").forEach((btn) => {
    btn.addEventListener("click", () => mostrarSeccion(btn.dataset.seccion));
  });
  window.addEventListener("popstate", (evento) => {
    const destino = evento.state && evento.state.appNav && evento.state.appSeccion;
    if (destino) mostrarSeccion(destino, { desdeHistorial: true });
  });
}

let seccionNavegacionActual = null;
const avisosDeArranquePorSeccion = new Set();

function orientarSobreDependencias(nombre) {
  if ((MODO_DEMO && PREVIEW_DEMO) || !estado.datos || !mostrarToastAccion) return null;
  const tieneSemestres = (estado.datos.semestres || []).length > 0;
  const tienePlan = (estado.datos.planes_estudio || []).some((p) => p.materias?.length || p.optativas_disponibles?.length);
  if (nombre === "semestres" && !tienePlan) return { destino:"plan-estudios", mensaje:"Primero agrega o importa tu plan de estudios; después podrás matricular sus materias en un semestre." };
  if (["agenda","horario"].includes(nombre) && !tieneSemestres) return tienePlan
    ? { destino:"semestres", mensaje:"Para usar esta sección con tus materias, primero registra un semestre y matricúlalas." }
    : { destino:"plan-estudios", mensaje:"Primero agrega tu plan de estudios. Después registra un semestre para conectar esta sección con tus materias." };
  if (nombre === "asistente" && !estado.datos.configuracion?.gemini_api_key) return { destino:"configuracion", mensaje:"Para activar Wapper, guarda tu clave personal de Gemini en Ajustes generales." };
  if (!tieneSemestres && ["agenda", "horario", "tiempo-estudio"].includes(nombre) && !avisosDeArranquePorSeccion.has(nombre)) {
    avisosDeArranquePorSeccion.add(nombre);
    const mensaje = nombre === "tiempo-estudio"
      ? "Puedes usar bloques personalizados desde ya. Para iniciar sesiones por materia y ver estadísticas por semestre, crea un semestre primero."
      : "Esta sección se conecta mejor con tus materias cuando tengas un semestre. Puedes seguir usándola y crear el semestre cuando quieras.";
    mostrarToastAccion(mensaje, "Ir a Semestres", () => mostrarSeccion("semestres"));
  }
  return null;
}

function mostrarSeccion(nombre, { desdeHistorial = false } = {}) {
  const secciones = {
    resumen: "seccion-resumen",
    configuracion: "seccion-configuracion",
    "plan-estudios": "seccion-plan-estudios",
    semestres: "seccion-semestres",
    comunidad: "seccion-comunidad",
    finanzas: "seccion-finanzas",
    agenda: "seccion-agenda",
    horario: "seccion-horario",
    "tiempo-estudio": "seccion-tiempo-estudio",
    asistente: "seccion-asistente",
    notas: "seccion-notas",
  };
  if (!Object.prototype.hasOwnProperty.call(secciones, nombre)) return;
  if (window.__appSeccionActiva === "finanzas" && nombre !== "finanzas" && hayBorradorFinanzasPendiente()) {
    // El popstate ya movió una entrada hacia atrás. Se restaura la entrada
    // actual para que la navegación siga en Finanzas hasta guardar/descartar.
    if (desdeHistorial && window.history) {
      window.history.pushState({ appNav: true, appSeccion: "finanzas" }, "", window.location.href);
    }
    mostrarToast(traducirTextoInterfaz("Guarda o descarta los cambios de Finanzas antes de salir."));
    return;
  }
  const seccionSolicitada = nombre;
  const dependencia = orientarSobreDependencias(nombre);
  if (dependencia) nombre = dependencia.destino;
  const cambioSeccion = seccionNavegacionActual !== nombre;
  if (window.history && !desdeHistorial) {
    const estadoEntrada = { ...(window.history.state || {}), appNav: true, appSeccion: nombre };
    if (seccionNavegacionActual === null) {
      window.history.replaceState(estadoEntrada, "", window.location.href);
    } else if (seccionNavegacionActual !== nombre) {
      window.history.pushState(estadoEntrada, "", window.location.href);
    }
  }
  seccionNavegacionActual = nombre;
  window.__appSeccionActiva = nombre;
  window.sincronizarNavFinanzas?.(nombre); // sub-barra de Finanzas: solo visible en esa sección
  window.sincronizarTopbarCtx?.(nombre); // barra superior contextual (<900px): título/subtítulo de Resumen, Asistente y Notas
  if (cambioSeccion) registrarAnaliticaUso(nombre, "Abrir sección");
  Object.entries(secciones).forEach(([clave, idEl]) => {
    const el = document.getElementById(idEl);
    if (el) el.classList.toggle("oculto", clave !== nombre);
  });
  document.querySelectorAll(".btn-nav[data-seccion]").forEach((btn) => {
    const activo = btn.dataset.seccion === nombre;
    btn.classList.toggle("btn-primary", activo);
    btn.classList.toggle("btn-secondary", !activo);
  });
  if (!MODO_DEMO) localStorage.setItem(CLAVE_SECCION_ACTIVA, nombre);
  // INP: el clic solo cambia visibilidad y estado del botón; el render pesado
  // de la sección se difiere hasta después del primer pintado para que la
  // interacción responda de inmediato en equipos lentos.
  const renderSeccion = () => {
    if (seccionNavegacionActual !== nombre) return; // el usuario ya cambió de sección
    if (nombre === "plan-estudios") {
      // Cada entrada al Plan parte con bloques abiertos y materias cerradas.
      // Esta preferencia de presentación vive en memoria en cada dispositivo.
      estado.bloquesColapsados = new Set();
      estado.materiasExpandidas = new Map();
      renderizarPlanEstudios();
    }
    // Finanzas lee la moneda preferida al renderizar. Redibujarla al entrar
    // asegura que un cambio hecho en Ajustes se vea inmediatamente.
    if (nombre === "finanzas") renderizarFinanzas();
    // Horario depende de datos que se editan en otras pestañas (nombre/fechas
    // de semestre, materias matriculadas) - se re-renderiza al entrar para
    // que nunca se vea desactualizado.
    if (nombre === "horario") window.renderizarHorario?.();
    // Agenda: mismo motivo (materias matriculadas/bloques de Horario que se
    // editan en otras secciones), más el hecho de que "hoy"/"esta semana"
    // pueden haber cambiado si la pestaña quedó abierta de un día para otro.
    if (nombre === "agenda") window.renderizarAgenda?.();
    // Tiempo de Estudio: mismo motivo que Agenda/Horario arriba (meta y
    // sesiones se pueden haber editado en otra pestaña/dispositivo) - se
    // re-renderiza fresco cada vez que se entra a la sección.
    if (nombre === "tiempo-estudio") window.renderizarTiempoEstudio?.();
    // Resumen: agrega datos de Agenda/Horario/Semestres, así que le aplican
    // los mismos motivos de arriba (datos editados en otras secciones, más
    // "hoy" pudiendo haber cambiado) - se re-renderiza fresco cada vez que se
    // entra, en vez de confiar en el render inicial de mostrarApp().
    if (nombre === "resumen") window.renderizarResumen?.();
    // Asistente IA (revisado 2026-08-22): renderizarAsistente() SIEMPRE
    // reconstruye el DOM de cero al entrar (nunca deja restos de una visita
    // anterior colgando), pero eso no significa "chat en blanco siempre" -
    // si hay una conversación guardada en localStorage con menos de 1h desde
    // el último mensaje, esa misma función ofrece "Continuar"/"Nueva
    // conversación" antes de arrancar (ver leerHistorialLocalVigente +
    // mostrarAvisoContinuar en js/asistente/asistente.js). Con más de 1h, o
    // sin conversación guardada, arranca directo en blanco.
    if (nombre === "asistente") window.renderizarAsistente?.();
    if (nombre === "notas") renderizarNotas();
  };
  cancelAnimationFrame(window.__renderSeccionRaf);
  clearTimeout(window.__renderSeccionTimer);
  window.__renderSeccionRaf = requestAnimationFrame(() => {
    window.__renderSeccionTimer = setTimeout(renderSeccion, 0);
  });
  if (dependencia && seccionSolicitada !== nombre) setTimeout(() => mostrarToastAccion(dependencia.mensaje, "Entendido", () => mostrarSeccion(nombre)), 220);
  if (cambioSeccion && (!MODO_DEMO || !PREVIEW_DEMO) && estado.datos?.configuracion?.onboarding_v1_completado !== false) requestAnimationFrame(() => mostrarTutorialPrimeraVez(nombre));
}
// v2.8.9 (punto 10): se expone en window para que ui/componentes.js pueda
// llamarla desde inicializarNavegacionBotonesMouse() sin crear un import
// circular (este archivo ya importa DE componentes.js) - mismo patrón que
// ya usan aplicarVisibilidadNavegacion/obtenerOrdenNavegacion más abajo.
window.mostrarSeccion = mostrarSeccion;

/**
 * Ajustes - ocultar botones de navegación principal (2026-08-04): oculta
 * (display:none vía la clase "oculto" de siempre) cada .btn-nav cuyo
 * data-seccion esté en configuracion.navegacion_oculta. "configuracion"
 * (Ajustes) se filtra acá también por las dudas - aunque la UI de Ajustes
 * ya ni siquiera ofrece la opción de desactivarlo, así nunca puede quedar
 * sin forma de volver a Ajustes ni por un dato corrupto/editado a mano.
 *
 * Se llama al mostrar la app (mostrarApp) y cada vez que se toca un
 * switch en Ajustes (ver renderizarAjustes en config-ajustes.js) - se
 * expone en window para que ese archivo la llame sin crear un import
 * circular (config-ajustes.js ya es importado POR main.js).
 */
/**
 * Ajustes - orden personalizable de navegación (2026-08-06): mismo patrón
 * que navegacion_oculta (arriba), pero para el ORDEN en vez de la
 * visibilidad. DEFAULT_ORDEN_NAV es la única lista de qué secciones son
 * reordenables - "Resumen" (fijo arriba) y "Configuración" (fijo abajo)
 * nunca entran acá, ni se les aplica ningún reordenamiento.
 *
 * Se resuelve el arreglo guardado en vivo, sin depender de un backfill en
 * schema.js: se descartan ids guardados que ya no existan (ej. una
 * sección que se haya quitado a futuro) y se agregan al final, en su
 * posición por defecto, los que falten (ej. "agenda"/"horario" recién
 * agregados para cuentas que ya tenían el arreglo guardado de antes). Se
 * expone en window para que config-ajustes.js dibuje los switches en el
 * mismo orden que el nav real, sin import circular (mismo motivo que
 * aplicarVisibilidadNavegacion ya se expone así).
 *
 * Bug - duplicado en drag-and-drop de navegación (2026-08-07): esta
 * función es el único punto de lectura real de `navegacion_orden` en toda
 * la app, así que acá va la limpieza defensiva general (corre en CADA
 * llamada, no una sola vez al cargar). Se queda con la PRIMERA aparición
 * de cada id y descarta duplicados posteriores. No es un parche de una
 * sola vez: si algún camino futuro que no anticipamos vuelve a introducir
 * un duplicado, se corrige solo cada vez que se lee. Si encuentra y
 * corrige uno, re-sella `configuracion` y marca el cambio pendiente para
 * que la limpieza se sincronice y no reaparezca en otros dispositivos con
 * el dato viejo.
 */
const DEFAULT_ORDEN_NAV = ["agenda", "horario", "tiempo-estudio", "semestres", "comunidad", "finanzas", "plan-estudios", "notas", "asistente"];

function obtenerOrdenNavegacionEfectivo() {
  const crudo = estado.datos.configuracion.navegacion_orden || [];

  const vistos = new Set();
  const sinDuplicados = [];
  crudo.forEach((id) => {
    if (vistos.has(id)) return;
    vistos.add(id);
    sinDuplicados.push(id);
  });

  if (sinDuplicados.length !== crudo.length) {
    console.warn("[nav] Se detectaron y limpiaron ids duplicados en navegacion_orden:", crudo);
    estado.datos.configuracion.navegacion_orden = sinDuplicados;
    sellarTimestamp(estado.datos.configuracion);
    marcarCambioPendiente();
  }

  const guardado = sinDuplicados.filter((id) => DEFAULT_ORDEN_NAV.includes(id));
  const faltantes = DEFAULT_ORDEN_NAV.filter((id) => !guardado.includes(id));
  return [...guardado, ...faltantes];
}
window.obtenerOrdenNavegacion = obtenerOrdenNavegacionEfectivo;

function aplicarVisibilidadNavegacion() {
  const ocultas = new Set((estado.datos.configuracion.navegacion_oculta || []).filter((s) => s !== "configuracion" && s !== "resumen"));
  // Asistente IA (Gemini): gate de EXISTENCIA por encima de la preferencia
  // manual de arriba - sin clave guardada el botón no sirve de nada, así
  // que se oculta sin importar lo que diga navegacion_oculta (ver
  // aplicarVisibilidadBotonAsistente() más abajo, que es quien dispara este
  // recálculo cada vez que se guarda/borra la clave).
  const hayClaveGemini = Boolean(estado.datos.configuracion.gemini_api_key);
  let seccionActivaOculta = false;
  document.querySelectorAll(".btn-nav[data-seccion]").forEach((btn) => {
    const seccion = btn.dataset.seccion;
    const oculto = ocultas.has(seccion) || (seccion === "asistente" && !hayClaveGemini && !MODO_DEMO);
    btn.classList.toggle("oculto", oculto);
    if (oculto && seccion === (MODO_DEMO ? null : localStorage.getItem(CLAVE_SECCION_ACTIVA))) {
      seccionActivaOculta = true;
    }
  });

  // Reordena solo el bloque de botones togglables (ver DEFAULT_ORDEN_NAV);
  // "Resumen" y "Configuración" quedan exactamente donde ya están en el
  // HTML (primero y último), insertBefore los va colocando en su orden
  // guardado justo antes de "Configuración" sin tocarlos a ellos.
  const contenedorNav = document.querySelector(".sidebar-scroll");
  const btnConfiguracion = document.getElementById("nav-configuracion");
  if (contenedorNav && btnConfiguracion) {
    obtenerOrdenNavegacionEfectivo().forEach((id) => {
      const btn = contenedorNav.querySelector(`.btn-nav[data-seccion="${id}"]`);
      if (btn) contenedorNav.insertBefore(btn, btnConfiguracion);
    });
  }

  // Si la sección que se estaba viendo se acaba de ocultar, no dejar a la
  // persona sin nav visible para volver - se cae a la primera que siga
  // visible (Ajustes, al ser el único que nunca se puede ocultar, es
  // garantía de que siempre hay al menos una opción).
  if (seccionActivaOculta) {
    const primeraVisible = document.querySelector(".btn-nav[data-seccion]:not(.oculto)");
    mostrarSeccion(primeraVisible ? primeraVisible.dataset.seccion : "configuracion");
  }
}
window.aplicarVisibilidadNavegacion = aplicarVisibilidadNavegacion;

/**
 * Asistente IA (Gemini), revisado 2026-08-22: el gate de existencia de
 * "asistente" (según haya o no clave de Gemini guardada) ahora vive DENTRO
 * de aplicarVisibilidadNavegacion() de arriba, junto con el resto de la
 * lógica de mostrar/ocultar/reordenar nav - así el usuario tiene la misma
 * libertad de ocultarlo o moverlo desde Ajustes > Navegación que con
 * cualquier otra sección (agenda, horario, etc.), y el gate de clave se
 * aplica por encima de esa preferencia sin ser un sistema aparte.
 *
 * Esta función queda solo como disparador delgado: la usa
 * inicializarAsistenteAjustes() (config-ajustes.js) cada vez que se
 * guarda/borra la clave, y mostrarApp() al arrancar - así no hay que tocar
 * esos call-sites. Se expone en window por el motivo de siempre:
 * config-ajustes.js ya es importado POR main.js, llamarla al revés crearía
 * un import circular evitable.
 */
function aplicarVisibilidadBotonAsistente() {
  aplicarVisibilidadNavegacion();
  // Si Ajustes > Navegación está abierta en pantalla, su lista de switches
  // también debe reflejar en vivo que "Asistente" recién apareció/
  // desapareció (ver el gate de existencia dentro de
  // renderizarNavegacionOculta en config-ajustes.js).
  window.renderizarNavegacionOculta?.();
}
window.aplicarVisibilidadBotonAsistente = aplicarVisibilidadBotonAsistente;

/* ===================== Perfil de Google (punto 6) ===================== */

function renderizarPerfil() {
  const perfil = estado.datos.perfil;
  const foto = document.getElementById("perfil-foto");
  const fallback = document.getElementById("perfil-foto-fallback");
  const wrap = foto.closest(".perfil-foto-wrap");
  const nombre = document.getElementById("perfil-nombre");
  const popoverNombre = document.getElementById("perfil-popover-nombre");
  const popoverCorreo = document.getElementById("perfil-popover-correo");

  const nombreVisible = perfil.nombre_preferido || perfil.nombre || "";
  nombre.textContent = nombreVisible;
  popoverNombre.textContent = nombreVisible;
  popoverCorreo.textContent = perfil.correo || "";
  fallback.textContent = obtenerIniciales(nombreVisible || perfil.correo || "?");

  // Empezamos mostrando el respaldo (iniciales); si la foto real carga bien,
  // la mostramos encima. Así nunca se ve un ícono de imagen rota.
  foto.classList.add("oculto");
  fallback.classList.remove("oculto");

  // Foto elegida por la persona (Configuración u onboarding) > foto de la cuenta de Google.
  const fotoMostrada = perfil.foto_personalizada || perfil.foto_url;
  if (fotoMostrada) {
    foto.onload = () => {
      foto.classList.remove("oculto");
      fallback.classList.add("oculto");
    };
    foto.onerror = () => {
      foto.classList.add("oculto");
      fallback.classList.remove("oculto");
    };
    foto.src = fotoMostrada;
    foto.alt = nombreVisible || "Foto de perfil";
  }
  window.renderizarUsuarioAjustes?.();

  wrap.onclick = () => {
    // El popover con confirmación solo tiene sentido cuando el sidebar está
    // colapsado (en expandido ya se ve el botón "Salir" directo).
    if (document.getElementById("app-sidebar").classList.contains("colapsada")) {
      togglePerfilPopover();
    }
  };
}
window.renderizarPerfil = renderizarPerfil;

function togglePerfilPopover(forzarCerrado) {
  const popover = document.getElementById("perfil-popover");
  if (forzarCerrado) {
    popover.classList.add("oculto");
    return;
  }
  popover.classList.toggle("oculto");
}
document.addEventListener("click", (e) => {
  const popover = document.getElementById("perfil-popover");
  const wrap = document.querySelector(".perfil-foto-wrap");
  if (!popover || popover.classList.contains("oculto")) return;
  if ((wrap && wrap.contains(e.target)) || popover.contains(e.target)) return;
  popover.classList.add("oculto");
});

export {
  CLAVE_SECCION_ACTIVA,
  cerrarSesion,
  inicializarNavegacionSecciones,
  mostrarApp,
  mostrarSeccion,
  ocultarAvisoLoginBloqueado,
  onLoginExitoso,
  pedirConfirmacionCerrarSesion,
  programarAvisoLoginBloqueado,
  renderizarPerfil,
  temporizadorAvisoLogin,
  togglePerfilPopover,
};

