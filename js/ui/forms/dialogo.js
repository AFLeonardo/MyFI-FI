/**
 * forms/dialogo.js
 * Utilidades compartidas por todos los formularios. Hay un único <dialog id="dlg">
 * en la página; cada formulario reemplaza su contenido.
 *
 * Ciclo de vida típico de un formulario:
 *   const { form, error } = pintarDialogo(html);   // dibuja y conecta "Cancelar"
 *   confirmarBorrado(form.querySelector('[data-del]'), () => …);
 *   form.onsubmit = …;
 *   mostrarDialogo();
 */
import { state } from '../../state/store.js';
import { $, esc } from '../../utils/dom.js';

export const dialogo = $('#dlg');

export const cerrarDialogo = () => dialogo.close();

export function mostrarDialogo() {
  if (!dialogo.open) dialogo.showModal();
}

/* =========================================================================
   Movimiento del diálogo ("container transform")
   La caja del diálogo crece desde un elemento de la página (ej. la fila de
   una tarjeta) y al cerrar regresa a él. Solo se animan transform y
   opacity. Con "reducir movimiento" no hay desplazamiento ni escala: solo
   un fundido corto.
   ========================================================================= */

const reducirMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (nombre, otro) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim() || otro;
const duracion = () => parseFloat(token('--dur-long', '460')) || 460;

/** Transform que lleva la caja `destino` a ocupar el rectángulo `origen`. */
const transformDesde = (origen, destino) =>
  `translate(${origen.left - destino.left}px, ${origen.top - destino.top}px) scale(${origen.width / destino.width}, ${origen.height / destino.height})`;

/** Rectángulo visible y con tamaño (si no, no sirve de origen). */
const rectUtil = (el) => {
  const r = el?.getBoundingClientRect?.();
  return r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight ? r : null;
};

/** Fundido del fondo oscuro detrás del diálogo. */
function animarFondo(entrada, ms) {
  try {
    return dialogo.animate([{ opacity: entrada ? 0 : 1 }, { opacity: entrada ? 1 : 0 }],
      { duration: ms, easing: 'ease-out', fill: entrada ? 'none' : 'forwards', pseudoElement: '::backdrop' });
  } catch { return null; } // navegador sin animación de ::backdrop
}

/** Anima la caja desde el rectángulo `origen` hasta donde está ahora. */
function morfarDesde(origen, ms) {
  const destino = dialogo.getBoundingClientRect();
  if (!origen || !destino.width || !destino.height) return;
  dialogo.style.transformOrigin = 'top left';
  dialogo.animate([{ transform: transformDesde(origen, destino) }, { transform: 'none' }],
    { duration: ms, easing: token('--ease-emphasized', 'ease-out') });
}

/**
 * Abre el diálogo haciéndolo crecer desde `el`: primero se transforma la
 * caja y, cuando ya casi llegó, aparece el contenido.
 * @param {Element|null} el elemento de origen
 */
export function mostrarDialogoDesde(el) {
  const origen = reducirMovimiento() ? null : rectUtil(el);
  const form = dialogo.querySelector('form');
  form?.classList.add('morfando'); // apaga el fundido genérico de CSS
  mostrarDialogo();
  const ms = duracion();
  animarFondo(true, ms * 0.6);
  if (!origen) { // reducir movimiento o sin origen: solo fundido
    form?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    return;
  }
  morfarDesde(origen, ms);
  form?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms * 0.5, delay: ms * 0.45, easing: 'ease-out', fill: 'backwards' });
}

/**
 * Cierra el diálogo regresándolo a `el`: el contenido se desvanece y la caja
 * se encoge hasta el rectángulo de origen. Sin origen (o con reducir
 * movimiento) solo se desvanece.
 * @param {Element|null} el
 */
export function cerrarDialogoHacia(el) {
  if (!dialogo.open || dialogo.dataset.cerrando) return;
  dialogo.dataset.cerrando = '1';
  const ms = duracion() * 0.8;
  const origen = reducirMovimiento() ? null : rectUtil(el);
  const form = dialogo.querySelector('form');
  const animaciones = [animarFondo(false, ms)];
  animaciones.push(form?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.35, easing: 'ease-in', fill: 'forwards' }));

  const caja = origen
    ? dialogo.animate([{ transform: 'none' }, { transform: transformDesde(origen, dialogo.getBoundingClientRect()) }],
      { duration: ms, easing: token('--ease-exit', 'ease-in'), fill: 'forwards' })
    : dialogo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
  if (origen) dialogo.style.transformOrigin = 'top left';
  animaciones.push(caja);

  caja.onfinish = () => {
    dialogo.close();
    animaciones.forEach((a) => a?.cancel()); // limpia los "fill: forwards" para la próxima vez
    delete dialogo.dataset.cerrando;
  };
}

/**
 * Coloca el HTML en el diálogo y conecta el botón Cancelar ([data-x]).
 * Si el diálogo ya estaba abierto, la caja se reacomoda suave a su nuevo
 * tamaño (ej. del detalle de una tarjeta a "Editar cuenta").
 * @returns {{form: HTMLFormElement, error: (texto: string) => void}}
 */
export function pintarDialogo(html) {
  const antes = dialogo.open && !reducirMovimiento() ? dialogo.getBoundingClientRect() : null;
  dialogo.innerHTML = html;
  if (antes) morfarDesde(antes, duracion() * 0.6);
  const form = dialogo.querySelector('form');
  const cancelar = form.querySelector('[data-x]');
  if (cancelar) cancelar.onclick = cerrarDialogo;
  return { form, error: (texto) => (form.querySelector('.err').textContent = texto) };
}

/**
 * Pie común: zona de error + botones Eliminar (opcional), Cancelar y Guardar.
 * @param {{eliminar?: boolean, deshabilitado?: boolean}} opciones
 */
export function pieFormulario({ eliminar = false, deshabilitado = false } = {}) {
  return `<div class="err"></div><div class="actions">${eliminar ? '<button type="button" class="btn danger" data-del>Eliminar</button>' : ''}<button type="button" class="btn sec" data-x>Cancelar</button><button class="btn" ${deshabilitado ? 'disabled' : ''}>Guardar</button></div>`;
}

/**
 * Pide un segundo toque antes de borrar (evita borrados accidentales).
 * @param {HTMLButtonElement|null} boton
 * @param {() => void} accion
 */
export function confirmarBorrado(boton, accion) {
  if (!boton) return;
  let armado = false;
  boton.onclick = () => {
    if (armado) return accion();
    armado = true;
    boton.textContent = 'Toca otra vez para borrar';
  };
}

/**
 * <option> de cuentas para un <select>.
 * @param {string} seleccionada id de la cuenta seleccionada
 * @param {(c: object) => boolean} [filtro]
 */
export function opcionesCuentas(seleccionada, filtro = () => true) {
  return state.cuentas
    .filter(filtro)
    .map((c) => `<option value="${esc(c.id)}" ${c.id === seleccionada ? 'selected' : ''}>${esc(c.nombre)}${c.tipo === 'credito' ? ' (crédito)' : ''}</option>`)
    .join('');
}
