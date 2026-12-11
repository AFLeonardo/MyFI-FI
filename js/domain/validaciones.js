/**
 * validaciones.js
 * Comprueban que los datos leídos (almacenamiento, nube o respaldo) tengan
 * la forma esperada. Lo que no pase se ignora, para que un dato corrupto
 * no rompa toda la app.
 */
import { MAX_MSI, TIPOS_CUENTA, TIPOS_MOVIMIENTO } from '../config/constantes.js';

/** Cuenta: { id, nombre, tipo, inicial, limite?, corte?, pago?, pagoMeses?, aportado? } */
export function validaCuenta(c) {
  return c && typeof c.id === 'string' && typeof c.nombre === 'string'
    && c.tipo in TIPOS_CUENTA && Number.isFinite(c.inicial);
}

/** Campos MSI coherentes (solo en gastos). */
export function validaMsi(m) {
  if (!m.msi) return true;
  const pagadas = m.pagadas || 0;
  return m.tipo === 'gasto'
    && Number.isInteger(m.msi) && m.msi > 1 && m.msi <= MAX_MSI
    && Number.isInteger(pagadas) && pagadas >= 0 && pagadas < m.msi
    && /^\d{4}-\d{2}$/.test(m.primera);
}

/**
 * Movimiento: { id, tipo, monto, fecha, cuenta, nombre?, nota?, destino?, cat?, msi?… }
 * `nombre` es opcional para seguir aceptando movimientos guardados antes de que existiera.
 */
export function validaMov(m) {
  return m && typeof m.id === 'string' && TIPOS_MOVIMIENTO.includes(m.tipo)
    && Number.isFinite(m.monto) && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha)
    && typeof m.cuenta === 'string'
    && (m.nombre === undefined || typeof m.nombre === 'string')
    && validaMsi(m);
}

/** Categoría guardada: { t: 'gasto'|'ingreso', n: nombre } */
export const validaCat = (c) =>
  c && ['gasto', 'ingreso'].includes(c.t) && typeof c.n === 'string' && c.n.trim() !== '';
