/**
 * almacen/nube.js
 * Estrategia de almacenamiento en la base de datos de Claude (window.claude).
 * Cada documento ("cuentas", "mov-2026-12"…) se guarda por separado en la
 * colección privada del usuario y se sincroniza en tiempo real.
 */

/**
 * Intenta conectarse a la nube.
 * @returns {Promise<object|null>} el almacén, o null si no hay nube/usuario disponible.
 */
export async function conectarNube() {
  if (!window.claude?.use) return null;

  const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  const idUsuario = db && user ? await user.id() : null;
  if (!idUsuario) return null;

  const coleccion = db.collection('data/users/' + idUsuario);

  // Cola de escrituras: se ejecutan una a la vez y en orden, aunque el
  // usuario guarde varias cosas seguidas.
  let cola = Promise.resolve();

  return {
    modo: 'nube',

    /**
     * Escucha los cambios de la colección (también los hechos en otro dispositivo).
     * @param {(docs: object, info: {desdeCache: boolean}) => void} alRecibir
     * @param {() => void} alFallar
     */
    escuchar(alRecibir, alFallar) {
      coleccion.onSnapshot((snap) => {
        // Una caché vacía no significa "sin datos": esperamos al servidor.
        if (snap.metadata.fromCache && snap.empty) return;
        const docs = {};
        snap.docs.forEach((d) => (docs[d.id] = d.data()));
        alRecibir(docs, { desdeCache: snap.metadata.fromCache });
      }, alFallar);
    },

    /** Escribe solo los documentos que cambiaron. */
    guardar(cambios) {
      const turno = cola.then(async () => {
        for (const [clave, valor] of Object.entries(cambios)) await coleccion.doc(clave).set(valor);
      });
      cola = turno.catch(() => {}); // un fallo no debe bloquear las siguientes escrituras
      return turno;
    },
  };
}
