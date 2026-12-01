import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { resetSoftenerState, softener } from '../src/devices/softener.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { RAW } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '192.168.1.50', code: '123456' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

let raw;
beforeEach((t) => {
  resetSoftenerState();
  raw = { ...RAW };
  t.mock.method(globalThis, 'fetch', async () => ({
    status: 200,
    ok: true,
    text: async () => JSON.stringify(raw),
  }));
});

test('refresh_data returns the declared outputs and publishes the states', async () => {
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { salt_level: 62, treated_today: 180, status: 'ok' });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_data').outputs);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
  assert.ok(gladys.fake.states.length > 0);
});

test('refresh_data never fires a scene event (no loop through a scene)', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  raw.RegenerationCountSinceSetup = 121;
  await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config });
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh_data fails when the softener is unreachable', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('down');
  });
  await assert.rejects(SCENE_ACTIONS.refresh_data(createFakeGladys(), { fields: {}, config }));
});

test('the data of every trigger only carries keys it declares', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  raw.RegenerationCountSinceSetup = 121;
  raw.RegenerativLevel = 5;
  raw.ShowError = 1;
  await softener.onPoll(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key).sort(),
    [...SCENE_TRIGGER_KEYS].sort(),
  );
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
      assert.ok(value === null || typeof value !== 'object');
    }
    const status = trigger.fields.find((f) => f.key === 'status');
    if (status) {
      assert.ok(status.options.some((o) => o.value === data.status));
    }
  }
});
