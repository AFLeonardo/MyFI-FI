/**
 * store.js
 * Estado único de la aplicación + un bus de eventos mínimo (patrón Observer).
 *
 * Flujo de datos (unidireccional):
 *
 *    acción del usuario ──► repositorio.guardar() ──► state.docs cambia
 *                                                       │
 *                         ui/render.js ◄── emit('cambio')
 *
 * Así la capa de datos nunca importa a la interfaz: solo avisa que algo
 * cambió y quien esté suscrito decide qué hacer.
 *
 * Eventos:
 *   'cambio'  { respetarFoco?: boolean }  → hay que repintar la vista
 *   'aviso'   string                       → mensaje para la barra de aviso ('' = ocultar)
 */
import { VISTA_INICIAL } from '../config/constantes.js';
import { mesActual } from '../utils/fechas.js';

export const state = {
  /** Documentos tal como se guardan (ver constantes.js → DOC_*). */
  docs: {},
  /** Derivados de `docs` (los recalcula repositorio.recomponer). */
  cuentas: [],
  movs: [], // ordenados del más reciente al más antiguo

  /** Interfaz */
  vista: VISTA_INICIAL,
  mes: mesActual(), // mes elegido en el selector de la cabecera
  listo: false,     // true cuando ya se cargaron los datos por primera vez
  filtro: { cuenta: '', tipo: '', cat: '', texto: '' }, // filtros de la vista Movimientos
};

/* ---------- Bus de eventos ---------- */

const oyentes = {};

/** Suscribe una función a un evento. */
export function on(evento, fn) {
  (oyentes[evento] ??= []).push(fn);
}

/** Notifica un evento a todos sus suscriptores. */
export function emit(evento, datos) {
  (oyentes[evento] || []).forEach((fn) => fn(datos));
}

/* ---------- Acciones de navegación ---------- */

/** Cambia de pestaña y repinta. */
export function irA(vista) {
  state.vista = vista;
  emit('cambio');
}

/* ---------- Consultas frecuentes ---------- */

export const buscarCuenta = (id) => state.cuentas.find((c) => c.id === id);
export const nombreCuenta = (id) => buscarCuenta(id)?.nombre || 'Cuenta eliminada';
