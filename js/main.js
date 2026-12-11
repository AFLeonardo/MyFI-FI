/**
 * main.js — Punto de entrada de "Mis Finanzas".
 *
 * Arquitectura en capas (cada capa solo importa de las de abajo):
 *
 *   ui/        Interfaz: render, vistas, componentes, formularios, eventos
 *    │
 *   data/      Repositorio + almacenes (local / nube) + respaldo
 *    │
 *   state/     Estado único y bus de eventos (on / emit)
 *    │
 *   domain/    Reglas de negocio puras: saldos, MSI, validaciones
 *    │
 *   utils/ config/   Fechas, formato, DOM, constantes
 *
 * Orden de arranque: primero se suscriben los oyentes de la interfaz y
 * después se cargan los datos (que emiten 'cambio' y 'aviso').
 */
import { iniciar } from './data/repositorio.js';
import { iniciarAviso } from './ui/aviso.js';
import { iniciarEventos } from './ui/eventos.js';
import { iniciarRender } from './ui/render.js';

iniciarAviso();
iniciarRender();
iniciarEventos();
iniciar();
