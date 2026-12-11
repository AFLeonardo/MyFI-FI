/**
 * views/categorias.js
 * Pestaña "Categorías": cuánto se fue a cada categoría en el mes elegido,
 * y alta / edición de categorías.
 */
import { delMes } from '../../domain/calculos.js';
import { enMes } from '../../domain/msi.js';
import { categorias } from '../../data/repositorio.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { moneda, nombreMes } from '../../utils/formato.js';
import { barraCategoria } from '../components/graficas.js';

/**
 * Tarjeta con todas las categorías de un tipo, ordenadas por monto.
 * @param {'gasto'|'ingreso'} tipo
 * @param {string} titulo
 * @param {number} total total del mes de ese tipo
 */
function bloqueCategorias(tipo, titulo, total) {
  const { movs, mes } = state;
  const configuradas = categorias(tipo);
  const usadas = movs.filter((m) => m.tipo === tipo).map((m) => m.cat).filter(Boolean);
  const montoDe = (cat) => movs.reduce((x, m) => (m.tipo === tipo && m.cat === cat ? x + enMes(m, mes) : x), 0);

  const lista = [...new Set([...configuradas, ...usadas])]
    .map((c) => [c, montoDe(c)])
    .sort((x, y) => y[1] - x[1]);
  const max = lista[0]?.[1] || 0;

  const filas = lista.map(([c, v]) =>
    `<div class="row cat-fila"><div class="cat-barra">${barraCategoria(c, v, total, max)}</div><button type="button" class="btn sm sec" data-edcat="${esc(c)}" data-t="${tipo}" aria-label="Editar ${esc(c)}">Editar</button></div>`).join('');

  return `<section class="card"><div class="card-cab"><h2>${titulo}</h2><span class="amt total-cab">${moneda(total)}</span></div>${filas}<div class="mini"><button type="button" class="btn sm sec" data-nuevacat="${tipo}">+ Nueva categoría</button></div></section>`;
}

export function vistaCategorias() {
  const delMesActual = delMes(state.movs, state.mes);
  return `<div class="encabezado"><p class="sub">Cifras de ${esc(nombreMes(state.mes, true))}. Toca una categoría para ver sus movimientos.</p></div><div class="grid two">${bloqueCategorias('gasto', 'Gastos', delMesActual.gasto)}${bloqueCategorias('ingreso', 'Ingresos', delMesActual.ingreso)}</div>`;
}
