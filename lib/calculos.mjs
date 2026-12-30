// Carga los cálculos REALES del portal (cierre del día y planes), para que las cifras de la demo
// salgan con las mismas reglas que ve un negocio. Se compilan en memoria con el esbuild del portal.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export async function cargarCalculos() {
  const portal = new URL('../../vg_bsn_web/', import.meta.url);
  const esbuild = createRequire(new URL('package.json', portal))('esbuild');
  const resultado = await esbuild.build({
    stdin: {
      contents: `export { buildClosure, addDaysIso, todayEcuador } from '@/util/finance/closure';
                 export { DEFAULT_SUBSCRIPTION_CONFIG } from '@/config/subscription-config.default';`,
      resolveDir: fileURLToPath(new URL('src/app/', portal)),
      loader: 'ts',
    },
    alias: { '@': fileURLToPath(new URL('src/app', portal)) },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  return import(`data:text/javascript;base64,${Buffer.from(resultado.outputFiles[0].text).toString('base64')}`);
}
