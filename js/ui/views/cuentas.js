/**
 * views/cuentas.js
 * Pestaña "Cuentas y tarjetas": alta y edición de cuentas, estado de las
 * tarjetas de crédito y compras a meses sin intereses.
 */
import { totales } from '../../domain/calculos.js';
import { state } from '../../state/store.js';
import { mesActual } from '../../utils/fechas.js';
import { listaOVacio } from '../components/comunes.js';
import { filaCuenta, tarjetaCredito } from '../components/cuentas.js';
import { listaMsi } from '../components/movimientos.js';

export function vistaCuentas() {
  const { cuentas, movs } = state;
  const t = totales(cuentas, movs, mesActual());
  const tarjetas = cuentas.filter((c) => c.tipo === 'credito');
  const otras = cuentas.filter((c) => c.tipo !== 'credito' && c.tipo !== 'inversion');

  return `<div class="encabezado"><p class="sub">Toca una cuenta para editarla o eliminarla.</p><button type="button" class="btn sec" data-nueva-cta>+ Nueva cuenta o tarjeta</button></div>
  <div class="grid two">
  <section class="card"><h2>Tarjetas de crédito</h2>${listaOVacio(tarjetas, (c) => tarjetaCredito(c, t.s[c.id], t.porTarjeta[c.id]), 'Sin tarjetas todavía.')}</section>
  <section class="card"><h2>Cuentas</h2>${listaOVacio(otras, (c) => filaCuenta(c, t.s[c.id]), 'Sin cuentas todavía.')}</section>
  </div>
  <section class="card"><h2>Compras a meses sin intereses</h2>${listaMsi()}</section>`;
}
