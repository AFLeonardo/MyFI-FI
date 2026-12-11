/**
 * forms/detalleTarjeta.js
 * Detalle de una tarjeta de crédito (se abre al tocarla en el Resumen):
 * límite, porcentaje usado, deuda, fechas de corte y pago, y todos los
 * movimientos hechos con ella. Aparece con un fundido (ver dialog > form en
 * components.css). Desde aquí se puede editar la tarjeta o un movimiento.
 */
import { totales } from '../../domain/calculos.js';
import { buscarCuenta, state } from '../../state/store.js';
import { esc } from '../../utils/dom.js';
import { mesActual } from '../../utils/fechas.js';
import { diaMes, moneda } from '../../utils/formato.js';
import { listaOVacio } from '../components/comunes.js';
import { DIAS_ALERTA_PAGO, cuandoTexto, fechasDeTarjeta } from '../components/cuentas.js';
import { filaMovimiento } from '../components/movimientos.js';
import { abrirFormCuenta } from './formCuenta.js';
import { abrirFormMovimiento } from './formMovimiento.js';
import { cerrarDialogoHacia, dialogo, mostrarDialogoDesde, pintarDialogo } from './dialogo.js';

/** Umbrales de uso del crédito (mismos que la fila de la tarjeta). */
const USO_ALTO = 0.7;
const USO_MEDIO = 0.3;

/** Una cifra con su etiqueta. */
const cifra = (etiqueta, valor, clase = '', extra = '') =>
  `<div class="cifra"><dt>${etiqueta}</dt><dd class="${clase}">${valor}</dd>${extra}</div>`;

/** Bloque de fechas: próximo corte y fecha límite de pago. */
function bloqueFechas(c, deuda) {
  const { corte, pago } = fechasDeTarjeta(c);
  if (!corte && !pago) return '<p class="sub">No has registrado fecha de corte ni de pago. Agrégalas en “Editar tarjeta”.</p>';

  const valorCorte = corte ? `${diaMes(corte.fecha)} <span class="sub">${cuandoTexto(corte.dias)}</span>` : '<span class="sub">Sin registrar</span>';
  let valorPago = '<span class="sub">Sin registrar</span>';
  if (pago) {
    const urgente = pago.dias <= DIAS_ALERTA_PAGO && deuda;
    const deCorte = pago.corte ? `, del corte del ${diaMes(pago.corte)}` : '';
    valorPago = `<span class="${urgente ? 'tag tag--warn' : ''}">${diaMes(pago.fecha)}</span> <span class="sub">${cuandoTexto(pago.dias)}${deCorte}</span>`;
  }
  return `<dl class="fechas">${cifra('Próximo corte', valorCorte)}${cifra('Fecha límite de pago', valorPago)}</dl>`;
}

/** Fila de la tarjeta en el Resumen (origen y destino del movimiento del panel). */
const filaDe = (id) => document.querySelector(`#main [data-tdc="${CSS.escape(id)}"]`);

// Esc cierra el detalle con la misma animación de regreso a la fila.
dialogo.addEventListener('cancel', (e) => {
  const detalle = dialogo.querySelector('.detalle-tdc');
  if (!detalle) return;
  e.preventDefault();
  cerrarDialogoHacia(filaDe(detalle.dataset.tarjeta));
});

/**
 * @param {string} id id de la tarjeta
 * @param {Element} [origen] la fila que se tocó: el panel crece desde ella
 */
export function abrirDetalleTarjeta(id, origen) {
  const c = buscarCuenta(id);
  if (!c) return;
  const t = totales(state.cuentas, state.movs, mesActual());
  const saldo = t.s[c.id];
  const info = t.porTarjeta[c.id];
  const deuda = Math.max(0, -saldo);
  const aFavor = Math.max(0, saldo);
  const uso = c.limite ? deuda / c.limite : 0;
  const color = uso > USO_ALTO ? 'var(--bad)' : uso > USO_MEDIO ? 'var(--warn)' : 'var(--in)';

  // Todo lo que tocó la tarjeta: compras (cuenta) y pagos que llegaron a ella (destino).
  const movs = state.movs.filter((m) => m.cuenta === id || m.destino === id);

  const usado = c.limite
    ? cifra('Usado', `${Math.round(uso * 100)}%`, uso > USO_ALTO ? 'bad' : '',
      `<span class="bar" aria-hidden="true"><i style="width:${Math.min(100, uso * 100)}%;background:${color}"></i></span>`)
    : cifra('Usado', '<span class="sub">Sin límite registrado</span>');

  const reparto = info?.futuro
    ? `<p class="sub reparto">Corresponde hasta este mes: <b class="num">${moneda(info.exigible)}</b>. En meses futuros: <span class="num">${moneda(info.futuro)}</span>.</p>`
    : '';

  const { form } = pintarDialogo(`<form class="detalle-tdc" data-tarjeta="${esc(c.id)}" novalidate>
    <h2>${esc(c.nombre)}</h2>
    <dl class="cifras">
      ${cifra(aFavor ? 'Saldo a favor' : 'Debes', moneda(aFavor || deuda), aFavor ? 'good' : deuda ? 'bad' : '')}
      ${cifra('Límite de crédito', c.limite ? moneda(c.limite) : '<span class="sub">Sin registrar</span>')}
      ${usado}
      ${cifra('Te quedan', c.limite ? moneda(c.limite - deuda + aFavor) : '<span class="sub">—</span>')}
    </dl>
    ${reparto}
    ${bloqueFechas(c, deuda)}
    <div class="card-cab"><h3>Movimientos con esta tarjeta</h3><span class="sub">${movs.length} en total</span></div>
    <div class="detalle-lista">${listaOVacio(movs, (m) => filaMovimiento(m), 'Todavía no hay movimientos con esta tarjeta.')}</div>
    <div class="err"></div>
    <div class="actions"><button type="button" class="btn sec" data-editar>Editar tarjeta</button><button type="button" class="btn" data-x>Cerrar</button></div>
  </form>`);

  form.querySelector('[data-editar]').onclick = () => abrirFormCuenta(c);
  form.querySelector('[data-x]').onclick = () => cerrarDialogoHacia(filaDe(c.id));

  // Tocar un movimiento abre su formulario (el diálogo cambia de contenido con el mismo fundido).
  const abrirMov = (fila) => abrirFormMovimiento(state.movs.find((m) => m.id === fila.dataset.mov));
  form.addEventListener('click', (e) => {
    const fila = e.target.closest('[data-mov]');
    if (fila) abrirMov(fila);
  });
  form.addEventListener('keydown', (e) => {
    const fila = e.target.closest?.('[data-mov]');
    if (fila && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrirMov(fila); }
  });

  mostrarDialogoDesde(origen || filaDe(c.id));
}
