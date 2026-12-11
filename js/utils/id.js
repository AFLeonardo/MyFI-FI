/**
 * id.js
 * Identificadores únicos para cuentas y movimientos.
 * Empiezan por la marca de tiempo, así que ordenarlos como texto
 * también los ordena (aprox.) por momento de creación.
 */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
