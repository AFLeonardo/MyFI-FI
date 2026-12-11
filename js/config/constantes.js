/**
 * constantes.js
 * Valores fijos de la aplicación. Si necesitas agregar un tipo de cuenta,
 * una categoría por defecto o un plazo de meses sin intereses, este es
 * el único lugar que hay que tocar.
 */

/** Región y moneda usadas para formatear montos y fechas. */
export const LOCALE = 'es-MX';
export const MONEDA = 'MXN';

/** Tipos de cuenta admitidos → nombre visible. */
export const TIPOS_CUENTA = {
  debito: 'Débito',
  efectivo: 'Efectivo',
  ahorro: 'Ahorro',
  inversion: 'Inversión',
  credito: 'Tarjeta de crédito',
};

/**
 * Tipos de movimiento que se guardan.
 * - gasto / ingreso: afectan a una sola cuenta.
 * - transferencia: mueve dinero de `cuenta` a `destino` (incluye pagos de tarjeta).
 * - rendimiento: ganancia (o pérdida, si es negativo) de una inversión.
 */
export const TIPOS_MOVIMIENTO = ['gasto', 'ingreso', 'transferencia', 'rendimiento'];

/** Categorías iniciales; el usuario puede editarlas desde la pestaña Categorías. */
export const CATEGORIAS_GASTO_DEFAULT = [
  'Comida', 'Súper y despensa', 'Restaurantes y antojos', 'Transporte', 'Gasolina',
  'Casa y servicios', 'Internet y teléfono', 'Escuela', 'Salud', 'Entretenimiento',
  'Ropa', 'Tecnología', 'Suscripciones', 'Mascotas', 'Regalos', 'Viajes', 'Negocio',
  'Intereses y comisiones', 'Otros',
];
export const CATEGORIAS_INGRESO_DEFAULT = ['Sueldo', 'Beca', 'Ventas', 'Regalo', 'Reembolso', 'Otros'];

/** Plazos ofrecidos al registrar una compra a meses sin intereses (1 = de contado). */
export const PLAZOS_MSI = [1, 3, 6, 9, 12, 15, 18, 24, 36];
export const MAX_MSI = 60;

/** Largo máximo del nombre de un movimiento. */
export const MAX_NOMBRE_MOVIMIENTO = 60;

/** Ejemplo que se muestra en el campo "Nombre" según la pestaña del formulario. */
export const EJEMPLOS_NOMBRE = {
  gasto: 'Ej. Tacos con amigos',
  ingreso: 'Ej. Quincena',
  transferencia: 'Ej. Apartado para vacaciones',
  pago: 'Ej. Pago de diciembre',
};

/** Valor centinela del <select> de categorías para "+ Nueva categoría…". */
export const VALOR_NUEVA_CATEGORIA = '__nueva__';

/* ---------- Persistencia ---------- */

/** Clave de localStorage en modo local. */
export const CLAVE_LOCAL = 'misfinanzas-v1';

/**
 * Los datos se guardan como documentos independientes:
 *   "cuentas"      → { items: Cuenta[] }
 *   "categorias"   → { items: {t:'gasto'|'ingreso', n:string}[] }
 *   "mov-AAAA-MM"  → { items: Movimiento[] }  (uno por mes de la fecha)
 */
export const DOC_CUENTAS = 'cuentas';
export const DOC_CATEGORIAS = 'categorias';
export const PREFIJO_DOC_MES = 'mov-';

/* ---------- Navegación ---------- */

/** Vista con la que abre la app. */
export const VISTA_INICIAL = 'resumen';

/** Vistas cuyo contenido depende del mes elegido (muestran el selector de mes). */
export const VISTAS_CON_MES = ['resumen', 'movimientos', 'categorias'];
