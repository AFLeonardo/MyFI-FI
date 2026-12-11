/**
 * components/movimientos.js
 * Fila de un movimiento y lista de compras a meses sin intereses.
 */
import { nombreDe, notaDe } from '../../domain/movimientos.js';
import { cuota, enMes, porVenir } from '../../domain/msi.js';
import { buscarCuenta, nombreCuenta, state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { difMeses, mesActual } from '../../utils/fechas.js';
import { fechaCorta, mesCorto, moneda } from '../../utils/formato.js';
import { meta, vacio } from './comunes.js';

/** Nombre descriptivo de una transferencia según las cuentas involucradas. */
function tipoDeTransferencia(m) {
  const destino = buscarCuenta(m.destino)?.tipo;
  const origen = buscarCuenta(m.cuenta)?.tipo;
  if (destino === 'credito') return 'Pago de tarjeta';
  if (destino === 'inversion') return 'Aportación a inversión';
  if (origen === 'inversion') return 'Retiro de inversión';
  return 'Transferencia';
}

/**
 * Fila clicable de un movimiento (abre el formulario de edición).
 * @param {object} m movimiento
 * @param {string|null} [mesVisible] si se indica y es una compra a MSI,
 *        muestra la mensualidad de ese mes en vez del total.
 */
export function filaMovimiento(m, mesVisible) {
  const esRendimiento = m.tipo === 'rendimiento';
  const esTransferencia = m.tipo === 'transferencia';

  const signo = m.tipo === 'gasto' ? '−'
    : m.tipo === 'ingreso' ? '+'
    : esRendimiento ? (m.monto < 0 ? '−' : '+')
    : '';

  // Título: el nombre del usuario o, si no puso uno, una descripción automática.
  const titulo = nombreDe(m)
    || (esRendimiento ? (m.monto < 0 ? 'Pérdida de inversión' : 'Rendimiento')
      : esTransferencia ? tipoDeTransferencia(m)
      : m.cat);

  const detalle = esTransferencia ? [`${nombreCuenta(m.cuenta)} → ${nombreCuenta(m.destino)}`]
    : esRendimiento ? [nombreCuenta(m.cuenta)]
    : [m.cat, nombreCuenta(m.cuenta)];

  let valor = Math.abs(m.monto);
  if (m.msi) {
    if (mesVisible) {
      valor = enMes(m, mesVisible);
      detalle.push(`Mensualidad ${difMeses(m.primera, mesVisible) + 1} de ${m.msi} (total ${moneda(m.monto)})`);
    } else {
      detalle.push(`${m.msi} MSI`);
    }
  }
  const nota = notaDe(m);
  if (nota) detalle.push(nota);

  const color = m.tipo === 'ingreso' || (esRendimiento && m.monto > 0) ? 'good' : esRendimiento ? 'bad' : '';

  return `<div class="row click mov" tabindex="0" role="button" data-mov="${esc(m.id)}"><span class="mov-fecha">${esc(fechaCorta(m.fecha))}</span><div class="mov-texto"><span class="row-nombre">${esc(titulo)}</span>${meta(detalle.map(esc))}</div><div class="amt ${color}">${signo}${moneda(valor)}</div></div>`;
}

/** Compras a MSI que todavía tienen mensualidades este mes o después. */
export function listaMsi() {
  const hoy = mesActual();
  const activas = state.movs.filter((m) => m.msi && difMeses(hoy, m.primera) + m.msi > 0);
  if (!activas.length) return vacio('No tienes compras a meses activas. Regístralas como gasto con una tarjeta de crédito.');

  const totalMes = activas.reduce((t, m) => t + enMes(m, hoy), 0);

  const filas = activas.map((m) => {
    const i = difMeses(m.primera, hoy);                 // índice de la mensualidad de este mes
    const n = Math.max(0, Math.min(m.msi, i + 1));      // mensualidades transcurridas
    const resta = porVenir(m, hoy) + (i >= (m.pagadas || 0) ? enMes(m, hoy) : 0);
    const estado = i < 0 ? 'Empieza en ' + esc(mesCorto(m.primera)) : `Mensualidad ${n} de ${m.msi}`;

    return `<div class="row click bloque" tabindex="0" role="button" data-mov="${esc(m.id)}"><div class="bloque-cab"><span class="row-nombre">${esc(nombreDe(m) || m.cat)}</span><span class="amt">${moneda(cuota(m, 0))}/mes</span></div>
    <div class="bar" aria-hidden="true"><i style="width:${(n / m.msi) * 100}%;background:var(--accent)"></i></div>
    ${meta([estado, esc(nombreCuenta(m.cuenta)), `Falta desde este mes: <span class="num">${moneda(resta)}</span>`])}</div>`;
  });

  return `<p class="resumen-lista">Mensualidades de este mes <b class="num">${moneda(totalMes)}</b></p>` + filas.join('');
}
