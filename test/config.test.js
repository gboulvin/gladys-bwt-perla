import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the address and the code', () => {
  const config = normalizeConfig({ host: ' 192.168.1.50 ', code: ' 123456 ' });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.code, '123456');
});

test('normalizeConfig coerces a numeric code and interval', () => {
  const config = normalizeConfig({ code: 123456, poll_frequency: '600' });
  assert.equal(config.code, '123456');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default for an invalid interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
  assert.equal(normalizeConfig({ poll_frequency: 0 }).poll_frequency, 300);
});
