/**
 * views/inversiones.js
 * Pestaña "Inversiones": valor total, ganancia/pérdida e historial.
 */
import { totales } from '../../domain/calculos.js';
import { state } from '../../state/store.js';
import { mesActual } from '../../utils/fechas.js';
import { moneda } from '../../utils/formato.js';
import { listaOVacio } from '../components/comunes.js';
import { filaInversion } from '../components/cuentas.js';
import { filaMovimiento } from '../components/movimientos.js';
import { suma } from '../components/suma.js';

const MAX_HISTORIAL = 30;

export function vistaInversiones() {
  const { cuentas, movs } = state;
  const t = totales(cuentas, movs, mesActual());
  const inversiones = cuentas.filter((c) => c.tipo === 'inversion');
  const esInversion = (id) => inversiones.some((c) => c.id === id);
  const historial = movs.filter((m) => esInversion(m.cuenta) || esInversion(m.destino));
  const claseG = t.ganancia < 0 ? 'bad' : t.ganancia > 0 ? 'good' : '';

  return `<div class="encabezado"><p class="sub">Toca una inversión para editarla.</p><button type="button" class="btn sec" data-nueva-cta="inversion">+ Nueva inversión</button></div>
  <div class="banda una">${suma('Valor de tus inversiones', [
    ['', 'Aportado neto', moneda(t.invertido - t.ganancia), 'Lo que has metido menos lo que has retirado'],
    [t.ganancia < 0 ? '−' : '+', t.ganancia < 0 ? 'Pérdida' : 'Ganancia', moneda(Math.abs(t.ganancia)), '', claseG],
  ], ['Valor actual', moneda(t.invertido), ''])}</div>
  <section class="card"><h2>Tus inversiones</h2>${listaOVacio(inversiones, (c) => filaInversion(c, t.s[c.id]), 'Crea una por cada lugar donde inviertes (por ejemplo CETES, un fondo o acciones).')}</section>
  <section class="card"><h2>Historial</h2>${listaOVacio(historial.slice(0, MAX_HISTORIAL), (m) => filaMovimiento(m), 'Sin movimientos de inversión.')}</section>`;
}
