/**
 * views/movimientos.js
 * Pestaña "Movimientos": lista del mes con filtros por cuenta, tipo,
 * categoría y texto. Al escribir en los filtros solo se repinta #lista
 * (ver ui/eventos.js) para no perder el foco del campo.
 */
import { delMes } from '../../domain/calculos.js';
import { enMes } from '../../domain/msi.js';
import { categorias } from '../../data/repositorio.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { moneda, nombreMes } from '../../utils/formato.js';
import { listaOVacio, meta } from '../components/comunes.js';
import { filaMovimiento } from '../components/movimientos.js';

const OPCIONES_TIPO = [
  ['gasto', 'Gastos'],
  ['ingreso', 'Ingresos'],
  ['transferencia', 'Transferencias y pagos'],
  ['rendimiento', 'Rendimientos'],
];

/** Movimientos del mes elegido que cumplen todos los filtros. */
function movimientosFiltrados() {
  const { movs, mes, filtro } = state;
  const q = filtro.texto.toLowerCase();
  return movs.filter((m) =>
    (m.fecha.startsWith(mes) || enMes(m, mes))                           // del mes (o con mensualidad en él)
    && (!filtro.cuenta || m.cuenta === filtro.cuenta || m.destino === filtro.cuenta)
    && (!filtro.tipo || m.tipo === filtro.tipo)
    && (!filtro.cat || m.cat === filtro.cat)
    && (!q || `${m.nombre || ''} ${m.nota || ''} ${m.cat || ''}`.toLowerCase().includes(q)));
}

/** Contenido de #lista: totales filtrados + filas. */
export function htmlListaMovimientos() {
  const lista = movimientosFiltrados();
  const tot = delMes(lista, state.mes);
  const filas = listaOVacio(lista, (m) => filaMovimiento(m, m.msi && enMes(m, state.mes) ? state.mes : null), 'No hay movimientos con estos filtros.');
  return `<p class="resumen-lista">${meta([`${lista.length} movimiento(s)`, `Ingresos <b class="num good">${moneda(tot.ingreso)}</b>`, `Gastos <b class="num">${moneda(tot.gasto)}</b>`])}</p>${filas}`;
}

/** <option> de un select, marcando la seleccionada. */
const opciones = (pares, seleccionada) =>
  pares.map(([valor, texto]) => `<option value="${esc(valor)}" ${seleccionada === valor ? 'selected' : ''}>${esc(texto)}</option>`).join('');

export function vistaMovimientos() {
  const { cuentas, movs, filtro, mes } = state;
  // Categorías configuradas + las que aparecen en movimientos antiguos.
  const cats = [...new Set([...categorias('gasto'), ...categorias('ingreso'), ...movs.map((m) => m.cat).filter(Boolean)])];

  return `<div class="filters">
    <select data-f="cuenta" aria-label="Cuenta"><option value="">Todas las cuentas</option>${opciones(cuentas.map((c) => [c.id, c.nombre]), filtro.cuenta)}</select>
    <select data-f="tipo" aria-label="Tipo"><option value="">Todos los tipos</option>${opciones(OPCIONES_TIPO, filtro.tipo)}</select>
    <select data-f="cat" aria-label="Categoría"><option value="">Todas las categorías</option>${opciones(cats.map((c) => [c, c]), filtro.cat)}</select>
    <input data-f="texto" placeholder="Buscar por nombre…" aria-label="Buscar por nombre, nota o categoría" value="${esc(filtro.texto)}">
  </div><section class="card"><h2>Movimientos de ${esc(nombreMes(mes, true))}</h2><div id="lista">${htmlListaMovimientos()}</div></section>`;
}
