/**
 * views/respaldo.js
 * Pestaña "Respaldo": copiar todos los datos como texto y restaurarlos.
 * La lógica de los botones está en ui/eventos.js; la de datos, en data/respaldo.js.
 */
export function vistaRespaldo() {
  return `<div class="grid two">
  <section class="card"><h2>Guardar un respaldo</h2><p class="lbl">Copia el texto y pégalo en una nota o archivo que guardes en un lugar seguro.</p><div class="actions inicio"><button type="button" class="btn" id="copiar">Copiar respaldo</button></div><div class="sub" id="copiado" aria-live="polite"></div><textarea id="salida" readonly hidden aria-label="Respaldo"></textarea></section>
  <section class="card"><h2>Restaurar un respaldo</h2><p class="lbl">Pega aquí un respaldo. Reemplaza todo lo que tienes ahora.</p><textarea id="entrada" aria-label="Respaldo a restaurar"></textarea><div class="actions inicio"><button type="button" class="btn sec" id="restaurar">Restaurar</button></div><div class="err" id="errR" aria-live="polite"></div></section>
  </div>`;
}
