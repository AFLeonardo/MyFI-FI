/**
 * components/comunes.js
 * Piezas HTML pequeñas usadas por varias vistas.
 * Convención de todos los componentes: funciones puras que devuelven
 * un string de HTML. Los clics se manejan por delegación en ui/eventos.js
 * a partir de atributos data-* (data-mov, data-cta, data-vercat…).
 */

/**
 * Mensaje de "no hay nada que mostrar".
 * @param {string} html texto estático (no pasar datos del usuario sin esc()).
 */
export const vacio = (html) => `<div class="empty">${html}</div>`;

/** Lista de elementos o, si está vacía, el mensaje alternativo. */
export const listaOVacio = (items, pintarItem, mensajeVacio) =>
  items.length ? items.map(pintarItem).join('') : vacio(mensajeVacio);

/**
 * Línea de datos secundarios (fecha, cuenta, categoría…) como piezas separadas.
 * @param {string[]} partes HTML ya escapado; las vacías se omiten.
 */
export const meta = (partes) =>
  `<span class="meta">${partes.filter(Boolean).map((p) => `<span>${p}</span>`).join('')}</span>`;
