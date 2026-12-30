// Candado de la restauración. `restaurar.mjs` BORRA todo el proyecto al que se conecta, así que antes
// de conectarse se comprueba aquí que sea el proyecto de la demo y ningún otro.

/** Único proyecto que se puede borrar. Está escrito a propósito en el código, no en un archivo editable. */
export const PROYECTO_DEMO = 'viewgo-demo';
const PROHIBIDOS = ['viewgocloud'];

/**
 * @param {{ proyecto: string, emulador: boolean, clave?: { project_id?: string } | null }} datos
 * Lanza un error si no se debe continuar.
 */
export function verificarDestino({ proyecto, emulador, clave }) {
  if (PROHIBIDOS.includes(proyecto)) {
    throw new Error(`Prohibido: "${proyecto}" es el proyecto real.`);
  }
  if (proyecto !== PROYECTO_DEMO) {
    throw new Error(`El proyecto de .firebaserc es "${proyecto}" y solo se puede restaurar "${PROYECTO_DEMO}".`);
  }
  if (emulador) return;
  if (!clave) {
    throw new Error('Falta vg_demo/clave-servicio.json (mira el README).');
  }
  if (clave.project_id !== PROYECTO_DEMO) {
    throw new Error(`La clave de servicio es del proyecto "${clave.project_id}", no de "${PROYECTO_DEMO}".`);
  }
}
