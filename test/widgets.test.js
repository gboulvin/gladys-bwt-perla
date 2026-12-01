import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetSoftenerState, softener } from '../src/devices/softener.js';
import { SOFTENER_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { RAW } from './fixtures.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ host: '192.168.1.50', code: '123456' });
const widget = WIDGETS[SOFTENER_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

let failing;
beforeEach((t) => {
  resetSoftenerState();
  failing = false;
  t.mock.method(globalThis, 'fetch', async () => {
    if (failing) {
      throw new Error('down');
    }
    return { status: 200, ok: true, text: async () => JSON.stringify(RAW) };
  });
});

test('the content is valid before any read (live tiles and a button)', async () => {
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'button'));
});

test('the content is valid with the status rows, once the softener was read', async () => {
  await softener.onPoll(gladys, config);
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'status'));
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reads the softener and answers a toast', async () => {
  const fresh = createFakeGladys();
  const message = await widget.action(fresh, { actionKey: 'refresh', params: {}, config });
  assert.ok(message.en.length <= 200 && message.fr && message.de && message.es);
  assert.ok(fresh.fake.states.length > 0);
});

test('the refresh button fails with a readable message when the softener is down', async () => {
  failing = true;
  await assert.rejects(
    widget.action(gladys, { actionKey: 'refresh', params: {}, config }),
    /unreachable/,
  );
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
