/**
 * formato.js
 * Conversión entre lo que ve el usuario y lo que se guarda.
 *
 * Convención clave: TODOS los montos se guardan como enteros en centavos
 * (ej. $12.50 → 1250) para evitar errores de redondeo con decimales.
 */
import { LOCALE, MONEDA } from '../config/constantes.js';

/** Centavos → texto de moneda. Ej: 123456 → "$1,234.56". */
export const moneda = (centavos) =>
  (centavos / 100).toLocaleString(LOCALE, { style: 'currency', currency: MONEDA });

/** Centavos → valor para un <input>. Ej: 1250 → "12.50". */
export const centavosATexto = (centavos) => (centavos / 100).toFixed(2);

/**
 * Texto escrito por el usuario → centavos.
 * Acepta "$1,234.5", "  20 ", "-3.25". Máximo 2 decimales.
 * @returns {number|null} null si el texto no es un número válido.
 */
export function aCentavos(texto) {
  const limpio = String(texto).replace(/[$,\s]/g, '');
  if (!/^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

/** "AAAA-MM" → "dic" (corto) o "diciembre de 2026" (largo). */
export function nombreMes(mes, largo = false) {
  const [anio, n] = mes.split('-').map(Number);
  const opciones = largo ? { month: 'long', year: 'numeric' } : { month: 'short' };
  return new Date(anio, n - 1, 1).toLocaleDateString(LOCALE, opciones);
}

/** "AAAA-MM" → "dic 2026". */
export const mesCorto = (mes) => `${nombreMes(mes)} ${mes.slice(0, 4)}`;

/** "AAAA-MM-DD" → "10 dic 2026". */
export function fechaCorta(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Date → "10 dic". */
export const diaMes = (fecha) => fecha.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });
