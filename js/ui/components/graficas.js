/**
 * components/graficas.js
 * Visualizaciones: barras por categoría y gráfica de ingresos vs. gastos.
 */
import { delMes } from '../../domain/calculos.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { sumaMes } from '../../utils/fechas.js';
import { moneda, nombreMes } from '../../utils/formato.js';

/**
 * Barra horizontal de una categoría. Al tocarla se abren sus movimientos.
 * @param {string} cat    nombre
 * @param {number} valor  monto de la categoría
 * @param {number} total  total del mes (para el %)
 * @param {number} max    categoría más grande (para el largo de la barra)
 */
export function barraCategoria(cat, valor, total, max) {
  const porcentaje = total ? Math.round((valor / total) * 100) : 0;
  const ancho = max ? (valor / max) * 100 : 0;
  return `<button type="button" class="link cat" data-vercat="${esc(cat)}"><span class="cat-cab"><span class="cat-nombre">${esc(cat)}</span><span class="amt">${moneda(valor)} <span class="pct">${porcentaje}%</span></span></span><span class="bar" aria-hidden="true"><i style="width:${ancho}%;background:var(--out)"></i></span></button>`;
}

/* ---------- Gráfica de los últimos meses ---------- */

const MESES_GRAFICA = 6;
const ALTO_MAX = 140;     // alto máximo de una barra (px del viewBox)
const LINEA_BASE = 160;   // y de la línea base
const ANCHO_COLUMNA = 60; // espacio por mes
const ANCHO_BARRA = 19;

/** Barra vertical con esquinas superiores redondeadas (path SVG). */
function barra(x, valor, max, color) {
  const h = valor ? Math.max(2, (valor / max) * ALTO_MAX) : 0;
  if (!h) return '';
  const r = Math.min(4, h);
  return `<path d="M${x} ${LINEA_BASE}v${-(h - r)}q0 ${-r} ${r} ${-r}h${ANCHO_BARRA - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${color}"/>`;
}

/**
 * Ingresos y gastos de los últimos 6 meses (hasta el mes elegido).
 * Incluye una tabla alternativa accesible. El texto de #tip se actualiza
 * al pasar el ratón / enfocar una columna (ver ui/eventos.js → data-tip).
 */
export function graficaMensual() {
  const meses = Array.from({ length: MESES_GRAFICA }, (_, i) => sumaMes(state.mes, i - (MESES_GRAFICA - 1)));
  const datos = meses.map((m) => delMes(state.movs, m));
  const max = Math.max(...datos.flatMap((d) => [d.gasto, d.ingreso]), 1);

  const columnas = meses.map((m, i) => {
    const x = i * ANCHO_COLUMNA + 10;
    const tip = `${nombreMes(m, true)}: ingresos ${moneda(datos[i].ingreso)} · gastos ${moneda(datos[i].gasto)}`;
    return `<g class="col" tabindex="0" data-tip="${esc(tip)}"><rect x="${i * ANCHO_COLUMNA}" y="0" width="${ANCHO_COLUMNA}" height="180" fill="transparent"/>${barra(x, datos[i].ingreso, max, 'var(--in)')}${barra(x + 21, datos[i].gasto, max, 'var(--out)')}<text x="${x + 20}" y="177" text-anchor="middle">${esc(nombreMes(m))}</text><title>${esc(tip)}</title></g>`;
  }).join('');

  const tabla = meses
    .map((m, i) => `<div class="row tabla-fila"><div>${esc(nombreMes(m, true))}</div><div class="amt"><span class="good">+${moneda(datos[i].ingreso)}</span> <span class="out">−${moneda(datos[i].gasto)}</span></div></div>`)
    .join('');

  return `<div class="legend"><span><b style="background:var(--in)" aria-hidden="true"></b>Ingresos</span><span><b style="background:var(--out)" aria-hidden="true"></b>Gastos</span></div>
  <svg viewBox="0 0 360 182" role="img" aria-label="Ingresos y gastos de los últimos seis meses"><text x="0" y="12">${esc(moneda(max === 1 ? 0 : max))}</text><line x1="0" x2="360" y1="${LINEA_BASE}" y2="${LINEA_BASE}" stroke="var(--line)"/>${columnas}</svg>
  <div class="tip" id="tip">Toca un mes para ver sus cifras</div>
  <details><summary>Ver como tabla</summary>${tabla}</details>`;
}
