/**
 * eventos.js
 * Controlador de eventos. Como <main> se repinta completo con innerHTML,
 * se usa DELEGACIÓN: un único listener en <main> que identifica el
 * elemento por sus atributos data-*.
 *
 * Para agregar una acción nueva: pon un data-* en el HTML del componente
 * y añade una entrada [selector, manejador] en ACCIONES_CLIC.
 */
import { buscarCuenta, irA, state } from '../state/store.js';
import { cambiosParaRestaurar, exportarRespaldo, leerRespaldo } from '../data/respaldo.js';
import { guardar } from '../data/repositorio.js';
import { $ } from '../utils/dom.js';
import { esMesValido } from '../utils/fechas.js';
import { abrirFormCategoria } from './forms/formCategoria.js';
import { abrirFormCuenta } from './forms/formCuenta.js';
import { abrirDetalleTarjeta } from './forms/detalleTarjeta.js';
import { abrirFormMovimiento } from './forms/formMovimiento.js';
import { abrirFormRendimiento } from './forms/formRendimiento.js';
import { htmlListaMovimientos } from './views/movimientos.js';

/* =========================================================================
   Manejadores
   ========================================================================= */

/** Primera cuenta con dinero propio distinta de `id` (origen/destino sugerido). */
const cuentaDeDineroDistintaDe = (id) =>
  state.cuentas.find((c) => c.id !== id && c.tipo !== 'credito' && c.tipo !== 'inversion')?.id;

/** Botones Aportar / Retirar / Actualizar valor de una inversión. */
function accionInversion(boton) {
  const id = boton.dataset.id;
  const accion = boton.dataset.inv;
  if (accion === 'valor') abrirFormRendimiento(null, id);
  else if (accion === 'aportar') abrirFormMovimiento(null, { tipo: 'transferencia', destino: id, cuenta: cuentaDeDineroDistintaDe(id) });
  else abrirFormMovimiento(null, { tipo: 'transferencia', cuenta: id, destino: cuentaDeDineroDistintaDe(id) });
}

/** Tocar una categoría lleva a Movimientos filtrado por ella. */
function verCategoria(el) {
  Object.assign(state.filtro, { cuenta: '', tipo: '', texto: '', cat: el.dataset.vercat });
  irA('movimientos');
}

/** Copia el respaldo al portapapeles (o lo muestra para copiarlo a mano). */
async function copiarRespaldo() {
  const texto = exportarRespaldo();
  try {
    await navigator.clipboard.writeText(texto);
    $('#copiado').textContent = 'Respaldo copiado.';
  } catch {
    const salida = $('#salida');
    salida.hidden = false;
    salida.value = texto;
    salida.select();
    $('#copiado').textContent = 'Selecciona el texto y cópialo manualmente.';
  }
}

/** Restaura un respaldo. Requiere dos toques: el primero valida, el segundo reemplaza. */
async function restaurarRespaldo(boton) {
  const texto = $('#entrada').value;
  const mostrarError = () => ($('#errR').textContent = 'Ese texto no es un respaldo válido.');

  if (!boton.dataset.ok) {
    try { leerRespaldo(texto); } catch { return mostrarError(); }
    boton.dataset.ok = 1;
    boton.textContent = 'Toca otra vez para reemplazar todo';
    return;
  }
  try {
    const cambios = cambiosParaRestaurar(texto);
    state.vista = 'resumen';
    await guardar(cambios);
  } catch {
    mostrarError();
  }
}

/* =========================================================================
   Tabla de acciones (en orden de prioridad)
   ========================================================================= */

/** [selector, manejador(elemento)] */
const ACCIONES_CLIC = [
  ['[data-inv]', accionInversion],
  ['[data-vercat]', verCategoria],
  ['[data-edcat]', (el) => abrirFormCategoria(el.dataset.t, el.dataset.edcat)],
  ['[data-nuevacat]', (el) => abrirFormCategoria(el.dataset.nuevacat)],
  ['[data-mov]', (el) => abrirFormMovimiento(state.movs.find((m) => m.id === el.dataset.mov))],
  ['[data-tdc]', (el) => abrirDetalleTarjeta(el.dataset.tdc, el)],
  ['[data-cta]', (el) => abrirFormCuenta(buscarCuenta(el.dataset.cta))],
  ['[data-nueva-cta]', (el) => abrirFormCuenta(null, el.dataset.nuevaCta)],
  ['[data-tip]', (el) => ($('#tip').textContent = el.dataset.tip)],
  ['#copiar', copiarRespaldo],
  ['#restaurar', restaurarRespaldo],
];
const SELECTOR_CLIC = ACCIONES_CLIC.map(([s]) => s).join(',');

/* =========================================================================
   Conexión de listeners
   ========================================================================= */

export function iniciarEventos() {
  const main = $('#main');
  const selectorMes = $('#month');

  // Pestañas
  $('#nav').onclick = (e) => {
    const vista = e.target.closest('[data-v]')?.dataset.v; // el clic puede caer en el ícono o el texto
    if (!vista) return;
    if (vista === 'movimientos') state.filtro.cat = ''; // al entrar desde la pestaña, sin filtro de categoría
    irA(vista);
  };

  // Botón flotante "+ Registrar"
  $('#fab').onclick = () => abrirFormMovimiento();

  // Selector de mes
  selectorMes.value = state.mes;
  selectorMes.onchange = (e) => {
    if (!esMesValido(e.target.value)) return;
    state.mes = e.target.value;
    irA(state.vista);
  };

  // Clics dentro de la vista (delegación)
  main.addEventListener('click', (e) => {
    const el = e.target.closest(SELECTOR_CLIC);
    if (!el) return;
    const [, manejador] = ACCIONES_CLIC.find(([s]) => el.matches(s));
    manejador(el);
  });

  // Filas clicables accesibles con teclado (Enter / Espacio)
  main.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.row.click')) {
      e.preventDefault();
      e.target.click();
    }
  });

  // Gráfica: muestra las cifras del mes al pasar el ratón o enfocar una columna
  ['mouseover', 'focusin'].forEach((tipo) => main.addEventListener(tipo, (e) => {
    const col = e.target.closest?.('[data-tip]');
    if (col) $('#tip').textContent = col.dataset.tip;
  }));

  main.addEventListener('input', (e) => {
    // Filtros de Movimientos: solo se repinta la lista, para no perder el foco.
    const campo = e.target.dataset.f;
    if (campo) {
      state.filtro[campo] = e.target.value;
      $('#lista').innerHTML = htmlListaMovimientos();
    }
    // Si cambia el texto del respaldo, hay que volver a confirmar.
    if (e.target.id === 'entrada') {
      const boton = $('#restaurar');
      delete boton.dataset.ok;
      boton.textContent = 'Restaurar';
      $('#errR').textContent = '';
    }
  });
}
