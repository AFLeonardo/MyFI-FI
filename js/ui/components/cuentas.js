/**
 * components/cuentas.js
 * Filas de cuentas: normales, tarjetas de crédito e inversiones.
 */
import { TIPOS_CUENTA } from '../../config/constantes.js';
import { aportado } from '../../domain/calculos.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { mesesHastaPago } from '../../domain/tarjetas.js';
import { proximoDia, proximoPago } from '../../utils/fechas.js';
import { meta } from './comunes.js';
import { diaMes, moneda } from '../../utils/formato.js';

/** Umbrales de uso del crédito para el color de la barra. */
const USO_ALTO = 0.7;
const USO_MEDIO = 0.3;
/** Días antes del pago en que se muestra la alerta ⚠. */
export const DIAS_ALERTA_PAGO = 5;

/** Cuenta de débito, efectivo o ahorro. */
export function filaCuenta(c, saldo) {
  return `<div class="row click" tabindex="0" role="button" data-cta="${esc(c.id)}"><div><span class="row-nombre">${esc(c.nombre)}</span>${meta([TIPOS_CUENTA[c.tipo]])}</div><div class="amt ${saldo < 0 ? 'bad' : ''}">${moneda(saldo)}</div></div>`;
}

/** "hoy", "en 1 día", "en 5 días". */
export const cuandoTexto = (dias) => (dias === 0 ? 'hoy' : 'en ' + dias + (dias === 1 ? ' día' : ' días'));

/**
 * Próximo corte y próxima fecha límite de pago de una tarjeta.
 * El pago se liga a su corte: un corte el 4 dic con pago el 4 ene se paga en enero.
 * @returns {{corte: {fecha: Date, dias: number}|null, pago: {fecha: Date, dias: number, corte?: Date}|null}}
 */
export function fechasDeTarjeta(c, hoy = new Date()) {
  return {
    corte: c.corte ? proximoDia(c.corte, hoy) : null,
    pago: !c.pago ? null : c.corte ? proximoPago(c.corte, c.pago, mesesHastaPago(c), hoy) : proximoDia(c.pago, hoy),
  };
}

/** Próximas fechas de corte y pago de una tarjeta (con alerta si el pago está cerca). */
function fechasTarjeta(c, deuda) {
  const { corte, pago } = fechasDeTarjeta(c);
  const fechas = [];
  if (corte) fechas.push(`Corte: ${diaMes(corte.fecha)}`);
  if (pago) {
    const urgente = pago.dias <= DIAS_ALERTA_PAGO && deuda;
    const deCorte = pago.corte ? `, del corte del ${diaMes(pago.corte)}` : '';
    fechas.push(`<span class="${urgente ? 'tag tag--warn' : ''}">Pago: ${diaMes(pago.fecha)} (${cuandoTexto(pago.dias)}${deCorte})</span>`);
  }
  return fechas;
}

/**
 * Tarjeta de crédito: deuda, uso del límite y fechas.
 * @param {object} c       cuenta tipo crédito
 * @param {number} saldo   saldo (negativo = deuda)
 * @param {{futuro:number, exigible:number}} [info] reparto de la deuda MSI (de totales())
 * @param {{detalle?: boolean}} [opciones] detalle: al tocarla abre su detalle (data-tdc) en vez del formulario (data-cta)
 */
export function tarjetaCredito(c, saldo, info, { detalle = false } = {}) {
  const deuda = Math.max(0, -saldo);
  const aFavor = Math.max(0, saldo);
  const uso = c.limite ? deuda / c.limite : 0;
  const color = uso > USO_ALTO ? 'var(--bad)' : uso > USO_MEDIO ? 'var(--warn)' : 'var(--in)';
  const fechas = fechasTarjeta(c, deuda);

  const barraLimite = c.limite
    ? `<div class="bar" aria-hidden="true"><i style="width:${Math.min(100, uso * 100)}%;background:${color}"></i></div>${meta([`<span class="${uso > USO_ALTO ? 'bad' : ''}">${Math.round(uso * 100)}% usado${uso > USO_ALTO ? ' (muy alto)' : ''}</span>`, `Te quedan <span class="num">${moneda(c.limite - deuda + aFavor)}</span> de <span class="num">${moneda(c.limite)}</span>`])}`
    : '';
  const repartoMsi = info?.futuro
    ? meta([`Corresponde hasta este mes: <b class="num">${moneda(info.exigible)}</b>`, `En meses futuros: <span class="num">${moneda(info.futuro)}</span>`])
    : '';

  const accion = detalle ? `data-tdc="${esc(c.id)}" aria-label="Ver detalle de ${esc(c.nombre)}"` : `data-cta="${esc(c.id)}"`;
  return `<div class="row click bloque" tabindex="0" role="button" ${accion}>
    <div class="bloque-cab"><span class="row-nombre">${esc(c.nombre)}</span><span class="amt ${aFavor ? 'good' : deuda ? 'bad' : ''}">${aFavor ? 'A favor ' + moneda(aFavor) : 'Debes ' + moneda(deuda)}</span></div>
    ${barraLimite}
    ${repartoMsi}
    ${fechas.length ? meta(fechas) : ''}
    </div>`;
}

/** Inversión: valor, ganancia/pérdida y botones de acción rápida. */
export function filaInversion(c, saldo) {
  const puesto = aportado(c, state.movs);
  const ganancia = saldo - puesto;
  const claseG = ganancia < 0 ? 'bad' : ganancia > 0 ? 'good' : '';
  const flecha = ganancia < 0 ? '▼ −' : ganancia > 0 ? '▲ +' : '';
  const porcentaje = puesto > 0 && ganancia ? ` (${((ganancia / puesto) * 100).toFixed(1)}%)` : '';
  const id = esc(c.id);

  return `<div class="row inversion"><div class="click inversion-cab" tabindex="0" role="button" data-cta="${id}"><div><span class="row-nombre">${esc(c.nombre)}</span>${meta([`Aportado neto: <span class="num">${moneda(puesto)}</span>`])}</div><div class="amt">${moneda(saldo)}<span class="sub ${claseG}">${flecha}${moneda(Math.abs(ganancia))}${porcentaje}</span></div></div>
  <div class="mini"><button type="button" class="btn sm sec" data-inv="aportar" data-id="${id}">Aportar</button><button type="button" class="btn sm sec" data-inv="retirar" data-id="${id}">Retirar</button><button type="button" class="btn sm sec" data-inv="valor" data-id="${id}">Actualizar valor</button></div></div>`;
}
