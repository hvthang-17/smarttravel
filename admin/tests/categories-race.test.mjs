import test from 'node:test';
import assert from 'node:assert/strict';
import { categoriesHook } from './helpers/categoriesHook.mjs';

const active = { id: 1, status: 'ACTIVE', name: 'Active', destinationsCount: 3 };
const inactive = { id: 2, status: 'INACTIVE', name: 'Inactive', destinationsCount: 2 };
const globalRows = [active, inactive];

test('late ALL response cannot replace ACTIVE results or filtered totals', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const [stats, old] = app.requests;
  app.state.setStatusFilter('ACTIVE');
  assert.equal(old.signal.aborted, true);
  await app.flush();
  const current = app.requests[2];
  assert.equal(current.options.status, 'ACTIVE');
  current.resolve([active]); stats.resolve(globalRows);
  await app.flush();
  old.resolve([inactive]); await app.flush();
  assert.equal(app.state.categories[0].status, 'ACTIVE');
  assert.equal(app.state.isLoading, false);
  assert.equal(app.state.totalCount, 2);
  assert.equal(app.state.activeCount, 1);
  assert.equal(app.state.inactiveCount, 1);
  assert.equal(app.state.totalDestinations, 5);
  assert.equal(app.requests.length, 3);
});

test('stale errors and finally do not change the current loading or error', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const old = app.requests[1];
  app.state.setStatusFilter('ACTIVE'); await app.flush();
  old.reject(Error('Old failure')); await app.flush();
  assert.equal(app.state.isLoading, true);
  assert.equal(app.state.errorMessage, null);
  app.requests[2].reject(Error('Current failure')); await app.flush();
  assert.equal(app.state.isLoading, false);
  assert.equal(app.state.errorMessage, 'Current failure');
});

test('debounced search aborts the old list without restarting global stats', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const [stats, old] = app.requests;
  app.state.setSearchQuery('beach'); await app.flush(); app.fireDebounce(); await app.flush();
  assert.equal(old.signal.aborted, true);
  assert.equal(stats.signal.aborted, false);
  assert.equal(app.requests.length, 3);
  assert.equal(app.requests[2].options.search, 'beach');
  app.requests[2].resolve([]); stats.resolve(globalRows); await app.flush();
  old.resolve([inactive]); await app.flush();
  assert.equal(app.state.categories.length, 0);
  assert.equal(app.state.totalCount, 2);
});

for (const failure of [false, true]) test(`refresh ignores late global ${failure ? 'failure' : 'success'}`, async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const [oldStats, oldList] = app.requests;
  const refresh = app.state.loadCategories();
  assert.equal(oldStats.signal.aborted, true); assert.equal(oldList.signal.aborted, true);
  app.requests[2].resolve([active]); app.requests[3].resolve(globalRows);
  await refresh; await app.flush();
  if (failure) oldStats.reject(Error('Old stats failure'));
  else oldStats.resolve([inactive]);
  oldList.resolve([inactive]); await app.flush();
  assert.equal(app.state.statsError, false);
  assert.equal(app.state.totalCount, 2);
  assert.equal(app.state.categories[0].id, active.id);
});

test('global stats failure never substitutes filtered results and can retry independently', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  app.requests[0].reject(Error('Stats unavailable')); app.requests[1].resolve([active]); await app.flush();
  assert.equal(app.state.totalCount, null);
  assert.equal(app.state.statsError, true);
  const retry = app.state.loadStats();
  app.requests[2].resolve([]); await retry; await app.flush();
  assert.equal(app.state.statsError, false);
  assert.equal(app.state.totalCount, 0);
  assert.equal(app.state.categories.length, 1);
});

test('unmount aborts both reads and prevents all late state updates', async () => {
  const app = await categoriesHook(); app.unmount();
  assert.ok(app.requests.every(request => request.signal.aborted));
  const writes = app.writes;
  app.requests[0].resolve(globalRows); app.requests[1].reject(Error('Late error')); await app.flush();
  assert.equal(app.writes, writes);
});

test('toggle completion reloads the latest filter and global counts', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  app.requests[0].resolve(globalRows); app.requests[1].resolve(globalRows); await app.flush();
  const toggle = app.state.handleToggleStatus(active); await app.flush();
  app.state.setStatusFilter('INACTIVE'); await app.flush();
  const stale = app.requests[2];
  app.mutations[0].resolve({ ...active, status: 'INACTIVE' }); await app.flush();
  assert.equal(stale.signal.aborted, true);
  assert.equal(app.requests[3].options.status, 'INACTIVE');
  assert.equal(app.requests[4].options.status, 'ALL');
  app.requests[3].resolve([{ ...active, status: 'INACTIVE' }, inactive]);
  app.requests[4].resolve([{ ...active, status: 'INACTIVE' }, inactive]);
  await toggle; await app.flush();
  stale.resolve([inactive]); await app.flush();
  assert.equal(app.state.categories.length, 2);
  assert.equal(app.state.activeCount, 0);
});

test('a delayed modal refresh callback uses the current filter, not its captured filter', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const capturedRefresh = app.state.loadCategories;
  app.state.setStatusFilter('ACTIVE'); await app.flush();
  const current = app.requests[2];
  const refreshed = capturedRefresh();
  assert.equal(current.signal.aborted, true);
  assert.equal(app.requests[3].options.status, 'ACTIVE');
  app.requests[3].resolve([active]); app.requests[4].resolve(globalRows);
  await refreshed; await app.flush();
  assert.equal(app.state.categories[0].status, 'ACTIVE');
});

test('clearing an uncommitted search does not abort the unchanged ALL request', async t => {
  const app = await categoriesHook(); t.after(() => app.unmount());
  const list = app.requests[1];
  app.state.setSearchQuery('beach'); await app.flush();
  app.state.handleResetFilters(); await app.flush();
  assert.equal(list.signal.aborted, false);
  list.resolve(globalRows); await app.flush();
  assert.equal(app.state.isLoading, false);
  assert.equal(app.state.categories.length, 2);
});

test('a mutation completing after unmount does not reload or write state', async () => {
  const app = await categoriesHook();
  const updating = app.state.handleToggleStatus(active); await app.flush();
  app.unmount(); const writes = app.writes;
  app.mutations[0].resolve({ ...active, status: 'INACTIVE' }); await updating; await app.flush();
  assert.equal(app.writes, writes);
  assert.equal(app.requests.length, 2);
});
