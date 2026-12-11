/**
 * aviso.js
 * Barra de aviso bajo la cabecera (modo local, errores de guardado, conexión…).
 * Escucha el evento 'aviso' del store: texto vacío = ocultar.
 */
import { on } from '../state/store.js';
import { $ } from '../utils/dom.js';

export function iniciarAviso() {
  const nota = $('#note');
  on('aviso', (texto) => {
    nota.textContent = texto;
    nota.hidden = !texto;
  });
}
