/**
 * render.js
 * Enrutador de vistas: decide qué pestaña pintar en <main> y mantiene
 * sincronizados la navegación, el botón flotante y el selector de mes.
 *
 * Para agregar una pestaña nueva:
 *   1. Crea js/ui/views/miVista.js que exporte una función que devuelva HTML.
 *   2. Regístrala en VISTAS con la misma clave que el data-v del botón en index.html.
 */
import { VISTAS_CON_MES } from '../config/constantes.js';
import { on, state } from '../state/store.js';
import { $ } from '../utils/dom.js';
import { vistaCategorias } from './views/categorias.js';
import { vistaCuentas } from './views/cuentas.js';
import { vistaInversiones } from './views/inversiones.js';
import { vistaMovimientos } from './views/movimientos.js';
import { vistaRespaldo } from './views/respaldo.js';
import { vistaResumen } from './views/resumen.js';

/** Clave de la pestaña (data-v) → función que genera su HTML. */
const VISTAS = {
  resumen: vistaResumen,
  movimientos: vistaMovimientos,
  cuentas: vistaCuentas,
  inversiones: vistaInversiones,
  categorias: vistaCategorias,
  ajustes: vistaRespaldo,
};

/** En pantallas angostas las pestañas se desplazan de lado: deja visible la activa (sin mover la página). */
function centrarPestana() {
  const nav = $('#nav');
  const activa = nav.querySelector('.on');
  if (activa && nav.scrollWidth > nav.clientWidth) {
    nav.scrollLeft = activa.offsetLeft - (nav.clientWidth - activa.offsetWidth) / 2; // #nav es position: relative
  }
}

/** Repinta la vista activa. No hace nada hasta que se cargan los datos. */
export function pintar() {
  if (!state.listo) return;
  document.querySelectorAll('#nav button').forEach((b) => {
    const activa = b.dataset.v === state.vista;
    b.classList.toggle('on', activa);
    if (activa) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  centrarPestana();
  $('#main').innerHTML = VISTAS[state.vista]();
  $('#fab').hidden = !state.cuentas.length;
  $('#month').hidden = !VISTAS_CON_MES.includes(state.vista);
}

/** ¿El usuario está escribiendo en un campo de la vista? */
const escribiendo = () => document.activeElement?.matches('main input, main textarea, main select');

/** Conecta el render al evento 'cambio' del store. */
export function iniciarRender() {
  on('cambio', ({ respetarFoco } = {}) => {
    // Actualizaciones remotas no interrumpen lo que el usuario escribe.
    if (respetarFoco && escribiendo()) return;
    pintar();
  });
}
