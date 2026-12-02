// نسخة من آخر جلب من وادكنيس في متصفح الأدمن (IndexedDB — قد تكون كبيرة على localStorage):
// الخروج من الصفحة أو إغلاقها لا يضيّع المنتجات والاختيارات، فلا يُعاد الجلب.
const DB = 'mds-admin', STORE = 'kv', KEY = 'ouedkniss-import';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const r = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(r?.result);
      t.onerror = () => reject(t.error);
    });
  } finally { db.close(); }
}

/** يرجع النسخة المحفوظة أو null — أي خطأ (وضع خاص، بيانات ممسوحة) = لا نسخة */
export const loadDraft = () => tx('readonly', (s) => s.get(KEY)).then((v) => v ?? null).catch(() => null);
export const saveDraft = (draft) => tx('readwrite', (s) => s.put({ ...draft, savedAt: Date.now() }, KEY)).catch(() => undefined);
export const clearDraft = () => tx('readwrite', (s) => s.delete(KEY)).catch(() => undefined);
