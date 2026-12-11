/**
 * calculos.js
 * Cálculos financieros: saldos, patrimonio y resumen mensual.
 *
 * Convenciones:
 *  - Montos en centavos (enteros).
 *  - En tarjetas de crédito el saldo es NEGATIVO cuando hay deuda.
 *  - Funciones puras: reciben cuentas y movimientos como parámetros.
 */
import { cargo, enMes, porVenir } from './msi.js';

/**
 * Saldo actual de cada cuenta = saldo inicial + efecto de cada movimiento.
 * @returns {Record<string, number>} id de cuenta → saldo
 */
export function saldos(cuentas, movs) {
  const s = {};
  cuentas.forEach((c) => (s[c.id] = c.inicial));

  movs.forEach((m) => {
    if (m.tipo === 'gasto') {
      if (m.cuenta in s) s[m.cuenta] -= cargo(m);
    } else if (m.tipo === 'ingreso' || m.tipo === 'rendimiento') {
      if (m.cuenta in s) s[m.cuenta] += m.monto;
    } else {
      // transferencia: sale de una cuenta y entra en otra
      if (m.cuenta in s) s[m.cuenta] -= m.monto;
      if (m.destino in s) s[m.destino] += m.monto;
    }
  });
  return s;
}

/**
 * Dinero neto que el usuario ha metido en una inversión:
 * aportado inicial + transferencias que entran − transferencias que salen.
 * (Los rendimientos NO cuentan: son ganancia, no aportación.)
 */
export function aportado(cuenta, movs) {
  return movs.reduce((total, m) => {
    if (m.tipo !== 'transferencia') return total;
    return total + (m.destino === cuenta.id ? m.monto : 0) - (m.cuenta === cuenta.id ? m.monto : 0);
  }, cuenta.aportado ?? cuenta.inicial);
}

/**
 * Foto global del patrimonio.
 * @param {string} mesHoy mes actual "AAAA-MM" (para separar la deuda MSI futura)
 */
export function totales(cuentas, movs, mesHoy) {
  const s = saldos(cuentas, movs);
  let disponible = 0, ahorro = 0;                 // cuentas de débito/efectivo/ahorro
  let deuda = 0, limite = 0, deudaConLimite = 0;  // tarjetas de crédito
  let futuro = 0, exigible = 0;                   // deuda MSI de meses futuros vs. la de hasta hoy
  let invertido = 0, puesto = 0;                  // valor actual vs. aportado en inversiones
  const porTarjeta = {};

  cuentas.forEach((c) => {
    if (c.tipo === 'credito') {
      const d = Math.max(0, -s[c.id]);
      deuda += d;
      if (c.limite) { limite += c.limite; deudaConLimite += d; }

      // Parte de la deuda que son mensualidades MSI de meses posteriores.
      const f = movs.reduce((t, m) => (m.msi && m.cuenta === c.id ? t + porVenir(m, mesHoy) : t), 0);
      const fut = Math.min(f, d);
      porTarjeta[c.id] = { futuro: fut, exigible: Math.max(0, d - f) };
      futuro += fut;
      exigible += Math.max(0, d - f);
    } else if (c.tipo === 'inversion') {
      invertido += s[c.id];
      puesto += aportado(c, movs);
    } else {
      disponible += s[c.id];
      if (c.tipo === 'ahorro') ahorro += s[c.id];
    }
  });

  return {
    s, disponible, ahorro, deuda, limite, deudaConLimite,
    invertido, ganancia: invertido - puesto,
    futuro, exigible, porTarjeta,
    neto: disponible + invertido - deuda,
  };
}

/**
 * Ingresos, gastos y gasto por categoría de un mes.
 * Las compras a MSI cuentan solo con la mensualidad de ese mes.
 */
export function delMes(movs, mes) {
  let gasto = 0, ingreso = 0;
  const cats = Object.create(null);

  movs.forEach((m) => {
    const v = enMes(m, mes);
    if (!v) return;
    if (m.tipo === 'gasto') {
      gasto += v;
      cats[m.cat] = (cats[m.cat] || 0) + v;
    }
    if (m.tipo === 'ingreso') ingreso += v;
  });
  return { gasto, ingreso, cats };
}
