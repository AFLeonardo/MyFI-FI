/**
 * components/suma.js
 * Una suma escrita como en libreta: operadores al margen y el total bajo
 * la raya. Es el elemento protagonista del Resumen y de Inversiones.
 *
 *     Disponible hoy       $10,000
 *   + Invertido             $5,000
 *   − Deuda en tarjetas     $2,000
 *   ─────────────────────────────
 *   = Patrimonio neto      $13,000
 */
import { esc } from '../../utils/dom.js';

/**
 * Fila de la suma: [operador, etiqueta, valorHtml, subtítulo?, claseDelValor?]
 * @typedef {[string, string, string, string?, string?]} FilaSuma
 */

/** Pinta una fila (el valor ya viene formateado y es seguro). */
function fila([operador, etiqueta, valor, subtitulo, clase = ''], extra = '') {
  return `<div class="t-row${extra}"><dt><span class="op" aria-hidden="true">${operador}</span>${esc(etiqueta)}${subtitulo ? `<span class="sub">${esc(subtitulo)}</span>` : ''}</dt><dd class="${clase}">${valor}</dd></div>`;
}

/**
 * @param {string} titulo
 * @param {FilaSuma[]} filas
 * @param {[string, string, string?, string?]} total [etiqueta, valor, subtítulo, clase]
 */
export function suma(titulo, filas, total) {
  return `<section class="tally"><h2>${esc(titulo)}</h2><dl>${filas.map((f) => fila(f)).join('')}${fila(['=', ...total], ' t-total')}</dl></section>`;
}
