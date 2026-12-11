/**
 * forms/formCuenta.js
 * Crear o editar una cuenta (débito, efectivo, ahorro, inversión o tarjeta).
 *
 * Cómo se guarda el saldo inicial:
 *  - Cuentas normales e inversiones: tal cual (positivo = dinero que hay).
 *  - Tarjetas: el usuario escribe cuánto DEBE y se guarda en negativo.
 */
import { LOCALE, TIPOS_CUENTA } from '../../config/constantes.js';
import { cambiosCuentas, guardar } from '../../data/repositorio.js';
import { MAX_MESES_PAGO, mesesHastaPago } from '../../domain/tarjetas.js';
import { state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { proximoPago, ultimoCorte } from '../../utils/fechas.js';
import { aCentavos, centavosATexto } from '../../utils/formato.js';
import { uid } from '../../utils/id.js';
import { cerrarDialogo, confirmarBorrado, mostrarDialogo, pieFormulario, pintarDialogo } from './dialogo.js';

/** Texto del campo de saldo inicial según el tipo y si se está editando. */
function etiquetaSaldo(tipo, editando) {
  if (tipo === 'credito') return editando ? 'Deuda inicial (antes de tus movimientos)' : '¿Cuánto debes hoy? (sin las compras a meses que registrarás aparte)';
  if (tipo === 'inversion') return editando ? 'Valor inicial (antes de tus movimientos)' : '¿Cuánto vale hoy?';
  return editando ? 'Saldo inicial (antes de tus movimientos)' : '¿Cuánto tiene hoy?';
}

/** Valor que se muestra en el campo de saldo inicial (la deuda se muestra positiva). */
function saldoInicialEnCampo(c) {
  if (!c) return '';
  const signo = c.tipo !== 'credito' && c.inicial < 0 ? -1 : 1;
  return ((Math.abs(c.inicial) / 100) * signo).toFixed(2);
}

/** Selector día + mes. `mes` es 0–11. */
function campoDiaMes(nombre, texto, dia, mes) {
  const meses = Array.from({ length: 12 }, (_, i) =>
    `<option value="${i}" ${i === mes ? 'selected' : ''}>${new Date(2000, i, 1).toLocaleDateString(LOCALE, { month: 'long' })}</option>`).join('');
  return `<label>${texto}<span class="dm"><input name="${nombre}" type="number" min="1" max="31" placeholder="Día" aria-label="${texto}: día" value="${esc(dia || '')}"><select name="${nombre}Mes" aria-label="${texto}: mes">${meses}</select></span></label>`;
}

/**
 * Meses que se muestran en los selectores. Al editar: el corte cuyo pago sigue
 * pendiente y su fecha de pago. En una tarjeta nueva: corte este mes y pago el siguiente.
 * @returns {{corteMes: number, pagoMes: number}} meses 0–11
 */
function mesesIniciales(c) {
  const hoy = new Date();
  if (c?.corte && c?.pago) {
    const p = proximoPago(c.corte, c.pago, mesesHastaPago(c), hoy);
    return { corteMes: p.corte.getMonth(), pagoMes: p.fecha.getMonth() };
  }
  const corteMes = c?.corte ? ultimoCorte(c.corte, hoy).getMonth() : hoy.getMonth();
  return { corteMes, pagoMes: (corteMes + 1) % 12 };
}

/**
 * @param {object} [c] cuenta a editar (vacío = nueva)
 * @param {string} [tipoInicial] tipo preseleccionado al crear
 */
export function abrirFormCuenta(c, tipoInicial) {
  // Con movimientos no se puede cambiar el tipo ni eliminar (los saldos dejarían de cuadrar).
  const usada = c && state.movs.some((m) => m.cuenta === c.id || m.destino === c.id);

  const opcionesTipo = Object.entries(TIPOS_CUENTA)
    .map(([k, n]) => `<option value="${k}" ${(c?.tipo || tipoInicial) === k ? 'selected' : ''}>${n}</option>`)
    .join('');

  const fechas = mesesIniciales(c);
  const { form, error } = pintarDialogo(`<form novalidate><h2>${c ? 'Editar cuenta' : 'Nueva cuenta o tarjeta'}</h2>
  <label>Nombre<input name="nombre" maxlength="40" placeholder="Ej. BBVA, Nu, Cartera" value="${esc(c?.nombre || '')}"></label>
  <label>Tipo<select name="tipo" ${usada ? 'disabled' : ''}>${opcionesTipo}</select></label>
  <label><span id="lIni"></span><input name="inicial" inputmode="decimal" placeholder="0.00" value="${esc(saldoInicialEnCampo(c))}"></label>
  <label id="boxAp">Cuánto has aportado (vacío = igual al valor)<input name="aportado" inputmode="decimal" value="${c?.tipo === 'inversion' ? centavosATexto(c.aportado ?? c.inicial) : ''}"></label>
  <div id="cred"><label>Límite de crédito<input name="limite" inputmode="decimal" value="${c?.limite ? centavosATexto(c.limite) : ''}"></label>
  <div class="fr">${campoDiaMes('corte', 'Fecha de corte', c?.corte, fechas.corteMes)}${campoDiaMes('pago', 'Fecha límite de pago', c?.pago, fechas.pagoMes)}</div>
  <p class="ayuda">Usa un corte y su pago. Ej. corte el 4 de diciembre y pago el 4 de enero.</p></div>
  ${pieFormulario({ eliminar: !!c })}</form>`);

  const el = form.elements;

  /** Muestra solo los campos que aplican al tipo elegido. */
  const ajustar = () => {
    const tipo = el.tipo.value;
    form.querySelector('#cred').hidden = tipo !== 'credito';
    form.querySelector('#boxAp').hidden = tipo !== 'inversion';
    form.querySelector('#lIni').textContent = etiquetaSaldo(tipo, !!c);
  };
  el.tipo.onchange = ajustar;
  ajustar();

  const botonEliminar = form.querySelector('[data-del]');
  if (usada) botonEliminar.onclick = () => error('Esta cuenta tiene movimientos. Bórralos primero para poder eliminarla.');
  else confirmarBorrado(botonEliminar, () => {
    cerrarDialogo();
    guardar(cambiosCuentas(state.cuentas.filter((x) => x.id !== c.id)));
  });

  form.onsubmit = (e) => {
    e.preventDefault();
    const nombre = el.nombre.value.trim();
    const tipo = el.tipo.value;
    if (!nombre) return error('Ponle un nombre.');

    const inicial = aCentavos(el.inicial.value || '0');
    if (inicial === null) return error('El saldo debe ser un número.');

    const nueva = { id: c?.id || uid(), nombre, tipo, inicial };

    if (tipo === 'credito') {
      nueva.inicial = -inicial; // la deuda se guarda en negativo
      const limite = aCentavos(el.limite.value || '0');
      if (limite === null || limite < 0) return error('El límite debe ser un número positivo.');
      nueva.limite = limite;
      for (const k of ['corte', 'pago']) {
        const dia = Number(el[k].value || 0);
        if (dia && (!Number.isInteger(dia) || dia < 1 || dia > 31)) return error('Los días deben estar entre 1 y 31.');
        nueva[k] = dia;
      }
      if (nueva.corte && nueva.pago) {
        const meses = (Number(el.pagoMes.value) - Number(el.corteMes.value) + 12) % 12;
        if (meses > MAX_MESES_PAGO || (meses === 0 && nueva.pago <= nueva.corte)) {
          return error('La fecha límite de pago debe ser posterior al corte, como máximo 2 meses después.');
        }
        nueva.pagoMeses = meses;
      }
    }

    if (tipo === 'inversion') {
      const aport = el.aportado.value.trim() ? aCentavos(el.aportado.value) : inicial;
      if (aport === null) return error('Lo aportado debe ser un número.');
      nueva.aportado = aport;
    }

    const items = c ? state.cuentas.map((x) => (x.id === c.id ? nueva : x)) : [...state.cuentas, nueva];
    cerrarDialogo();
    guardar(cambiosCuentas(items));
  };

  mostrarDialogo();
}
