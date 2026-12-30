import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificarDestino } from './candado.mjs';

const clave = (project_id) => ({ project_id });

test('acepta el proyecto demo con su clave, o en emuladores', () => {
  assert.doesNotThrow(() => verificarDestino({ proyecto: 'viewgo-demo', emulador: false, clave: clave('viewgo-demo') }));
  assert.doesNotThrow(() => verificarDestino({ proyecto: 'viewgo-demo', emulador: true }));
});

test('rechaza el proyecto real, incluso en emuladores', () => {
  for (const emulador of [true, false]) {
    assert.throws(() => verificarDestino({ proyecto: 'viewgocloud', emulador, clave: clave('viewgocloud') }), /proyecto real/);
  }
});

test('rechaza otro proyecto, una clave ajena o sin clave', () => {
  assert.throws(() => verificarDestino({ proyecto: 'otro', emulador: true }));
  assert.throws(() => verificarDestino({ proyecto: 'viewgo-demo', emulador: false, clave: clave('viewgocloud') }));
  assert.throws(() => verificarDestino({ proyecto: 'viewgo-demo', emulador: false, clave: null }));
});
