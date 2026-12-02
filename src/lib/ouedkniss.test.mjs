// node --test src/lib/ouedkniss.test.mjs — بيانات حقيقية ملتقطة من متجر في وادكنيس (5 إعلانات)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { bestFirst, bigImage, bookmarkletCode, parseOuedkniss, textToHtml, toCreateBody } from './ouedkniss.js';

const items = JSON.parse(fs.readFileSync(new URL('./ouedkniss.fixture.json', import.meta.url)));

test('parse real announcements: store, products, dedupe, big images', () => {
  const r = parseOuedkniss({ storeId: '13543', url: 'https://www.ouedkniss.com/store/13543/x', items: [...items, items[0]] });
  assert.equal(r.store.id, '13543');
  assert.ok(r.store.name.length > 0);
  assert.equal(r.products.length, new Set(items.map((a) => a.id)).size);
  const p = r.products[0];
  assert.ok(p.title && p.link.startsWith('https://www.ouedkniss.com/'));
  assert.ok(p.images.length >= 1 && p.images.every((u) => u.startsWith('https://cdn.ouedkniss.com/800/')));
  assert.equal(new Set(p.images).size, p.images.length);
});

test('price 1 = on request', () => {
  const r = parseOuedkniss({ items: [{ id: '1', title: 'a', price: 1 }, { id: '2', title: 'b', price: 2500 }] });
  assert.deepEqual(r.products.map((p) => p.hasRealPrice), [false, true]);
  assert.deepEqual([...bestFirst(r.products, 1)], ['2']);
});

test('image urls', () => {
  assert.equal(bigImage('https://cdn9.ouedkniss.com/200/medias/a.jpg'), 'https://cdn.ouedkniss.com/800/medias/a.jpg');
  assert.equal(bigImage('https://cdn.ouedkniss.com/medias/a.jpg'), 'https://cdn.ouedkniss.com/800/medias/a.jpg');
});

test('description to safe html', () => {
  assert.equal(textToHtml('a\nb\n\n<c>'), '<p>a<br>b</p><p>&lt;c&gt;</p>');
});

test('create body: edited price wins, price 1 stays empty', () => {
  const data = parseOuedkniss({ items: [{ id: '1', title: 'A', price: 1 }, { id: '2', title: 'B', price: 1 }] });
  const b = toCreateBody({ ...data, store: { id: '9', logo: null } }, data.products, { 2: { price: '3500' } }, { name: 'S', themeId: 't', email: ' a@b.co ' });
  assert.deepEqual(b.products.map((p) => p.price), [null, 3500]);
  assert.equal(b.email, 'a@b.co');
  assert.equal(b.source.id, '9');
});

test('bookmarklet is valid javascript and fits a bookmark', () => {
  const code = bookmarkletCode('https://admin97.mdstore.top');
  assert.ok(code.startsWith('javascript:'));
  assert.ok(code.length < 12000, `length ${code.length}`);
  new vm.Script(decodeURIComponent(code.slice('javascript:'.length))); // يرمي إن كان فيه خطأ صياغة
});
