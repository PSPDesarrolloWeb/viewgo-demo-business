// Trae a vg_demo/generado lo que la CLI de Firebase necesita y que vive en otros proyectos:
// las reglas e índices (vg_sa_web, única fuente) y la web compilada en modo demo (vg_bsn_web).
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';

const aqui = new URL('./', import.meta.url);
const generado = new URL('generado/', aqui);
mkdirSync(generado, { recursive: true });

for (const archivo of ['firestore.rules', 'firestore.indexes.json']) {
  cpSync(new URL(`../vg_sa_web/${archivo}`, aqui), new URL(archivo, generado));
}

const web = new URL('../vg_bsn_web/dist/viewgo-business/browser/', aqui);
const destino = new URL('web/', generado);
rmSync(destino, { recursive: true, force: true });
// Solo se copia una compilación que tenga las imágenes de demo: así no se publica la de producción por error.
if (existsSync(new URL('demo/', web))) {
  cpSync(web, destino, { recursive: true });
  console.log('Reglas, índices y web demo listos en generado/.');
} else {
  console.log('Reglas e índices listos. La web demo no está compilada (ng build -c demo).');
}
