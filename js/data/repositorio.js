/**
 * repositorio.js
 * Única puerta de entrada a los datos (patrón Repository).
 *
 * - Carga los documentos desde el almacén elegido (nube o local). En modo
 *   nube deja además una copia en el dispositivo.
 * - Deriva `state.cuentas` y `state.movs` a partir de `state.docs`.
 * - Construye los "cambios" (documentos completos a reescribir) y los guarda
 *   con actualización optimista: se pinta primero y, si falla, se revierte.
 *
 * Las vistas y formularios nunca tocan localStorage ni la nube directamente.
 */
import {
  CATEGORIAS_GASTO_DEFAULT, CATEGORIAS_INGRESO_DEFAULT,
  DOC_CATEGORIAS, DOC_CUENTAS, PREFIJO_DOC_MES,
} from '../config/constantes.js';
import { validaCat, validaCuenta, validaMov } from '../domain/validaciones.js';
import { mesDe } from '../utils/fechas.js';
import { emit, state } from '../state/store.js';
import { crearAlmacenLocal, escribirCopiaLocal, leerCopiaLocal, pedirAlmacenamientoPersistente } from './almacen/local.js';
import { conectarNube } from './almacen/nube.js';

/** Almacén activo (estrategia). Se decide en iniciar(). */
let almacen = null;

/* =========================================================================
   Lectura
   ========================================================================= */

/** Clave del documento de un mes. Ej: "2026-12" → "mov-2026-12". */
export const claveMes = (mes) => PREFIJO_DOC_MES + mes;

/** Claves de todos los documentos de movimientos. */
export const clavesDeMeses = () => Object.keys(state.docs).filter((k) => k.startsWith(PREFIJO_DOC_MES));

/** Recalcula cuentas y movimientos a partir de los documentos (descarta los inválidos). */
export function recomponer() {
  state.cuentas = (state.docs[DOC_CUENTAS]?.items || []).filter(validaCuenta);
  state.movs = clavesDeMeses()
    .flatMap((k) => state.docs[k].items || [])
    .filter(validaMov)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
}

/**
 * Nombres de categoría de un tipo. Si el usuario no ha definido ninguna,
 * se usan las predeterminadas. Devuelve siempre un arreglo nuevo (se puede mutar).
 * @param {'gasto'|'ingreso'} tipo
 */
export function categorias(tipo) {
  const guardadas = (state.docs[DOC_CATEGORIAS]?.items || []).filter(validaCat);
  const delTipo = guardadas.filter((c) => c.t === tipo).map((c) => c.n);
  if (delTipo.length) return delTipo;
  return [...(tipo === 'gasto' ? CATEGORIAS_GASTO_DEFAULT : CATEGORIAS_INGRESO_DEFAULT)];
}

/** Copia del documento de un mes, lista para modificarse sin tocar el original. */
const docMes = (mes) => ({ items: [...(state.docs[claveMes(mes)]?.items || [])] });

/* =========================================================================
   Constructores de cambios
   Devuelven { claveDoc: documentoCompleto } para pasárselo a guardar().
   ========================================================================= */

/** Documento de categorías a partir de las dos listas de nombres. */
export const cambiosCategorias = (gasto, ingreso) => ({
  [DOC_CATEGORIAS]: {
    items: [...gasto.map((n) => ({ t: 'gasto', n })), ...ingreso.map((n) => ({ t: 'ingreso', n }))],
  },
});

/** Reemplaza la lista completa de cuentas. */
export const cambiosCuentas = (items) => ({ [DOC_CUENTAS]: { items } });

/** Quita un movimiento de su documento mensual. */
export function cambiosAlQuitarMovimiento(mov) {
  const mes = mesDe(mov.fecha);
  const doc = docMes(mes);
  doc.items = doc.items.filter((x) => x.id !== mov.id);
  return { [claveMes(mes)]: doc };
}

/**
 * Crea o actualiza un movimiento. Si al editarlo cambió de mes,
 * también lo quita del documento del mes anterior.
 * @param {object} nuevo     movimiento a guardar
 * @param {object} [anterior] versión previa (al editar)
 */
export function cambiosAlGuardarMovimiento(nuevo, anterior) {
  const mes = mesDe(nuevo.fecha);
  const doc = docMes(mes);
  doc.items = doc.items.filter((x) => x.id !== nuevo.id);
  doc.items.push(nuevo);

  const cambios = { [claveMes(mes)]: doc };
  if (anterior && mesDe(anterior.fecha) !== mes) Object.assign(cambios, cambiosAlQuitarMovimiento(anterior));
  return cambios;
}

/** Renombra una categoría en todos los movimientos que la usan. */
export function cambiosAlRenombrarCategoria(tipo, vieja, nueva) {
  const cambios = {};
  const afectado = (m) => m.tipo === tipo && m.cat === vieja;
  for (const clave of clavesDeMeses()) {
    const items = state.docs[clave].items || [];
    if (items.some(afectado)) cambios[clave] = { items: items.map((m) => (afectado(m) ? { ...m, cat: nueva } : m)) };
  }
  return cambios;
}

/* =========================================================================
   Escritura
   ========================================================================= */

/**
 * Guarda documentos completos con actualización optimista:
 * la interfaz se actualiza al instante y, si el guardado falla, se revierte.
 * @param {Record<string, {items: any[]}>} cambios
 */
export async function guardar(cambios) {
  const antes = { ...state.docs };
  Object.assign(state.docs, cambios);
  recomponer();
  emit('cambio');

  try {
    await almacen.guardar(cambios, state.docs);
    if (almacen.modo === 'nube') {
      copiarAlDispositivo(state.docs);
      emit('aviso', '');
    }
  } catch {
    state.docs = antes;
    recomponer();
    emit('cambio');
    emit('aviso', almacen.modo === 'nube'
      ? 'No se pudo guardar el último cambio. Revisa tu conexión e inténtalo otra vez.'
      : 'No se pudo guardar el último cambio en este dispositivo: puede que el navegador no tenga espacio. Haz un respaldo desde la pestaña Respaldo.');
  }
}

/**
 * En modo nube, deja también una copia en el dispositivo. Si después la app
 * se abre fuera de Claude (o sin conexión con la nube), los datos siguen ahí.
 * Si falla (ej. sin espacio) no pasa nada: la nube sigue siendo la fuente principal.
 */
function copiarAlDispositivo(docs) {
  try { escribirCopiaLocal(docs); } catch { /* la copia local es opcional en modo nube */ }
}

/** Mensaje fijo del modo local. */
const AVISO_MODO_LOCAL = 'Tus datos se guardan en este dispositivo, en este navegador. No uses modo incógnito (ahí se borran al cerrar) y haz un respaldo de vez en cuando desde la pestaña Respaldo.';

/* =========================================================================
   Arranque
   ========================================================================= */

/** Elige el almacén (nube si está disponible, si no local) y carga los datos. */
export async function iniciar() {
  // Pide al navegador que no borre los datos guardados en el dispositivo.
  pedirAlmacenamientoPersistente();

  try {
    const nube = await conectarNube();
    if (nube) {
      almacen = nube;
      const espera = setTimeout(() => emit('aviso', 'Todavía no se puede leer tu información. Espera un momento.'), 10000);

      nube.escuchar(
        (docs, { desdeCache }) => {
          if (!desdeCache) {
            clearTimeout(espera);
            emit('aviso', '');
            copiarAlDispositivo(docs);
          }
          state.docs = docs;
          recomponer();
          const primeraCarga = !state.listo;
          state.listo = true;
          // Si llega una actualización mientras el usuario escribe, no le borramos lo que escribe.
          emit('cambio', { respetarFoco: !primeraCarga });
        },
        () => {
          clearTimeout(espera);
          emit('aviso', 'Se perdió el acceso a tus datos. Vuelve a abrir la app.');
        },
      );
      return;
    }
  } catch {
    // Cualquier error con la nube → seguimos en modo local.
  }

  // Modo local: los datos viven en el dispositivo.
  almacen = crearAlmacenLocal();
  const { docs, danado } = leerCopiaLocal();
  state.docs = docs;
  recomponer();
  state.listo = true;
  emit('aviso', danado
    ? 'Los datos guardados en este dispositivo estaban dañados y no se pudieron leer. Se apartó una copia; si tienes un respaldo, restáuralo desde la pestaña Respaldo.'
    : AVISO_MODO_LOCAL);
  emit('cambio');

  // Si el usuario tiene la app abierta en otra pestaña y guarda algo allí, la actualizamos aquí.
  almacen.escuchar((docsNuevos) => {
    state.docs = docsNuevos;
    recomponer();
    emit('cambio', { respetarFoco: true });
  });
}
