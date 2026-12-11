# Mis Finanzas

App web de finanzas personales: registra gastos, ingresos, transferencias, pagos de tarjeta, compras a meses sin intereses (MSI) e inversiones, y muestra en qué se va el dinero cada mes.

HTML, CSS y JavaScript puros (módulos ES). No hay dependencias ni paso de compilación.

## Cómo abrirla

Los módulos ES **no cargan con `file://`** (si das doble clic al `index.html`). Hay que servir la carpeta con cualquier servidor estático:

```bash
npx serve .            # o
python -m http.server  # y abre http://localhost:8000
```

En VS Code también sirve la extensión *Live Server*.

## Estructura

```
index.html                 Esqueleto: cabecera, pestañas, <main>, botón flotante y <dialog>
css/
  app.css                  Punto de entrada: importa los demás en orden
  tokens.css               Colores (paleta financiera), tipografía, espacios y tiempos; tema claro/oscuro
  base.css                 Reset y reglas generales (foco, accesibilidad)
  components.css           Botones, hojas, filas, barras, gráfica, formularios, diálogo y detalle de tarjeta
  layout.css               Barra superior, pestañas, banda de totales, tablero, rejillas, responsivo
js/
  main.js                  Punto de entrada: conecta la interfaz y arranca la carga de datos
  config/constantes.js     Tipos de cuenta, categorías por defecto, plazos MSI, claves de guardado
  utils/                   Sin estado ni reglas de negocio
    dom.js                 $ (querySelector) y esc (escapar HTML)
    fechas.js              Aritmética de meses y días (AAAA-MM / AAAA-MM-DD)
    formato.js             Moneda, centavos ⇄ texto, nombres de mes
    id.js                  Generador de ids
  domain/                  Reglas de negocio PURAS (sin DOM, sin estado global)
    calculos.js            Saldos, patrimonio, resumen mensual
    msi.js                 Mensualidades de compras a meses sin intereses
    tarjetas.js            Meses entre el corte y su fecha límite de pago
    validaciones.js        Forma válida de cuentas, movimientos y categorías
  state/store.js           Estado único + bus de eventos (on / emit)
  data/
    repositorio.js         Acceso a datos: carga, derivados, cambios y guardado optimista
    respaldo.js            Exportar / importar JSON
    almacen/local.js       Estrategia: localStorage
    almacen/nube.js        Estrategia: base de datos de Claude (sincronizada)
  ui/
    render.js              Enrutador de pestañas → vista
    eventos.js             Delegación de eventos (tabla selector → acción)
    aviso.js               Barra de avisos
    components/            Piezas de HTML reutilizables (filas, tarjetas, gráfica, suma)
    views/                 Una vista por pestaña
    forms/                 Formularios en el diálogo (movimiento, rendimiento, cuenta, categoría),
                           detalle de tarjeta y la animación del diálogo (dialogo.js)
```

## Capas y reglas de dependencia

```
ui  ─►  data  ─►  state  ─►  domain  ─►  utils / config
```

Cada capa solo importa de las que tiene debajo. Las funciones de `domain/` reciben todo por parámetro, así que se pueden probar sin navegador.

## Patrones usados

| Patrón | Dónde | Para qué |
|---|---|---|
| **Store + Observer** | `state/store.js` | Un único estado. La capa de datos emite `'cambio'` y la interfaz se repinta sin que los datos conozcan a la UI. |
| **Repository** | `data/repositorio.js` | Vistas y formularios piden "cambios" (`cambiosAlGuardarMovimiento`, …) y llaman a `guardar()`. Nunca tocan el almacenamiento. |
| **Strategy** | `data/almacen/*` | Nube y localStorage exponen la misma interfaz (`modo`, `guardar`). Para agregar otro backend basta con crear un archivo nuevo. |
| **Actualización optimista** | `repositorio.guardar` | Se pinta al instante y, si guardar falla, se revierte y se avisa. |
| **Delegación de eventos / Command** | `ui/eventos.js` | Un listener por evento; cada acción es una entrada `[selector, manejador]`. |
| **Componentes de función** | `ui/components`, `ui/views` | Funciones puras `datos → HTML`. |

## Modelo de datos

- Montos en **centavos** (enteros). En tarjetas el saldo es **negativo** cuando hay deuda.
- Documentos guardados: `cuentas`, `categorias` y uno por mes, `mov-AAAA-MM`.
- Cada movimiento tiene `nombre` (lo que se ve en las listas) y `nota` (detalle opcional). Los movimientos guardados antes de que existiera `nombre` usan su nota como nombre (`domain/movimientos.js`); no hace falta migrarlos.

## Persistencia

- **Fuera de Claude:** todo se guarda en el dispositivo (`localStorage`, clave `misfinanzas-v1`) en cada cambio y se carga al abrir la app.
- **Dentro de Claude:** la fuente principal es la nube, y además se deja una copia en el dispositivo.
- Al arrancar se pide al navegador almacenamiento persistente (`navigator.storage.persist()`) para que no borre los datos cuando le falte espacio.
- Si lo guardado está dañado, se aparta en `misfinanzas-v1-danado-<fecha>` antes de seguir.
- Varias pestañas abiertas se sincronizan entre sí con el evento `storage`.
- ⚠ El navegador guarda los datos **por dirección**: `http://localhost:8000` y `http://localhost:3000` (o `file://`) son almacenes distintos. Abre siempre la app desde la misma dirección. Para mover datos de una a otra, usa la pestaña Respaldo.

## Cómo extender

- **Nueva pestaña:** crea `js/ui/views/miVista.js`, regístrala en `VISTAS` (`ui/render.js`) y agrega `<button data-v="…">` en `index.html`.
- **Nueva acción de clic:** pon un `data-*` en el HTML del componente y agrega `[selector, manejador]` a `ACCIONES_CLIC` (`ui/eventos.js`).
- **Nuevo tipo de cuenta o categoría por defecto:** `js/config/constantes.js`.
- **Nuevo cálculo:** una función pura en `js/domain/`.
