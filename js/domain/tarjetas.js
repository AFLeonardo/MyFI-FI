/**
 * tarjetas.js
 * Reglas de las fechas de corte y pago de las tarjetas de crédito.
 */

/** Máximo de meses que puede haber entre un corte y su fecha límite de pago. */
export const MAX_MESES_PAGO = 2;

/**
 * Meses entre el corte y su fecha límite de pago (0 = el pago cae en el mismo mes).
 * Las tarjetas guardadas antes de que existiera `pagoMeses` lo deducen de los días:
 * si el día de pago no es posterior al de corte, el pago es al mes siguiente.
 * @param {{corte?: number, pago?: number, pagoMeses?: number}} c
 */
export function mesesHastaPago(c) {
  if (Number.isInteger(c.pagoMeses) && c.pagoMeses >= 0 && c.pagoMeses <= MAX_MESES_PAGO) return c.pagoMeses;
  return c.pago > c.corte ? 0 : 1;
}
