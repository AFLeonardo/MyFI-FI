/**
 * almacen/local.js
 * Guardado en el dispositivo (localStorage del navegador).
 *
 * Es el almacén principal cuando la app se abre como página web normal, y
 * también se usa como copia en el dispositivo cuando la app corre en la nube
 * de Claude (ver repositorio.js). Así los datos siguen ahí cada vez que el
 * usuario vuelve a entrar.
 *
 * Todo almacén expone la misma interfaz, así el repositorio no necesita
 * saber dónde se guardan los datos:
 *   modo                       'local' | 'nube'
 *   guardar(cambios, docs)     Promise<void>
 *   escuchar(alRecibir)        avisa de cambios hechos en otra parte
 *
 * Protecciones:
 *  - Pide al navegador almacenamiento "persistente" para que no lo borre
 *    solo cuando le falta espacio.
 *  - Si lo guardado está dañado, guarda una copia aparte antes de seguir,
 *    para que el siguiente guardado no lo sobrescriba sin dejar rastro.
 *  - Sincroniza varias pestañas abiertas a la vez (evento "storage").
 */
import { CLAVE_LOCAL } from '../../config/constantes.js';

/** Texto JSON → documentos, o null si no es un objeto válido. */
function interpretar(texto) {
  try {
    const docs = JSON.parse(texto);
    return docs && typeof docs === 'object' && !Array.isArray(docs) ? docs : null;
  } catch {
    return null;
  }
}

/**
 * Lee los documentos guardados en este dispositivo.
 * @returns {{docs: object, danado: boolean}} danado = había datos ilegibles (se apartaron)
 */
export function leerCopiaLocal() {
  let texto = null;
  try {
    texto = localStorage.getItem(CLAVE_LOCAL);
  } catch {
    return { docs: {}, danado: false }; // almacenamiento bloqueado por el navegador
  }
  if (!texto) return { docs: {}, danado: false };

  const docs = interpretar(texto);
  if (docs) return { docs, danado: false };

  // Datos dañados: los apartamos con otra clave en vez de perderlos.
  try { localStorage.setItem(`${CLAVE_LOCAL}-danado-${Date.now()}`, texto); } catch { /* sin espacio */ }
  return { docs: {}, danado: true };
}

/** Escribe todos los documentos en este dispositivo. Lanza error si no se puede (ej. sin espacio). */
export function escribirCopiaLocal(docs) {
  localStorage.setItem(CLAVE_LOCAL, JSON.stringify(docs));
}

/**
 * Pide al navegador que no borre los datos de la app para liberar espacio.
 * @returns {Promise<boolean>} true si el almacenamiento quedó como persistente
 */
export async function pedirAlmacenamientoPersistente() {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

export function crearAlmacenLocal() {
  return {
    modo: 'local',

    /** localStorage no guarda por partes: se reescribe el conjunto completo. */
    async guardar(_cambios, docs) {
      escribirCopiaLocal(docs);
    },

    /**
     * Avisa cuando otra pestaña de la app guarda cambios, para que esta no
     * siga con datos viejos y los sobrescriba en su próximo guardado.
     * @param {(docs: object) => void} alRecibir
     */
    escuchar(alRecibir) {
      window.addEventListener('storage', (e) => {
        if (e.storageArea !== localStorage || e.key !== CLAVE_LOCAL) return;
        const docs = e.newValue ? interpretar(e.newValue) : {};
        if (docs) alRecibir(docs);
      });
    },
  };
}
