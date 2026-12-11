/**
 * forms/formRendimiento.js
 * "Actualizar valor" de una inversión. El usuario escribe cuánto vale hoy
 * y la diferencia con el valor registrado se guarda como un movimiento de
 * tipo "rendimiento" (positivo = ganancia, negativo = pérdida).
 * Al editar un rendimiento existente se modifica directamente la ganancia.
 */
import { cambiosAlGuardarMovimiento, cambiosAlQuitarMovimiento, guardar } from '../../data/repositorio.js';
import { saldos } from '../../domain/calculos.js';
import { buscarCuenta, state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { hoyISO } from '../../utils/fechas.js';
import { aCentavos, centavosATexto, moneda } from '../../utils/formato.js';
import { uid } from '../../utils/id.js';
import { cerrarDialogo, confirmarBorrado, mostrarDialogo, pieFormulario, pintarDialogo } from './dialogo.js';

/**
 * @param {object|null} mov       rendimiento a editar (null = nuevo)
 * @param {string}      [idCuenta] inversión a actualizar (al crear)
 */
export function abrirFormRendimiento(mov, idCuenta) {
  const cuenta = buscarCuenta(mov ? mov.cuenta : idCuenta);
  const valorActual = saldos(state.cuentas, state.movs)[cuenta?.id] ?? 0;

  const { form, error } = pintarDialogo(`<form novalidate><h2>${mov ? 'Editar rendimiento' : 'Actualizar valor'}</h2><p class="lbl" style="margin-bottom:10px">${esc(cuenta?.nombre || 'Cuenta eliminada')} · Valor registrado: ${moneda(valorActual)}</p>
  <label>${mov ? 'Ganancia (usa − si fue pérdida)' : '¿Cuánto vale hoy?'}<input name="monto" inputmode="decimal" value="${centavosATexto(mov ? mov.monto : valorActual)}"></label>
  <label>Fecha<input type="date" name="fecha" value="${esc(mov ? mov.fecha : hoyISO())}"></label>
  ${pieFormulario({ eliminar: !!mov })}</form>`);

  confirmarBorrado(form.querySelector('[data-del]'), () => {
    cerrarDialogo();
    guardar(cambiosAlQuitarMovimiento(mov));
  });

  form.onsubmit = (e) => {
    e.preventDefault();
    const valor = aCentavos(form.elements.monto.value);
    const fecha = form.elements.fecha.value;
    if (valor === null) return error('Escribe un número con máximo 2 decimales.');
    if (!fecha) return error('Elige una fecha.');

    // Nuevo: se guarda la diferencia. Edición: el valor escrito ya es la ganancia.
    const monto = mov ? valor : valor - valorActual;
    if (!monto) return error('El valor no cambió.');

    const nuevo = { id: mov?.id || uid(), tipo: 'rendimiento', monto, fecha, nota: '', cuenta: mov ? mov.cuenta : idCuenta };
    cerrarDialogo();
    guardar(cambiosAlGuardarMovimiento(nuevo, mov));
  };

  mostrarDialogo();
}
