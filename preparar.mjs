// Trae a vg_demo/generado las reglas e índices de vg_sa_web (única fuente): la CLI de Firebase no lee
// archivos fuera de su carpeta. La web no pasa por aquí: la compila y publica Netlify.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const aqui = new URL('./', import.meta.url);
const generado = new URL('generado/', aqui);
mkdirSync(generado, { recursive: true });

for (const archivo of ['firestore.rules', 'firestore.indexes.json']) {
  cpSync(new URL(`../vg_sa_web/${archivo}`, aqui), new URL(archivo, generado));
}

// Un proyecto nuevo rechaza (409) dos veces el mismo índice, y Firestore agrega `__name__` por su cuenta con
// el orden del último campo: con o sin él escrito es el mismo índice. Se quita el repetido solo en la copia.
const rutaIndices = new URL('firestore.indexes.json', generado);
const indices = JSON.parse(readFileSync(rutaIndices, 'utf8'));
const clave = ({ collectionGroup, queryScope, fields }) => {
  const orden = fields.filter((f) => f.order).at(-1)?.order ?? 'ASCENDING';
  const completos = fields.at(-1).fieldPath === '__name__' ? fields : [...fields, { fieldPath: '__name__', order: orden }];
  return JSON.stringify([collectionGroup, queryScope, completos.map((f) => [f.fieldPath, f.order ?? f.arrayConfig])]);
};
const unicos = [...new Map(indices.indexes.map((i) => [clave(i), i])).values()];
const repetidos = indices.indexes.length - unicos.length;
writeFileSync(rutaIndices, JSON.stringify({ ...indices, indexes: unicos }, null, 2));

console.log(`Reglas e índices listos en generado/ (${unicos.length} índices; repetidos quitados: ${repetidos}).`);
