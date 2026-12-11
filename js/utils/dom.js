/**
 * dom.js
 * Atajos para trabajar con el DOM y generar HTML seguro.
 */

/** Primer elemento que coincide con el selector. */
export const $ = (selector) => document.querySelector(selector);

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Escapa texto para insertarlo en HTML.
 * ⚠ Usar SIEMPRE con datos que escribe el usuario (notas, nombres, categorías).
 */
export const esc = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);
