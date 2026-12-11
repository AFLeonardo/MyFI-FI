/**
 * movimientos.js
 * Reglas sobre el nombre y la nota de un movimiento.
 *
 * - nombre → lo que identifica al movimiento ("Tacos con amigos", "Quincena").
 * - nota   → detalle opcional que se muestra debajo.
 *
 * Compatibilidad: los movimientos guardados antes de que existiera `nombre`
 * usaban la nota como título. Para ellos la nota hace de nombre, así se ven
 * igual que siempre y no hace falta migrar los datos guardados.
 */

/** ¿Se guardó antes de que existiera el campo `nombre`? */
const esAntiguo = (m) => m.nombre === undefined;

/** Nombre que le puso el usuario ('' si no tiene). */
export const nombreDe = (m) => (esAntiguo(m) ? m.nota : m.nombre) || '';

/** Nota adicional ('' si no tiene, o si es antiguo y la nota ya hace de nombre). */
export const notaDe = (m) => (esAntiguo(m) ? '' : m.nota) || '';
