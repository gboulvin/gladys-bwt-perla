import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAW } from './fixtures.js';
import { BwtError, fetchCurrentData, parseCurrentData } from '../src/bwt.js';

const answer =
  (body, status = 200) =>
  async () => ({
    status,
    ok: status >= 200 && status < 300,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  });
const config = { host: '192.168.1.50', code: '123456' };

test('parseCurrentData flattens the raw document', () => {
  const s = parseCurrentData({ ...RAW, ShowError: 2, ActiveErrorIDs: '12, 40' });
  assert.equal(s.salt_level, 62);
  assert.equal(s.salt_days, 41);
  assert.equal(s.flow_l_h, 600);
  assert.equal(s.columns, 1);
  assert.equal(s.status, 2);
  assert.deepEqual(s.errors, ['12', '40']);
  assert.equal(s.regeneration_count, 120);
  assert.equal(s.last_service, null, 'an empty date is null');
  assert.ok(s.last_regeneration.startsWith('2026-11-30'));
});

test('parseCurrentData tolerates missing numbers and rejects a non-object', () => {
  assert.equal(parseCurrentData({}).salt_level, null);
  assert.throws(() => parseCurrentData(null), BwtError);
});

test('fetchCurrentData calls the local API with Basic auth', async () => {
  let call;
  const snapshot = await fetchCurrentData(config, async (url, init) => {
    call = { url, init };
    return answer(RAW)();
  });
  assert.equal(call.url, 'http://192.168.1.50:8080/api/GetCurrentData');
  const expected = `Basic ${Buffer.from('user:123456').toString('base64')}`;
  assert.equal(call.init.headers.Authorization, expected);
  assert.equal(snapshot.salt_level, 62);
});

test('fetchCurrentData maps the failures to a kind, without leaking the code', async () => {
  const kind = async (cfg, fetchImpl) =>
    fetchCurrentData(cfg, fetchImpl).catch((err) => {
      assert.ok(!err.message.includes('123456'), 'the code must not appear in errors');
      return err.kind;
    });
  assert.equal(await kind({ host: '', code: '1' }, answer(RAW)), 'config');
  assert.equal(await kind({ host: 'a/b', code: '1' }, answer(RAW)), 'config');
  assert.equal(await kind({ host: 'x.local', code: '' }, answer(RAW)), 'config');
  assert.equal(await kind(config, answer('', 404)), 'wrong_code');
  assert.equal(await kind(config, answer('', 500)), 'api');
  assert.equal(await kind(config, answer('not json')), 'api');
  assert.equal(
    await kind(config, async () => {
      throw new Error('ECONNREFUSED 123456');
    }),
    'unreachable',
  );
});
