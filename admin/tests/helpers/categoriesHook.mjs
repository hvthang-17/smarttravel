import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

export async function categoriesHook() {
  const cells = [], effects = [], timers = new Map(), requests = [], mutations = [];
  let cursor = 0, dirty = false, state, writes = 0;
  const same = (a, b) => a && b && a.length === b.length && a.every((value, index) => Object.is(value, b[index]));
  const memo = (action, deps) => {
    const index = cursor++;
    if (!cells[index] || !same(cells[index].deps, deps)) cells[index] = { deps, value: action() };
    return cells[index].value;
  };
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!cells[index]) cells[index] = { value: initial, set(value) {
        const next = typeof value === 'function' ? value(cells[index].value) : value;
        writes++;
        if (!Object.is(next, cells[index].value)) { cells[index].value = next; dirty = true; }
      } };
      return [cells[index].value, cells[index].set];
    },
    useRef(initial) { const index = cursor++; return cells[index] ??= { current: initial }; },
    useCallback: (action, deps) => memo(() => action, deps),
    useMemo: memo,
    useEffect(action, deps) {
      const index = cursor++;
      const old = cells[index];
      if (!old || !same(old.deps, deps)) {
        cells[index] = { deps, cleanup: old?.cleanup };
        effects.push(() => { cells[index].cleanup?.(); cells[index].cleanup = action(); });
      }
    },
  };
  const pending = (queue, details) => new Promise((resolve, reject) => queue.push({ ...details, resolve, reject }));
  const context = vm.createContext({ AbortController,
    setTimeout(action, delay) { const id = {}; timers.set(id, { action, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  const source = stripTypeScriptTypes(await readFile(new URL('../../src/features/categories/useCategoriesPage.ts', import.meta.url), 'utf8'));
  const module = new vm.SourceTextModule(source, { context });
  await module.link(specifier => {
    let exports;
    if (specifier === 'react') exports = react;
    else if (specifier.endsWith('categoryApi')) exports = {
      fetchCategoriesApi: (options, signal) => pending(requests, { options, signal }),
      toggleCategoryStatusApi: (id, status) => pending(mutations, { id, status }),
    };
    else if (specifier.endsWith('language')) exports = { t: text => text };
    else exports = { apiErrorMessage: (error, fallback) => error?.message ?? fallback };
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [name, value] of Object.entries(exports)) this.setExport(name, value);
    }, { context });
  });
  await module.evaluate();
  function render() {
    dirty = false; cursor = 0;
    state = module.namespace.useCategoriesPage();
    while (effects.length) effects.shift()();
  }
  async function flush() {
    for (let index = 0; index < 12; index++) { await Promise.resolve(); if (dirty) render(); }
    return state;
  }
  render();
  await flush();
  return {
    requests, mutations, flush,
    get state() { return state; }, get writes() { return writes; },
    fireDebounce() {
      for (const [id, timer] of timers) if (timer.delay === 300) { timers.delete(id); timer.action(); }
    },
    unmount() { for (const cell of cells) cell?.cleanup?.(); },
  };
}
