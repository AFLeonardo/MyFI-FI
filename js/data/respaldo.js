/**
 * respaldo.js
 * Exportar e importar todos los datos como texto JSON.
 */
import { DOC_CATEGORIAS, DOC_CUENTAS } from '../config/constantes.js';
import { validaCat, validaCuenta, validaMov } from '../domain/validaciones.js';
import { state } from '../state/store.js';

/** Todos los documentos como texto JSON. */
export const exportarRespaldo = () => JSON.stringify(state.docs);

/**
 * Lee y valida un respaldo.
 * @returns {object} documentos listos para guardar
 * @throws si el texto no es un respaldo válido
 */
export function leerRespaldo(texto) {
  const o = JSON.parse(texto);
  const docs = {};
  if (!o || !Array.isArray(o[DOC_CUENTAS]?.items) || !o[DOC_CUENTAS].items.every(validaCuenta)) {
    throw new Error('Respaldo sin cuentas válidas');
  }

  for (const [clave, valor] of Object.entries(o)) {
    if (clave === DOC_CUENTAS) docs[clave] = { items: valor.items };
    else if (clave === DOC_CATEGORIAS && Array.isArray(valor.items) && valor.items.every(validaCat)) docs[clave] = { items: valor.items };
    else if (/^mov-\d{4}-\d{2}$/.test(clave) && Array.isArray(valor.items) && valor.items.every(validaMov)) docs[clave] = { items: valor.items };
    else throw new Error('Documento desconocido o inválido: ' + clave);
  }
  return docs;
}

/**
 * Prepara los cambios para reemplazar TODO por el respaldo:
 * los documentos actuales que no vienen en él se vacían.
 */
export function cambiosParaRestaurar(texto) {
  const docs = leerRespaldo(texto);
  Object.keys(state.docs).forEach((k) => { if (!(k in docs)) docs[k] = { items: [] }; });
  return docs;
}
