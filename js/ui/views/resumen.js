/**
 * views/resumen.js
 * Pestaña "Resumen": la vista principal. Responde de un vistazo a:
 *   ¿Cuánto tengo?  ¿Cuánto entró y salió este mes?  ¿En qué se me fue?
 */
import { delMes, totales } from '../../domain/calculos.js';
import { state } from '../../state/store.js';
import { mesActual, sumaMes } from '../../utils/fechas.js';
import { moneda, nombreMes } from '../../utils/formato.js';
import { listaOVacio } from '../components/comunes.js';
import { filaCuenta, filaInversion, tarjetaCredito } from '../components/cuentas.js';
import { barraCategoria, graficaMensual } from '../components/graficas.js';
import { filaMovimiento, listaMsi } from '../components/movimientos.js';
import { suma } from '../components/suma.js';

const MOVIMIENTOS_RECIENTES = 6;

/** Pantalla de bienvenida cuando aún no hay cuentas. */
const bienvenida = () => `<div class="card empty"><h2>Empieza creando tus cuentas</h2><p>Agrega dónde tienes tu dinero (débito, efectivo, ahorro) y tus tarjetas de crédito con lo que debes hoy.</p><button type="button" class="btn" data-nueva-cta>Crear mi primera cuenta</button></div>`;

/** Suma "Tu patrimonio hoy": disponible + invertido − deuda. */
function sumaPatrimonio(t, hayInversiones) {
  const subDeuda = t.futuro
    ? `Hasta este mes: ${moneda(t.exigible)}. En meses futuros: ${moneda(t.futuro)}`
    : t.limite ? `${Math.round((t.deudaConLimite / t.limite) * 100)}% de tu crédito total` : 'Todas tus tarjetas';

  return suma('Tu patrimonio hoy', [
    ['', 'Disponible hoy', moneda(t.disponible), t.ahorro ? `Incluye ${moneda(t.ahorro)} de ahorro` : 'Débito y efectivo', t.disponible < 0 ? 'bad' : ''],
    ['+', 'Invertido', moneda(t.invertido), hayInversiones ? `${t.ganancia < 0 ? 'Pérdida' : 'Ganancia'} de ${moneda(Math.abs(t.ganancia))}` : 'Sin inversiones todavía'],
    ['−', 'Deuda en tarjetas', moneda(t.deuda), subDeuda, t.deuda ? 'bad' : ''],
  ], ['Patrimonio neto', moneda(t.neto), '', t.neto < 0 ? 'bad' : '']);
}

/** Suma del mes elegido: ingresado − gastado, comparado con el mes anterior. */
function sumaDelMes(actual, anterior) {
  const dif = anterior.gasto ? Math.round(((actual.gasto - anterior.gasto) / anterior.gasto) * 100) : null;
  const comparacion = dif === null ? 'Sin gastos el mes anterior para comparar'
    : dif === 0 ? 'Igual que el mes anterior'
    : `${dif > 0 ? '▲' : '▼'} ${Math.abs(dif)}% contra el mes anterior`;
  const balance = actual.ingreso - actual.gasto;

  return suma(nombreMes(state.mes, true), [
    ['', 'Ingresado', moneda(actual.ingreso), ''],
    ['−', 'Gastado', moneda(actual.gasto), comparacion],
  ], [balance < 0 ? 'Gastaste de más' : 'Te quedó', `${balance < 0 ? '−' : ''}${moneda(Math.abs(balance))}`, '', balance < 0 ? 'bad' : '']);
}

export function vistaResumen() {
  const { cuentas, movs, mes } = state;
  if (!cuentas.length) return bienvenida();

  const t = totales(cuentas, movs, mesActual());
  const actual = delMes(movs, mes);
  const anterior = delMes(movs, sumaMes(mes, -1));
  const cats = Object.entries(actual.cats).sort((x, y) => y[1] - x[1]);

  const tarjetas = cuentas.filter((c) => c.tipo === 'credito');
  const inversiones = cuentas.filter((c) => c.tipo === 'inversion');
  const otras = cuentas.filter((c) => c.tipo !== 'credito' && c.tipo !== 'inversion');

  // Banda de totales arriba; debajo, dos columnas ordenadas por importancia:
  // a la izquierda lo que hay que pagar y lo que pasó, a la derecha a dónde va el dinero.
  return `<div class="banda">
    ${sumaPatrimonio(t, inversiones.length > 0)}
    ${sumaDelMes(actual, anterior)}
  </div>
  <div class="tablero">
    <div class="columna">
      <section class="card"><h2>Tarjetas de crédito</h2>${listaOVacio(tarjetas, (c) => tarjetaCredito(c, t.s[c.id], t.porTarjeta[c.id], { detalle: true }), 'No has agregado tarjetas.')}</section>
      <section class="card"><h2>Movimientos recientes</h2>${listaOVacio(movs.slice(0, MOVIMIENTOS_RECIENTES), (m) => filaMovimiento(m), 'Aún no hay movimientos. Usa “+ Registrar”.')}</section>
      <section class="card"><h2>Compras a meses sin intereses</h2>${listaMsi()}</section>
    </div>
    <div class="columna">
      <section class="card"><h2>¿En qué se fue tu dinero?</h2>${listaOVacio(cats, ([c, v]) => barraCategoria(c, v, actual.gasto, cats[0][1]), 'Sin gastos en este mes.')}</section>
      <section class="card"><h2>Últimos 6 meses</h2>${graficaMensual()}</section>
      <section class="card"><h2>Dónde está tu dinero</h2>${listaOVacio(otras, (c) => filaCuenta(c, t.s[c.id]), 'No has agregado cuentas.')}</section>
      <section class="card"><h2>Tus inversiones</h2>${listaOVacio(inversiones, (c) => filaInversion(c, t.s[c.id]), 'Agrega una cuenta tipo “Inversión” desde la pestaña Inversiones.')}</section>
    </div>
  </div>`;
}
