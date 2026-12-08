import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

async function language(storage) {
  const context = vm.createContext({ localStorage: storage });
  const code = stripTypeScriptTypes(await readFile(new URL('../src/core/language.ts', import.meta.url), 'utf8'));
  const module = new vm.SourceTextModule(code, { context });
  await module.link(async specifier => {
    if (specifier === 'react') return new vm.SyntheticModule(['useSyncExternalStore'], function () {
      this.setExport('useSyncExternalStore', (_subscribe, snapshot) => snapshot());
    }, { context });
    const dictionary = JSON.parse(await readFile(new URL('../../shared/translations/en.json', import.meta.url), 'utf8'));
    return new vm.SyntheticModule(['default'], function () { this.setExport('default', dictionary); }, { context });
  });
  await module.evaluate();
  return module.namespace;
}

test('language persists across reload and translates validation and placeholders', async () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const first = await language(storage);
  first.setUiLanguage('en');
  assert.equal(first.t('Mô tả'), 'Description');
  assert.equal(first.t('Trang {page}', { page: 3 }), 'Page 3');
  assert.equal(first.t('Tên tiếng Anh không được quá 180 ký tự.'), 'English names must not exceed 180 characters.');
  assert.equal(first.localizedText('Mỹ Khê', ''), 'Mỹ Khê');
  const reopened = await language(storage);
  assert.equal(reopened.useUiLanguage(), 'en');
  reopened.setUiLanguage('vi');
  assert.equal(reopened.t('Mô tả'), 'Mô tả');
});

test('blocked storage still allows changing language', async () => {
  const app = await language({ getItem() { throw Error(); }, setItem() { throw Error(); } });
  app.setUiLanguage('en');
  assert.equal(app.t('Tài khoản hoặc mật khẩu không đúng.'), 'Incorrect account or password.');
});
