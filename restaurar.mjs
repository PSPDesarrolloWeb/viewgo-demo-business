// Deja la demo como nueva: BORRA todo el proyecto demo (Auth y Firestore) y vuelve a cargar los datos.
//
//   node restaurar.mjs --emulador   → emuladores locales (no necesita clave)
//   node restaurar.mjs              → proyecto viewgo-demo (necesita clave-servicio.json)
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PROYECTO_DEMO, verificarDestino } from './lib/candado.mjs';
import { cargarCalculos } from './lib/calculos.mjs';
import { CIUDADES } from './datos/ciudades.mjs';
import { tienda } from './datos/tienda.mjs';
import { gastronomia } from './datos/gastronomia.mjs';
import { parqueadero } from './datos/parqueadero.mjs';
import { servicios } from './datos/servicios.mjs';
import { eventos } from './datos/eventos.mjs';

const NEGOCIOS = [tienda, gastronomia, parqueadero, servicios, eventos];

const leerJson = (ruta) => {
  const url = new URL(ruta, import.meta.url);
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : null;
};

// Contraseñas de las cuentas demo: archivo local que no va a git.
const claves = leerJson('./claves-demo.json');
if (!claves) throw new Error('Falta vg_demo/claves-demo.json: { "correo": "contraseña" } por cada cuenta demo.');
const sinClave = ['ecommerce', 'gastronomia', 'parking', 'servicios', 'eventos'].map((u) => `${u}@viewgo.ec`).filter((c) => !claves[c]);
if (sinClave.length) throw new Error(`Falta la contraseña de ${sinClave.join(', ')} en claves-demo.json.`);

const emulador = process.argv.includes('--emulador');
const proyecto = leerJson('./.firebaserc')?.projects?.default;
const clave = emulador ? null : leerJson('./clave-servicio.json');
verificarDestino({ proyecto, emulador, clave });

// El destino se decide aquí y no por variables que hayan quedado en la terminal.
for (const v of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST', 'GOOGLE_APPLICATION_CREDENTIALS']) delete process.env[v];
if (emulador) {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
}

// firebase-admin ya está instalado en las funciones; no se instala otra copia.
const require = createRequire(new URL('../vg_sa_web/functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp(emulador ? { projectId: PROYECTO_DEMO } : { projectId: PROYECTO_DEMO, credential: admin.credential.cert(clave) });
const db = admin.firestore();
const auth = admin.auth();

async function borrarTodo() {
  for (const coleccion of await db.listCollections()) await db.recursiveDelete(coleccion);
  let pagina;
  do {
    pagina = await auth.listUsers(1000, pagina?.pageToken);
    if (pagina.users.length) await auth.deleteUsers(pagina.users.map((u) => u.uid));
  } while (pagina.pageToken);
}

async function escribir(documentos) {
  const writer = db.bulkWriter();
  for (const [ruta, datos] of documentos) writer.set(db.doc(ruta), datos);
  await writer.close();
}

/** Las ciudades también van en Remote Config; no existe en los emuladores. */
async function publicarCiudades() {
  if (emulador) return;
  const remote = admin.remoteConfig();
  const plantilla = await remote.getTemplate();
  plantilla.parameters['cities'] = { defaultValue: { value: JSON.stringify(CIUDADES.map((c) => c.remote)) }, valueType: 'JSON' };
  await remote.publishTemplate(plantilla);
}

const contexto = {
  Timestamp: admin.firestore.Timestamp,
  GeoPoint: admin.firestore.GeoPoint,
  ahora: new Date(),
  calculos: await cargarCalculos(),
};

console.log(`Restaurando ${emulador ? 'los emuladores' : PROYECTO_DEMO}…`);
await borrarTodo();
await escribir(CIUDADES.map((c) => [`city/${c.id}`, c.doc]));
for (const negocio of NEGOCIOS) {
  const { cuenta, documentos } = negocio(contexto);
  await auth.createUser({ uid: cuenta.uid, email: cuenta.email, password: claves[cuenta.email], displayName: cuenta.nombre, emailVerified: true });
  await auth.setCustomUserClaims(cuenta.uid, { business: true, businessId: cuenta.businessId, role: 'admin' });
  await escribir(documentos);
  console.log(`  ${cuenta.email}: ${documentos.length} documentos`);
}
await publicarCiudades();
console.log('Listo.');
