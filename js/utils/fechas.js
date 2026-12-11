/**
 * fechas.js
 * Aritmética de fechas sin dependencias. Formatos usados en toda la app:
 *   día → "AAAA-MM-DD"    mes → "AAAA-MM"
 */

const dosDigitos = (n) => String(n).padStart(2, '0');

/** Fecha de hoy en formato "AAAA-MM-DD" (hora local). */
export function hoyISO() {
  const d = new Date();
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

/** Mes actual en formato "AAAA-MM". */
export const mesActual = () => hoyISO().slice(0, 7);

/** Mes "AAAA-MM" de una fecha "AAAA-MM-DD". */
export const mesDe = (fecha) => fecha.slice(0, 7);

/** ¿Es un mes con formato "AAAA-MM"? */
export const esMesValido = (texto) => /^\d{4}-\d{2}$/.test(texto);

/** Meses que hay de `a` a `b` (ambos "AAAA-MM"). Negativo si `b` es anterior. */
export function difMeses(a, b) {
  const [anioA, mesA] = a.split('-').map(Number);
  const [anioB, mesB] = b.split('-').map(Number);
  return (anioB - anioA) * 12 + (mesB - mesA);
}

/** Suma `n` meses (puede ser negativo) a un mes "AAAA-MM". */
export function sumaMes(mes, n) {
  const [anio, m] = mes.split('-').map(Number);
  const d = new Date(anio, m - 1 + n, 1);
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}`;
}

/**
 * Próxima vez que cae un día del mes (ej. día de corte o de pago), contando hoy.
 * Si el mes no tiene ese día (31 en febrero) se usa el último día del mes.
 * @param {number} dia 1–31
 * @param {Date} hoy
 * @returns {{fecha: Date, dias: number}} fecha y días que faltan
 */
export function proximoDia(dia, hoy) {
  const enMes = (anio, mes) => new Date(anio, mes, Math.min(dia, new Date(anio, mes + 1, 0).getDate()));
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  let fecha = enMes(base.getFullYear(), base.getMonth());
  if (fecha < base) fecha = enMes(base.getFullYear(), base.getMonth() + 1);
  return { fecha, dias: Math.round((fecha - base) / 864e5) };
}

/** Fecha del día `dia` en el mes indicado (mes 0–11, puede desbordar); si no existe, el último día. */
export const diaEnMes = (anio, mes, dia) => new Date(anio, mes, Math.min(dia, new Date(anio, mes + 1, 0).getDate()));

/**
 * Último corte que ya ocurrió (contando hoy).
 * @param {number} corte día de corte 1–31
 * @param {Date} hoy
 * @returns {Date}
 */
export function ultimoCorte(corte, hoy) {
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const fecha = diaEnMes(base.getFullYear(), base.getMonth(), corte);
  return fecha <= base ? fecha : diaEnMes(base.getFullYear(), base.getMonth() - 1, corte);
}

/**
 * Próxima fecha límite de pago (contando hoy) y el corte al que corresponde.
 * El pago de un corte hecho en el mes M cae el día `pago` del mes M + `meses`.
 * @param {number} corte día de corte 1–31
 * @param {number} pago  día límite de pago 1–31
 * @param {number} meses meses entre el corte y su pago (0 = mismo mes)
 * @param {Date} hoy
 * @returns {{fecha: Date, dias: number, corte: Date}}
 */
export function proximoPago(corte, pago, meses, hoy) {
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  for (let i = -meses - 1; ; i++) {
    const mes = base.getMonth() + i;
    const fecha = diaEnMes(base.getFullYear(), mes + meses, pago);
    if (fecha >= base) {
      return { fecha, dias: Math.round((fecha - base) / 864e5), corte: diaEnMes(base.getFullYear(), mes, corte) };
    }
  }
}
