import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  FEATURE,
  TRIGGER,
  readSoftener,
  resetSoftenerState,
  softener,
} from '../src/devices/softener.js';
import { normalizeConfig } from '../src/config.js';
import { RAW } from './fixtures.js';

const config = normalizeConfig({ host: '192.168.1.50', code: '123456' });

// The client reads through the global fetch: the tests never touch the network.
let raw;
let failing;
beforeEach((t) => {
  resetSoftenerState();
  raw = { ...RAW };
  failing = false;
  t.mock.method(globalThis, 'fetch', async () => {
    if (failing) {
      throw new Error('down');
    }
    return { status: 200, ok: true, text: async () => JSON.stringify(raw) };
  });
});

const stateOf = (gladys, key) =>
  gladys.fake.states.find((s) => s.device_feature_external_id.endsWith(`:${key}`))?.state;

test('a poll publishes the sensor states, converting the flow to m³/h', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  assert.equal(stateOf(gladys, FEATURE.SALT_LEVEL), 62);
  assert.equal(stateOf(gladys, FEATURE.TREATED_DAY), 180);
  assert.equal(stateOf(gladys, FEATURE.FLOW), 0.6);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read fires nothing');
});

test('a regeneration fires regeneration_done once, with declared data', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  raw.RegenerationCountSinceSetup = 121;
  await softener.onPoll(gladys, config);
  await softener.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, TRIGGER.REGENERATION);
  assert.equal(event.data.count, 121);
  assert.equal(event.data.device, softener.deviceExternalId(gladys));
});

test('salt_low fires on the crossing only', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  raw.RegenerativLevel = 10;
  await softener.onPoll(gladys, config);
  raw.RegenerativLevel = 9;
  await softener.onPoll(gladys, config);
  const lows = gladys.fake.sceneEvents.filter((e) => e.key === TRIGGER.SALT_LOW);
  assert.equal(lows.length, 1);
  assert.equal(lows[0].data.salt_level, 10);
});

test('status_changed fires with the new status and the error codes', async () => {
  const gladys = createFakeGladys();
  await softener.onPoll(gladys, config);
  raw.ShowError = 2;
  raw.ActiveErrorIDs = '12';
  await softener.onPoll(gladys, config);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, TRIGGER.STATUS_CHANGED);
  assert.deepEqual([event.data.status, event.data.errors], ['error', '12']);
});

test('a read that fails throws, and reports the connection as down', async () => {
  const gladys = createFakeGladys();
  failing = true;
  await assert.rejects(softener.onPoll(gladys, config), /unreachable/);
});

test('without events, a read never fires a trigger nor swallows a transition', async () => {
  const gladys = createFakeGladys();
  await readSoftener(gladys, config, { emitEvents: true });
  raw.RegenerationCountSinceSetup = 121;
  await readSoftener(gladys, config, { emitEvents: false });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await readSoftener(gladys, config, { emitEvents: true });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'the poll still sees the regeneration');
});

test('the test_connection action answers a multi-language message', async () => {
  const gladys = createFakeGladys();
  assert.match((await softener.actions.test_connection(gladys, { config })).fr, /Connecté/);
  failing = true;
  const message = await softener.actions.test_connection(gladys, { config });
  assert.ok(message.en && message.fr && message.de && message.es);
});
