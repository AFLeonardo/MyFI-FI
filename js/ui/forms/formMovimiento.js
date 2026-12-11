/**
 * forms/formMovimiento.js
 * Formulario para registrar o editar un movimiento: gasto, ingreso,
 * transferencia entre cuentas o pago de tarjeta. Los gastos con tarjeta
 * de crédito pueden registrarse a meses sin intereses.
 *
 * Cada movimiento puede llevar un nombre (ej. "Tacos con amigos"), que es
 * lo que se ve en las listas. Si se deja vacío, se muestra la categoría
 * o el tipo de transferencia.
 *
 * "Pagar tarjeta" es solo una pestaña de la interfaz: se guarda como una
 * transferencia cuyo destino es una tarjeta de crédito.
 */
import { EJEMPLOS_NOMBRE, MAX_NOMBRE_MOVIMIENTO, PLAZOS_MSI, VALOR_NUEVA_CATEGORIA } from '../../config/constantes.js';
import { nombreDe, notaDe } from '../../domain/movimientos.js';
import { categorias, cambiosAlGuardarMovimiento, cambiosAlQuitarMovimiento, cambiosCategorias, guardar } from '../../data/repositorio.js';
import { mesPrimeraMensualidad } from '../../domain/msi.js';
import { buscarCuenta, state } from '../../state/store.js';
import { $, esc } from '../../utils/dom.js';
import { esMesValido, hoyISO, mesDe } from '../../utils/fechas.js';
import { aCentavos, centavosATexto, moneda } from '../../utils/formato.js';
import { uid } from '../../utils/id.js';
import { cerrarDialogo, confirmarBorrado, mostrarDialogo, opcionesCuentas, pieFormulario, pintarDialogo } from './dialogo.js';
import { abrirFormRendimiento } from './formRendimiento.js';

/** Pestañas del formulario: [clave, texto]. */
const PESTANAS = [['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['transferencia', 'Transferir'], ['pago', 'Pagar tarjeta']];

const esCredito = (c) => c.tipo === 'credito';
const esInversion = (c) => c.tipo === 'inversion';

/** Cuentas desde las que puede salir el dinero, según la pestaña. */
function filtroOrigen(tipo) {
  if (tipo === 'pago') return (c) => !esCredito(c) && !esInversion(c); // se paga con dinero propio
  if (tipo === 'transferencia') return () => true;
  return (c) => !esInversion(c); // gastos e ingresos no van directo a inversiones
}

/** Cuentas a las que puede llegar el dinero (solo transferencias y pagos). */
const filtroDestino = (tipo) => (tipo === 'pago' ? esCredito : (c) => !esCredito(c));

/** Pestaña con la que se abre un movimiento existente. */
const pestanaDe = (m) => (m.tipo === 'transferencia' && buscarCuenta(m.destino)?.tipo === 'credito' ? 'pago' : m.tipo);

/**
 * Abre el formulario.
 * @param {object} [mov] movimiento a editar (vacío = nuevo)
 * @param {{tipo?: string, cuenta?: string, destino?: string}} [pre] valores iniciales al crear
 */
export function abrirFormMovimiento(mov, pre = {}) {
  // Los rendimientos tienen su propio formulario.
  if (mov?.tipo === 'rendimiento') return abrirFormRendimiento(mov);

  let tipo = mov ? pestanaDe(mov) : pre.tipo || 'gasto';

  // Valores de los campos como texto. Se conservan al cambiar de pestaña.
  const v = {
    monto: mov ? centavosATexto(mov.monto) : '',
    fecha: mov ? mov.fecha : hoyISO(),
    nombre: mov ? nombreDe(mov) : '',
    nota: mov ? notaDe(mov) : '',
    cuenta: mov?.cuenta || pre.cuenta || '',
    destino: mov?.destino || pre.destino || '',
    cat: mov?.cat || '',
    nueva: '',
    msi: String(mov?.msi || 1),
    primera: mov?.primera || '',
    pagadas: String(mov?.pagadas || 0),
  };

  /** Dibuja (o redibuja al cambiar de pestaña) el formulario completo. */
  function dibujar() {
    const doble = tipo === 'transferencia' || tipo === 'pago'; // ¿tiene origen y destino?
    const origen = filtroOrigen(tipo);
    const destino = filtroDestino(tipo);
    const { cuentas } = state;
    const faltanCuentas = doble
      ? !cuentas.some(destino) || !cuentas.some(origen) || cuentas.length < 2
      : !cuentas.some(origen);

    // Categorías disponibles (+ la del movimiento si ya no existe).
    const cats = doble ? [] : categorias(tipo);
    if (mov?.cat && mov.tipo === tipo && !cats.includes(mov.cat)) cats.push(mov.cat);

    const plazos = [...new Set([...PLAZOS_MSI, Number(v.msi)])].sort((a, b) => a - b);

    const pestanas = PESTANAS.map(([k, n]) => `<button type="button" data-t="${k}" class="${k === tipo ? 'on' : ''}">${n}</button>`).join('');

    const avisoFaltan = tipo === 'pago' ? 'Necesitas al menos una tarjeta de crédito y una cuenta con dinero.'
      : doble ? 'Necesitas al menos dos cuentas.'
      : 'Primero crea una cuenta o tarjeta.';

    const campoCategoriaODestino = doble
      ? `<label>${tipo === 'pago' ? 'Tarjeta' : 'Llega a'}<select name="destino">${opcionesCuentas(v.destino, destino)}</select></label>`
      : `<label>Categoría<select name="cat">${cats.map((c) => `<option value="${esc(c)}" ${c === v.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="${VALOR_NUEVA_CATEGORIA}" ${v.cat === VALOR_NUEVA_CATEGORIA ? 'selected' : ''}>+ Nueva categoría…</option></select></label>`;

    const campoNuevaCategoria = doble ? '' : `<label id="boxNueva">Nombre de la nueva categoría<input name="nueva" maxlength="30" value="${esc(v.nueva)}"></label>`;

    const camposMsi = tipo !== 'gasto' ? '' : `<div id="boxMsi"><label>Forma de pago<select name="msi">${plazos.map((n) => `<option value="${n}" ${String(n) === v.msi ? 'selected' : ''}>${n === 1 ? 'De contado' : n + ' meses sin intereses'}</option>`).join('')}</select></label>
      <div id="detMsi"><div class="fr"><label>Mes de la 1ª mensualidad<input type="month" name="primera" value="${esc(v.primera)}"></label><label>Ya pagadas antes de usar la app<input type="number" name="pagadas" min="0" value="${esc(v.pagadas)}"></label></div><div class="sub" id="prev" style="margin-bottom:10px"></div></div></div>`;

    const campos = `
    <label>Nombre<input name="nombre" maxlength="${MAX_NOMBRE_MOVIMIENTO}" autocomplete="off" placeholder="${EJEMPLOS_NOMBRE[tipo]}" value="${esc(v.nombre)}"></label>
    <label>${tipo === 'gasto' ? 'Monto total (MXN)' : 'Monto (MXN)'}<input name="monto" inputmode="decimal" placeholder="0.00" value="${esc(v.monto)}"></label>
    <div class="fr"><label>${doble ? 'Sale de' : tipo === 'ingreso' ? 'Entra a' : 'Pagado con'}<select name="cuenta">${opcionesCuentas(v.cuenta, origen)}</select></label>
    ${campoCategoriaODestino}</div>
    ${campoNuevaCategoria}
    ${camposMsi}
    <div class="fr"><label>Fecha${tipo === 'gasto' ? ' de compra' : ''}<input type="date" name="fecha" value="${esc(v.fecha)}"></label><label>Nota (opcional)<input name="nota" maxlength="80" value="${esc(v.nota)}"></label></div>`;

    const { form, error } = pintarDialogo(`<form novalidate><h2>${mov ? 'Editar movimiento' : 'Nuevo movimiento'}</h2>
    <div class="seg">${pestanas}</div>
    ${faltanCuentas ? `<p class="lbl">${avisoFaltan}</p>` : campos}
    ${pieFormulario({ eliminar: !!mov, deshabilitado: faltanCuentas })}</form>`);

    const el = form.elements;
    /** Copia los valores actuales de los campos a `v`. */
    const leer = () => { for (const k in v) if (el[k]) v[k] = el[k].value; };

    // Si el usuario elige a mano el mes de la 1ª mensualidad, ya no lo recalculamos.
    let primeraManual = !!mov?.msi;

    /** Muestra/oculta campos según lo elegido y actualiza la vista previa MSI. */
    function ajustar(e) {
      if (faltanCuentas) return;
      if (el.cat) form.querySelector('#boxNueva').hidden = el.cat.value !== VALOR_NUEVA_CATEGORIA;
      if (!el.msi) return;

      const conCredito = buscarCuenta(el.cuenta.value)?.tipo === 'credito';
      form.querySelector('#boxMsi').hidden = !conCredito; // MSI solo con tarjeta de crédito
      const plazo = conCredito ? Number(el.msi.value) : 1;
      form.querySelector('#detMsi').hidden = plazo < 2;
      if (e?.target === el.primera) primeraManual = true;

      if (plazo > 1) {
        if (!primeraManual && el.fecha.value) el.primera.value = mesPrimeraMensualidad(el.fecha.value, buscarCuenta(el.cuenta.value));
        const monto = aCentavos(el.monto.value);
        const pagadas = Number(el.pagadas.value || 0);
        const faltan = pagadas > 0 && pagadas < plazo ? ` · Faltan ${plazo - pagadas}: ${moneda(monto - Math.floor(monto / plazo) * pagadas)}` : '';
        form.querySelector('#prev').textContent = monto > 0
          ? `${plazo} pagos de ${moneda(Math.floor(monto / plazo))}${faltan}. Si ya la incluiste en la deuda inicial de la tarjeta, no la registres otra vez.`
          : '';
      }
    }
    form.oninput = form.onchange = ajustar;
    ajustar();

    // Cambiar de pestaña conserva lo escrito (salvo la categoría, que depende del tipo).
    form.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
      leer();
      if (b.dataset.t !== tipo) v.cat = '';
      tipo = b.dataset.t;
      dibujar();
    }));

    confirmarBorrado(form.querySelector('[data-del]'), () => {
      cerrarDialogo();
      guardar(cambiosAlQuitarMovimiento(mov));
    });

    form.onsubmit = (e) => {
      e.preventDefault();
      if (faltanCuentas) return;
      leer();

      const monto = aCentavos(v.monto);
      if (monto === null || monto <= 0) return error('Escribe un monto mayor a cero, con máximo 2 decimales.');
      if (!v.fecha) return error('Elige una fecha.');

      const cuenta = el.cuenta.value;
      const nuevo = {
        id: mov?.id || uid(),
        tipo: tipo === 'pago' ? 'transferencia' : tipo,
        monto,
        fecha: v.fecha,
        // Se guarda siempre (aunque vacío) para distinguirlo de los movimientos antiguos.
        nombre: v.nombre.trim(),
        nota: v.nota.trim(),
        cuenta,
      };
      const cambios = {};

      if (doble) {
        nuevo.destino = el.destino.value;
        if (nuevo.destino === cuenta) return error('El origen y el destino deben ser distintos.');
      } else {
        nuevo.cat = el.cat.value;
        if (nuevo.cat === VALOR_NUEVA_CATEGORIA) {
          // Categoría creada desde aquí: se reutiliza si ya existe (sin importar mayúsculas).
          const nombre = v.nueva.trim();
          if (!nombre || nombre === VALOR_NUEVA_CATEGORIA) return error('Escribe el nombre de la categoría.');
          const existente = categorias(tipo).find((c) => c.toLowerCase() === nombre.toLowerCase());
          nuevo.cat = existente || nombre;
          if (!existente) {
            const gasto = categorias('gasto');
            const ingreso = categorias('ingreso');
            (tipo === 'gasto' ? gasto : ingreso).push(nombre);
            Object.assign(cambios, cambiosCategorias(gasto, ingreso));
          }
        }
      }

      // Compra a meses sin intereses (solo gastos con tarjeta de crédito).
      if (tipo === 'gasto' && Number(v.msi) > 1 && buscarCuenta(cuenta)?.tipo === 'credito') {
        nuevo.msi = Number(v.msi);
        nuevo.pagadas = Number(v.pagadas || 0);
        nuevo.primera = v.primera || mesPrimeraMensualidad(v.fecha, buscarCuenta(cuenta));
        if (!esMesValido(nuevo.primera)) return error('Elige el mes de la primera mensualidad.');
        if (!Number.isInteger(nuevo.pagadas) || nuevo.pagadas < 0 || nuevo.pagadas >= nuevo.msi) {
          return error(`Las mensualidades ya pagadas deben estar entre 0 y ${nuevo.msi - 1}.`);
        }
        if (monto < nuevo.msi) return error('El monto es muy pequeño para ese plazo.');
      }

      Object.assign(cambios, cambiosAlGuardarMovimiento(nuevo, mov));

      // Mostramos el mes del movimiento recién guardado.
      state.mes = mesDe(nuevo.fecha);
      $('#month').value = state.mes;
      cerrarDialogo();
      guardar(cambios);
    };
  }

  dibujar();
  mostrarDialogo();
}
