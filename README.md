# Demo pública del portal de negocios

`demo-negocios.viewgo.ec` es el mismo portal (`vg_bsn_web`) compilado en modo demo, contra el proyecto
`viewgo-demo` (plan Spark, sin tarjeta). Nada toca `viewgocloud`.

## Cuentas (ficticias)

| Negocio | Usuario |
|---|---|
| Tienda | ecommerce@viewgo.ec |
| Restaurante | gastronomia@viewgo.ec |
| Parqueadero | parking@viewgo.ec |
| Servicios | servicios@viewgo.ec |
| Eventos | eventos@viewgo.ec |

Las contraseñas están en `claves-demo.json` (local, git lo ignora): guarda una copia en un lugar seguro. Para
cambiarlas, edita ese archivo y ejecuta `node restaurar.mjs`.

En el parqueadero, «Registrar vehículo» funciona con los códigos libres de la plancha 1 (colección `qr_codes`
en la consola; el primero es `56WZ47ADGK`). «Recibir plancha» está desactivado.

Los datos están en `datos/`. La pantalla de inicio no muestra cuentas: a cada persona se le envían el enlace y
las credenciales del módulo que le corresponde.

## Probar en tu computadora

Con el JDK 21 (el de Android Studio) en el PATH, desde `vg_demo/`:

```powershell
node preparar.mjs
firebase emulators:start --only auth,firestore
node restaurar.mjs --emulador
```

En otra terminal, desde `vg_bsn_web/`: `npx ng serve -c demo`. En el navegador, abre la consola, ejecuta
`localStorage.setItem('vg_emulators','1')` y recarga.

## Publicar (una vez)

1. En la consola de `viewgo-demo`: crear Firestore; en Authentication activar correo y contraseña, y en
   Configuración → Acciones de usuario desactivar la creación y el borrado de cuentas.
2. Registrar la app web y pegar su configuración en `vg_bsn_web/src/environments/environment.demo.ts`.
3. Configuración del proyecto → Cuentas de servicio → Generar clave privada, y guardarla como
   `vg_demo/clave-servicio.json`. **Es secreta**: no la compartas ni la subas a git.
4. Publicar las reglas e índices y cargar los datos, desde `vg_demo/`:

```powershell
node preparar.mjs
firebase deploy --only firestore
node restaurar.mjs
```

## Publicar la web en Netlify

Crea un sitio **nuevo** (no el del portal real) desde el repositorio `ViewGo-Business-2.0`:

| Ajuste | Valor |
|---|---|
| Rama de producción | `feat/modo-demo` (o la rama donde quede el modo demo) |
| Comando de build | `npx ng build -c demo` |
| Carpeta publicada | `dist/viewgo-business/browser` (ya está en `netlify.toml`) |

El comando va en la configuración del sitio, no en `netlify.toml`: ese archivo lo comparte el portal real.
Después, en el sitio agrega el dominio `demo-negocios.viewgo.ec` y crea en tu DNS el registro que te indique.

## Restaurar

`node restaurar.mjs` **borra todo** `viewgo-demo` y lo vuelve a cargar. Se niega a correr contra cualquier
otro proyecto (`lib/candado.mjs`; prueba: `node --test lib/candado.test.mjs`).

Las reglas e índices son los de `vg_sa_web`: si cambian, repite `preparar.mjs` y el despliegue de Firestore.

## Comprobar que la compilación no lleva nada real

Después de `ng build -c demo`, desde `vg_bsn_web/`; no debe mostrar nada:

```powershell
Get-ChildItem dist/viewgo-business/browser -Recurse -Filter *.js | Select-String -List "viewgocloud|AIzaSyDFROPG|Vovvledpte"
```

## Lo que la demo no hace

Sin Cloud Functions ni Storage: las gráficas mensuales y las notificaciones muestran datos precargados, y
las fotos subidas se reemplazan por una imagen de ejemplo. Contraseña, correo, pagos, planes y soporte
están desactivados.
