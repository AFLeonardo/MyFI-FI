/**
 * msi.js
 * Reglas de las compras a Meses Sin Intereses (MSI).
 *
 * Un gasto a MSI tiene, además de los campos normales:
 *   msi      → número de mensualidades (2–60)
 *   primera  → mes de la primera mensualidad ("AAAA-MM")
 *   pagadas  → mensualidades que ya estaban pagadas antes de usar la app
 *
 * Funciones puras: no leen estado global ni tocan el DOM.
 */
import { difMeses, mesDe, sumaMes } from '../utils/fechas.js';

/**
 * Importe de la mensualidad número `i` (desde 0).
 * Todas son iguales salvo la última, que absorbe los centavos sobrantes.
 */
export function cuota(mov, i) {
  const base = Math.floor(mov.monto / mov.msi);
  return i === mov.msi - 1 ? mov.monto - base * (mov.msi - 1) : base;
}

/**
 * Lo que un gasto suma a la deuda de la tarjeta.
 * En MSI se descuentan las mensualidades pagadas antes de usar la app.
 */
export const cargo = (mov) =>
  mov.msi ? mov.monto - Math.floor(mov.monto / mov.msi) * (mov.pagadas || 0) : mov.monto;

/**
 * Cuánto de un movimiento corresponde a un mes.
 * - Movimiento normal: su monto completo si la fecha cae en ese mes.
 * - Compra a MSI: solo la mensualidad que toca ese mes.
 */
export function enMes(mov, mes) {
  if (!mov.msi) return mov.fecha.startsWith(mes) ? mov.monto : 0;
  const i = difMeses(mov.primera, mes);
  return i >= 0 && i < mov.msi ? cuota(mov, i) : 0;
}

/** Suma de las mensualidades que tocan DESPUÉS del mes indicado. */
export function porVenir(mov, mes) {
  let total = 0;
  for (let i = mov.pagadas || 0; i < mov.msi; i++) {
    if (difMeses(mes, mov.primera) + i > 0) total += cuota(mov, i);
  }
  return total;
}

/**
 * Mes en que se cobra la primera mensualidad: el de la compra o, si se
 * compró después del día de corte de la tarjeta, el siguiente.
 * @param {string} fecha "AAAA-MM-DD"
 * @param {object|undefined} tarjeta cuenta con `corte` opcional
 */
export function mesPrimeraMensualidad(fecha, tarjeta) {
  const mes = mesDe(fecha);
  return tarjeta?.corte && Number(fecha.slice(8)) > tarjeta.corte ? sumaMes(mes, 1) : mes;
}
