import test from 'node:test';
import assert from 'node:assert/strict';
import { geocodeAddressOsm } from '../src/core/geocodingApi.ts';

test('geocoding keeps coordinate contract and adds Da Nang bias', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.match(new URL(url).searchParams.get('q'), /Đà Nẵng/);
    return Response.json([{ lat: '16.05', lon: '108.2', osm_type: 'node', osm_id: 123, display_name: 'Test place' }]);
  });
  assert.deepEqual(await geocodeAddressOsm('Test street'), {
    latitude: '16.050000', longitude: '108.200000', osmId: 'node/123', displayName: 'Test place',
  });
  assert.equal(await geocodeAddressOsm('  '), null);
  assert.equal(globalThis.fetch.mock.calls.length, 1);
});

test('geocoding abort remains active while response body is loading', async t => {
  const timer = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', callback => timer(callback, 5));
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => ({
    ok: true,
    json: () => new Promise((_resolve, reject) => {
      const fail = () => reject(new DOMException('Aborted', 'AbortError'));
      if (signal.aborted) fail();
      else signal.addEventListener('abort', fail, { once: true });
    }),
  }));
  await assert.rejects(geocodeAddressOsm('Test street'), { name: 'AbortError' });
  assert.equal(globalThis.fetch.mock.calls.length, 1);
});

test('geocoding propagates HTTP failures and accepts no results', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  await assert.rejects(geocodeAddressOsm('Test street'), /503/);
  fetch.mock.mockImplementation(async () => Response.json([]));
  assert.equal(await geocodeAddressOsm('Test street'), null);
});

test('geocoding rejects malformed envelopes and result structures without throwing', async t => {
  const fetch = t.mock.method(globalThis, 'fetch');
  for (const data of [null, {}, 'bad', 7, [null], [true], ['place'], [[]], [{}], [{ lat: '16.05' }]]) {
    fetch.mock.mockImplementation(async () => Response.json(data));
    assert.equal(await geocodeAddressOsm('Test street'), null);
  }
});

test('geocoding rejects nonnumeric, coerced and out-of-range coordinates before rounding', async t => {
  const fetch = t.mock.method(globalThis, 'fetch');
  for (const [lat, lon] of [
    ['not-a-number', '999'], [null, 108], [false, 108], ['', 108], ['  ', 108],
    [[], 108], [{}, 108], ['0x10', 108], ['NaN', 108], ['Infinity', 108],
    ['1e400', 108], [90.0000001, 108], [-90.0000001, 108],
    [16, 180.0000001], [16, -180.0000001], [16, null], [16, 'NaN'], [16, {}],
  ]) {
    fetch.mock.mockImplementation(async () => Response.json([{ lat, lon }]));
    assert.equal(await geocodeAddressOsm('Test street'), null, JSON.stringify({ lat, lon }));
  }
  for (const value of [NaN, Infinity, -Infinity]) {
    fetch.mock.mockImplementation(async () => ({ ok: true, json: async () => [{ lat: value, lon: 108 }] }));
    assert.equal(await geocodeAddressOsm('Test street'), null);
  }
});

test('geocoding accepts zero and exact boundaries and preserves six-decimal output', async t => {
  const fetch = t.mock.method(globalThis, 'fetch');
  for (const [lat, lon, latitude, longitude] of [
    [0, 0, '0.000000', '0.000000'], ['90', '180', '90.000000', '180.000000'],
    [-90, -180, '-90.000000', '-180.000000'], [' 16.0544567 ', '+108.2021678', '16.054457', '108.202168'],
  ]) {
    fetch.mock.mockImplementation(async () => Response.json([{ lat, lon }]));
    const location = await geocodeAddressOsm('Test street');
    assert.equal(location.latitude, latitude); assert.equal(location.longitude, longitude);
  }
});

test('geocoding skips invalid rows and ignores malformed optional metadata', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json([
    null, { lat: 'NaN', lon: 108 },
    { lat: '16', lon: '108', osm_type: {}, osm_id: [], display_name: { text: 'invalid' } },
  ]));
  assert.deepEqual(await geocodeAddressOsm('Test street'), {
    latitude: '16.000000', longitude: '108.000000', osmId: undefined, displayName: undefined,
  });
});

test('geocoding validates OSM identity and display name independently of coordinates', async t => {
  const fetch = t.mock.method(globalThis, 'fetch');
  for (const [osm_type, osm_id, expected] of [
    ['node', '123', 'node/123'], ['way', 234, 'way/234'], ['relation', '345', 'relation/345'],
    ['node', 0, undefined], ['node', -1, undefined], ['node', 1.2, undefined],
    ['node', Number.MAX_SAFE_INTEGER + 1, undefined], ['node', 'abc', undefined],
    ['invalid', 123, undefined], ['node', null, undefined],
  ]) {
    fetch.mock.mockImplementation(async () => Response.json([{ lat: 16, lon: 108, osm_type, osm_id, display_name: ' Test ' }]));
    const location = await geocodeAddressOsm('Test street');
    assert.equal(location.osmId, expected); assert.equal(location.displayName, 'Test');
  }
});
