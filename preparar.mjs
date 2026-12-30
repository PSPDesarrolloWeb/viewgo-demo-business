// Trae a vg_demo/generado las reglas e índices de vg_sa_web (única fuente): la CLI de Firebase no lee
// archivos fuera de su carpeta. La web no pasa por aquí: la compila y publica Netlify.
import { cpSync, mkdirSync } from 'node:fs';

const aqui = new URL('./', import.meta.url);
const generado = new URL('generado/', aqui);
mkdirSync(generado, { recursive: true });

for (const archivo of ['firestore.rules', 'firestore.indexes.json']) {
  cpSync(new URL(`../vg_sa_web/${archivo}`, aqui), new URL(archivo, generado));
}

console.log('Reglas e índices listos en generado/.');
