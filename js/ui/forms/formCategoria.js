/**
 * forms/formCategoria.js
 * Crear, renombrar o eliminar una categoría.
 * Al renombrar, también se actualizan los movimientos que la usan.
 * Al eliminar, los movimientos conservan el nombre antiguo.
 */
import { VALOR_NUEVA_CATEGORIA } from '../../config/constantes.js';
import { categorias, cambiosAlRenombrarCategoria, cambiosCategorias, guardar } from '../../data/repositorio.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { cerrarDialogo, confirmarBorrado, mostrarDialogo, pieFormulario, pintarDialogo } from './dialogo.js';

/**
 * @param {'gasto'|'ingreso'} tipo
 * @param {string} [vieja] categoría a editar (vacío = nueva)
 */
export function abrirFormCategoria(tipo, vieja) {
  const { form, error } = pintarDialogo(`<form novalidate><h2>${vieja ? 'Editar categoría' : 'Nueva categoría de ' + tipo + 's'}</h2>
  <label>Nombre<input name="nombre" maxlength="30" value="${esc(vieja || '')}"></label>
  ${vieja ? '<p class="sub">Si la eliminas, los movimientos que ya la usan conservan su nombre.</p>' : ''}
  ${pieFormulario({ eliminar: !!vieja })}</form>`);

  /** Copia editable de ambas listas de categorías. */
  const listas = () => ({ gasto: categorias('gasto'), ingreso: categorias('ingreso') });

  confirmarBorrado(form.querySelector('[data-del]'), () => {
    const l = listas();
    // Solo aparece en movimientos antiguos, no en la lista configurada.
    if (!l[tipo].includes(vieja)) return error('Para quitarla, cambia la categoría de sus movimientos.');
    if (l[tipo].length < 2) return error('Debe quedar al menos una categoría.');
    l[tipo] = l[tipo].filter((c) => c !== vieja);
    cerrarDialogo();
    guardar(cambiosCategorias(l.gasto, l.ingreso));
  });

  form.onsubmit = (e) => {
    e.preventDefault();
    const nombre = form.elements.nombre.value.trim();
    const l = listas();
    if (!nombre || nombre === VALOR_NUEVA_CATEGORIA) return error('Escribe un nombre.');
    if (l[tipo].some((c) => c !== vieja && c.toLowerCase() === nombre.toLowerCase())) return error('Ya existe una categoría con ese nombre.');

    const i = l[tipo].indexOf(vieja);
    if (i >= 0) l[tipo][i] = nombre;
    else l[tipo].push(nombre);

    const cambios = cambiosCategorias(l.gasto, l.ingreso);
    if (vieja && vieja !== nombre) Object.assign(cambios, cambiosAlRenombrarCategoria(tipo, vieja, nombre));
    if (state.filtro.cat === vieja) state.filtro.cat = '';

    cerrarDialogo();
    guardar(cambios);
  };

  mostrarDialogo();
}
