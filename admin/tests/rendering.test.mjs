import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

let server;
before(async () => {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  server = await createServer({ logLevel: 'error',
    server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
});
after(async () => { await server?.close(); delete globalThis.localStorage; });

const user = { id: 7, email: 'admin@example.test', fullName: 'Test Admin', role: 'ROLE_ADMIN',
  status: 'ACTIVE', createdAt: '2026-12-08T00:00:00Z', tripCount: 2 };
const destination = { id: 3, name: 'Test place', category: 'BEACH', status: 'ACTIVE',
  latitude: 16.05, longitude: 108.2, imageUrl: 'https://example.test/cover.jpg',
  subImages: ['https://example.test/gallery.jpg'] };

async function render(file, name, props) {
  const module = await server.ssrLoadModule(`/src/${file}`);
  return renderToStaticMarkup(React.createElement(MemoryRouter, null,
    React.createElement(module[name], props)));
}

test('extracted authentication form retains both login and register controls', async () => {
  const markup = await render('features/auth/AuthPage.tsx', 'AuthPage', { onLoginSuccess() {} });
  assert.match(markup, /type="password"/);
  assert.match(markup, /type="email"/);
  assert.match(markup, /Đăng nhập/);
  assert.match(markup, /Đăng ký/);
});

test('user table and mobile list retain actions and self-account guards', async () => {
  const markup = await render('features/users/UserTable.tsx', 'UserTable', {
    users: [user], loading: false, currentUserEmail: user.email, actionPendingId: null,
    onViewDetail() {}, onEdit() {}, onToggleLock() {}, onDelete() {}, onClearFilters() {},
  });
  assert.match(markup, /user-table-scroll/);
  assert.match(markup, /user-mobile-list/);
  assert.match(markup, /Test Admin/);
  assert.ok((markup.match(/disabled=""/g) ?? []).length >= 4);
});

test('category and user dialogs retain form and status fields', async () => {
  const category = await render('features/categories/CategoryFormModal.tsx', 'CategoryFormModal', {
    isOpen: true, onClose() {}, onSuccess() {},
  });
  assert.match(category, /role="dialog"/);
  assert.match(category, /category-modal-form/);
  const account = await render('features/users/UserFormModal.tsx', 'UserFormModal', {
    isOpen: true, mode: 'create', user: null, loading: false, onClose() {},
  });
  assert.match(account, /name="user-status"/);
  assert.match(account, /value="LOCKED"/);
});

test('destination details retain gallery, title and edit action', async () => {
  const markup = await render('features/destinations/modals/DestinationDetailModal.tsx', 'DestinationDetailModal', {
    isOpen: true, destination, categoriesList: [], onClose() {}, onEdit() {},
  });
  assert.match(markup, /gallery\.jpg/);
  assert.match(markup, /Test place/);
  assert.match(markup, /Chỉnh sửa địa điểm này/);
});

test('sidebar retains account card and role-based navigation', async () => {
  const markup = await render('components/Sidebar.tsx', 'Sidebar', {
    currentUser: user, currentTab: 'users', destinationCount: 3, onTabChange() {},
  });
  assert.match(markup, /Test Admin/);
  assert.match(markup, /Nhật ký thao tác/);
  assert.match(markup, /Đăng xuất/);
});
