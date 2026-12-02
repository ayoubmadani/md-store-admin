import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, ArrowRight, ChevronLeft, ExternalLink, Eye, EyeOff, FolderTree, Image as ImageIcon, ImageOff, Loader2, Package, Palette,
  Phone, Plus, Power, Save, Search, Settings2, ShoppingCart, Trash2, Upload, X,
} from 'lucide-react';
import { api, card, input, errText, STORE_LANGS, ColorPickers, ContactFields } from './shared';
import { htmlToText, textToHtml } from '../../lib/ouedkniss';

// الوصف: فقرات وأسطر فقط ← يُعرض نصاً عادياً ويعود HTML عند الحفظ؛ وصف بتنسيق أغنى يبقى HTML كما هو
const asEditable = (prod) => { const txt = htmlToText(prod.desc); return { ...prod, desc: txt ?? prod.desc ?? '', descIsHtml: txt === null }; };

// تعديل المتجر التجريبي كاملاً داخل الأدمن (للحماية: لا دخول لحساب المنصة من أي تطبيق) —
// نفس أقسام لوحة التاجر: عام، الهوية، الغلاف والشريط، الاتصال، الطلب، المنتجات، التصنيفات.

const TABS = [
  ['general', Settings2], ['identity', Palette], ['hero', ImageIcon], ['contact', Phone],
  ['ordering', ShoppingCart], ['products', Package], ['categories', FolderTree],
];
const label = 'text-xs font-bold text-gray-500 space-y-1 block';

function Toggle({ checked, onChange, children }) {
  return (
    <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-white cursor-pointer">
      <span className="text-sm font-bold text-gray-700">{children}</span>
      <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** صورة واحدة (شعار، غلاف…): معاينة + رفع + حذف */
function ImageField({ storeId, value, onChange, label: text, wide }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (file) => {
    if (!file) return;
    setBusy(true); setErr('');
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await api.post(`/admin/demo-stores/${storeId}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onChange(r.data.url);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-gray-500">{text}</p>
      <div className="flex items-center gap-3">
        <div className={`${wide ? 'w-40 h-20' : 'w-20 h-20'} rounded-xl border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center shrink-0`}>
          {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <ImageOff size={20} className="text-gray-300" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer hover:bg-gray-50">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {t('demo.f_upload')}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {value && <button type="button" onClick={() => onChange(null)} className="px-3 py-2 rounded-lg border text-xs font-bold text-red-600">{t('demo.f_remove')}</button>}
        </div>
      </div>
      {err && <p className="text-xs text-red-600 font-bold">{err}</p>}
    </div>
  );
}

/** محرر منتج كامل (الخيارات والعروض تبقى كما هي — تُعدَّل من لوحة التاجر بعد النقل) */
function ProductEditor({ storeId, productId, categories, onClose, onSaved }) {
  const { t } = useTranslation();
  const [p, setP] = useState(null);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState(false);
  const [msg, setMsg] = useState(null);
  const isNew = productId === 'new';

  useEffect(() => {
    if (isNew) { setP({ name: '', desc: '', price: '', priceOriginal: '', stock: 0, isActive: false, shippingFree: false, categoryId: null, images: [] }); return; }
    api.get(`/admin/demo-stores/${storeId}/products/${productId}`).then((r) => setP(asEditable(r.data))).catch((e) => setMsg({ err: true, text: errText(e) }));
  }, [storeId, productId, isNew]);

  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const move = (i, d) => setP((x) => { const a = [...x.images]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, images: a }; });
  const addFiles = async (files) => {
    setUp(true); setMsg(null);
    try {
      for (const f of files) {
        const fd = new FormData(); fd.append('file', f);
        const r = await api.post(`/admin/demo-stores/${storeId}/upload`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setP((x) => ({ ...x, images: [...x.images, r.data.url].slice(0, 12) }));
      }
    } catch (e) { setMsg({ err: true, text: errText(e) }); } finally { setUp(false); }
  };
  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const body = { name: p.name, desc: p.descIsHtml ? p.desc : textToHtml(p.desc), price: p.price === '' ? 0 : Number(p.price), priceOriginal: p.priceOriginal === '' ? null : p.priceOriginal, stock: Number(p.stock) || 0, isActive: p.isActive, shippingFree: p.shippingFree, categoryId: p.categoryId || null, images: p.images };
      const r = isNew ? await api.post(`/admin/demo-stores/${storeId}/products`, body) : await api.put(`/admin/demo-stores/${storeId}/products/${productId}`, body);
      setP(asEditable(r.data)); setMsg({ err: false, text: t('demo.ed_saved') }); onSaved?.(r.data);
    } catch (e) { setMsg({ err: true, text: errText(e) }); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-center items-center p-3 sm:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className="w-full max-w-3xl max-h-full flex flex-col bg-gray-50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 p-4 bg-white border-b">
          <p className="font-black truncate">{isNew ? t('demo.f_new_product') : p?.name || '…'}</p>
          <button onClick={onClose} className="p-2 rounded-lg border" aria-label="close"><X size={18} /></button>
        </div>
        {msg && <p role="status" className={`shrink-0 mx-4 mt-3 p-3 rounded-xl text-sm font-bold ${msg.err ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{msg.text}</p>}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          {!p ? <div className="flex justify-center py-12"><Loader2 className="animate-spin text-gray-400" /></div> : (
            <>
              <label className={label}>{t('demo.f_name')}<input className={input} dir="auto" value={p.name} onChange={(e) => set('name', e.target.value)} /></label>
              <div className="grid sm:grid-cols-3 gap-3">
                <label className={label}>{t('demo.price_ph')}<input className={input} dir="ltr" inputMode="numeric" value={p.price || ''} onChange={(e) => set('price', e.target.value.replace(/[^\d]/g, ''))} /></label>
                <label className={label}>{t('demo.ed_old_price')}<input className={input} dir="ltr" inputMode="numeric" value={p.priceOriginal || ''} onChange={(e) => set('priceOriginal', e.target.value.replace(/[^\d]/g, ''))} /></label>
                <label className={label}>{t('demo.f_stock')}<input className={input} dir="ltr" inputMode="numeric" value={p.stock ?? 0} onChange={(e) => set('stock', e.target.value.replace(/[^\d]/g, ''))} /></label>
              </div>
              <label className={label}>{t('demo.f_category')}
                <select className={input} value={p.categoryId || ''} onChange={(e) => set('categoryId', e.target.value || null)}>
                  <option value="">{t('demo.f_no_category')}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <div className="grid sm:grid-cols-2 gap-2">
                <Toggle checked={p.isActive} onChange={(v) => set('isActive', v)}>{t('demo.ed_shown')}</Toggle>
                <Toggle checked={p.shippingFree} onChange={(v) => set('shippingFree', v)}>{t('demo.f_free_ship')}</Toggle>
              </div>
              <label className={label}>{t('demo.f_desc')}
                <textarea className={`${input} min-h-[140px]`} dir="auto" value={p.desc || ''} onChange={(e) => set('desc', e.target.value)} />
              </label>
              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-500">{t('demo.f_images', { n: p.images.length })}</p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {p.images.map((u, i) => (
                    <div key={u + i} className="relative aspect-square rounded-xl overflow-hidden border bg-white">
                      <img src={u} alt="" className="w-full h-full object-cover" />
                      {i === 0 && <span className="absolute top-1 start-1 px-1.5 rounded bg-blue-600 text-white text-[10px] font-bold">{t('demo.f_main')}</span>}
                      <div className="absolute bottom-1 inset-x-1 flex justify-between">
                        <button type="button" onClick={() => move(i, -1)} className="p-1 rounded bg-white/90 border" aria-label="prev"><ArrowRight size={12} className="ltr:rotate-180" /></button>
                        <button type="button" onClick={() => set('images', p.images.filter((_, j) => j !== i))} className="p-1 rounded bg-white/90 border text-red-600" aria-label="remove"><Trash2 size={12} /></button>
                        <button type="button" onClick={() => move(i, 1)} className="p-1 rounded bg-white/90 border" aria-label="next"><ArrowLeft size={12} className="ltr:rotate-180" /></button>
                      </div>
                    </div>
                  ))}
                  {p.images.length < 12 && (
                    <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1 text-xs font-bold text-gray-500 cursor-pointer hover:bg-white">
                      {up ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />} {t('demo.f_upload')}
                      <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files?.length && addFiles([...e.target.files])} />
                    </label>
                  )}
                </div>
              </div>
              {(p.options > 0 || p.offers > 0) && <p className="text-xs text-gray-500">{t('demo.f_options_kept', { o: p.options, f: p.offers })}</p>}
            </>
          )}
        </div>
        <div className="shrink-0 p-4 bg-white border-t flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl border text-sm font-bold">{t('demo.f_close')}</button>
          <button onClick={save} disabled={busy || !p || !p.name?.trim()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {t('demo.ed_save')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DemoStoreEditPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const [tab, setTab] = useState('general');
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null); // أقسام المتجر (تُحفظ معاً)
  const [themes, setThemes] = useState([]);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // productId | 'new'
  const [newCat, setNewCat] = useState('');

  const apply = (d) => {
    setData(d);
    setForm({ store: { ...d.store }, design: { ...d.design }, topBar: { ...d.topBar }, hero: { ...d.hero }, contact: { ...d.contact }, themeId: d.store.themeId || '' });
  };
  const load = () => api.get(`/admin/demo-stores/${id}/full`).then((r) => apply(r.data)).catch((e) => setMsg({ err: true, text: errText(e) }));
  useEffect(() => { load(); api.get('/admin/demo-stores/themes').then((r) => setThemes(r.data || [])).catch(() => setThemes([])); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(() => {
    if (!data || !form) return false;
    const base = { store: data.store, design: data.design, topBar: data.topBar, hero: data.hero, contact: data.contact, themeId: data.store.themeId || '' };
    return JSON.stringify(base) !== JSON.stringify(form);
  }, [data, form]);

  const run = async (key, fn, ok) => {
    setBusy(key); setMsg(null);
    try { await fn(); setMsg({ err: false, text: ok || t('demo.ed_saved') }); } catch (e) { setMsg({ err: true, text: errText(e) }); } finally { setBusy(null); }
  };
  const saveAll = () => run('save', async () => {
    const s = form.store;
    const r = await api.put(`/admin/demo-stores/${id}/full`, {
      store: { name: s.name, subdomain: s.subdomain, language: s.language, cart: s.cart, supportQty: s.supportQty, supportFreeShipping: s.supportFreeShipping, freeShippingMinAmount: s.freeShippingMinAmount === '' ? null : s.freeShippingMinAmount },
      design: form.design, topBar: form.topBar, hero: form.hero, contact: form.contact, themeId: form.themeId || null,
    });
    apply(r.data);
  });
  // صور ما زالت على خوادم وادكنيس (شعار، منتجات) ← تُنسخ إلى خوادمنا
  const copyImages = () => run('copy', async () => { const r = await api.post(`/admin/demo-stores/${id}/copy-images`, {}, { timeout: 10 * 60_000 }); await load(); setMsg({ err: false, text: t('demo.f_copied', { n: r.data.copied, f: r.data.failed }) }); });
  const setActive = (on) => run('active', async () => { await api.patch(`/admin/demo-stores/${id}`, { isActive: on }); await load(); }, on ? t('demo.ed_activated') : t('demo.ed_deactivated'));
  const toggleProduct = (p) => run(p.id, async () => { await api.patch(`/admin/demo-stores/${id}/products/${p.id}`, { isActive: !p.isActive }); await load(); });
  const removeProduct = (p) => window.confirm(t('demo.ed_delete_confirm', { name: p.name })) && run(p.id, async () => { await api.delete(`/admin/demo-stores/${id}/products/${p.id}`); await load(); });
  const addCat = () => newCat.trim() && run('cat', async () => { await api.post(`/admin/demo-stores/${id}/categories`, { name: newCat }); setNewCat(''); await load(); });
  const renameCat = (c) => { const n = window.prompt(t('demo.f_rename'), c.name); if (n && n.trim() && n !== c.name) run(c.id, async () => { await api.put(`/admin/demo-stores/${id}/categories/${c.id}`, { name: n }); await load(); }); };
  const removeCat = (c) => window.confirm(t('demo.f_cat_delete', { name: c.name })) && run(c.id, async () => { await api.delete(`/admin/demo-stores/${id}/categories/${c.id}`); await load(); });

  if (!data || !form) {
    return <div className="p-6 flex justify-center">{msg ? <p className="text-red-600 font-bold">{msg.text}</p> : <Loader2 className="animate-spin text-gray-400" />}</div>;
  }
  const S = (part, k, v) => setForm((f) => ({ ...f, [part]: { ...f[part], [k]: v } }));
  const themeSlug = themes.find((th) => th.id === form.themeId)?.slug;
  const list = data.products.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const storeSections = ['general', 'identity', 'hero', 'contact', 'ordering'].includes(tab);

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to="/demo-stores" className="text-xs text-gray-500 inline-flex items-center gap-1"><ChevronLeft size={13} className="rtl:rotate-180" /> {t('demo.title')}</Link>
          <h1 className="text-xl font-black truncate">{data.store.name}</h1>
          <a href={data.store.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 inline-flex items-center gap-1" dir="ltr"><ExternalLink size={11} /> {data.store.url.replace('https://', '')}</a>
        </div>
        <div className="flex flex-wrap gap-2">
        <button onClick={copyImages} disabled={busy === 'copy'} title={t('demo.f_copy_hint')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border border-gray-300 text-gray-700 bg-white disabled:opacity-50">
          {busy === 'copy' ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} {t('demo.f_copy')}
        </button>
        <button onClick={() => setActive(!data.store.isActive)} disabled={busy === 'active'}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 ${data.store.isActive ? 'border border-gray-300 text-gray-700 bg-white' : 'bg-emerald-600 text-white'}`}>
          {busy === 'active' ? <Loader2 size={15} className="animate-spin" /> : <Power size={15} />} {data.store.isActive ? t('demo.ed_deactivate') : t('demo.ed_activate')}
        </button>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto bg-white border border-gray-200 rounded-2xl p-1" aria-label="sections">
        {TABS.map(([k, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold ${tab === k ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
            {React.createElement(Icon, { size: 15 })} {t(`demo.tab_${k}`)}
          </button>
        ))}
      </nav>

      {msg && <p role="status" className={`p-3 rounded-xl text-sm font-bold ${msg.err ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{msg.text}</p>}

      {tab === 'general' && (
        <div className={`${card} p-5 grid sm:grid-cols-2 gap-4`}>
          <label className={label}>{t('demo.store_name')}<input className={input} value={form.store.name || ''} onChange={(e) => S('store', 'name', e.target.value)} /></label>
          <label className={label}>{t('demo.subdomain')}<input className={input} dir="ltr" value={form.store.subdomain || ''} onChange={(e) => S('store', 'subdomain', e.target.value.toLowerCase())} /></label>
          <label className={label}>{t('demo.language')}
            <select className={input} value={form.store.language || 'ar'} onChange={(e) => S('store', 'language', e.target.value)}>{STORE_LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className={label}>{t('demo.theme')}
            <select className={input} value={form.themeId} onChange={(e) => setForm((f) => ({ ...f, themeId: e.target.value }))}>
              <option value="">{t('demo.theme_none')}</option>
              {themes.map((th) => <option key={th.id} value={th.id}>{th.name}</option>)}
            </select>
          </label>
          <p className="sm:col-span-2 text-xs text-gray-500">{t('demo.ed_active_hint')}</p>
        </div>
      )}

      {tab === 'identity' && (
        <div className={`${card} p-5 space-y-5`}>
          <div className="grid sm:grid-cols-2 gap-5">
            <ImageField storeId={id} label={t('demo.f_logo')} value={form.design.logoUrl} onChange={(v) => S('design', 'logoUrl', v)} />
            <ImageField storeId={id} label={t('demo.f_favicon')} value={form.design.faviconUrl} onChange={(v) => S('design', 'faviconUrl', v)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            <Toggle checked={form.design.showStoreName} onChange={(v) => S('design', 'showStoreName', v)}>{t('demo.f_show_name')}</Toggle>
            <Toggle checked={form.design.nameBeforeLogo} onChange={(v) => S('design', 'nameBeforeLogo', v)}>{t('demo.f_name_before')}</Toggle>
          </div>
          <ColorPickers value={form.design} onChange={(c) => setForm((f) => ({ ...f, design: { ...f.design, primaryColor: c.primaryColor, secondaryColor: c.secondaryColor } }))} themeSlug={themeSlug} />
        </div>
      )}

      {tab === 'hero' && (
        <div className="space-y-4">
          <div className={`${card} p-5 space-y-4`}>
            <p className="font-black text-sm">{t('demo.f_hero')}</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className={label}>{t('demo.f_hero_title')}<input className={input} dir="auto" value={form.hero.title || ''} onChange={(e) => S('hero', 'title', e.target.value)} /></label>
              <label className={label}>{t('demo.f_hero_sub')}<input className={input} dir="auto" value={form.hero.subtitle || ''} onChange={(e) => S('hero', 'subtitle', e.target.value)} /></label>
              <ImageField storeId={id} wide label={t('demo.f_hero_img')} value={form.hero.imageUrl} onChange={(v) => S('hero', 'imageUrl', v)} />
              <ImageField storeId={id} label={t('demo.f_hero_mobile')} value={form.hero.mobileImageUrl} onChange={(v) => S('hero', 'mobileImageUrl', v)} />
            </div>
          </div>
          <div className={`${card} p-5 space-y-4`}>
            <p className="font-black text-sm">{t('demo.f_topbar')}</p>
            <Toggle checked={form.topBar.enabled} onChange={(v) => S('topBar', 'enabled', v)}>{t('demo.f_topbar_on')}</Toggle>
            <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
              <label className={label}>{t('demo.f_topbar_text')}<input className={input} dir="auto" value={form.topBar.text || ''} onChange={(e) => S('topBar', 'text', e.target.value)} /></label>
              <label className={label}>{t('demo.color_primary')}<input type="color" className="h-11 w-16 rounded-xl border border-gray-200 bg-white p-1" value={form.topBar.color || '#4f46e5'} onChange={(e) => S('topBar', 'color', e.target.value)} /></label>
            </div>
          </div>
        </div>
      )}

      {tab === 'contact' && <div className={`${card} p-5`}><ContactFields value={form.contact} onChange={(c) => setForm((f) => ({ ...f, contact: c }))} /></div>}

      {tab === 'ordering' && (
        <div className={`${card} p-5 space-y-3`}>
          <Toggle checked={form.store.cart} onChange={(v) => S('store', 'cart', v)}>{t('demo.f_cart')}</Toggle>
          <Toggle checked={form.store.supportQty} onChange={(v) => S('store', 'supportQty', v)}>{t('demo.f_qty')}</Toggle>
          <Toggle checked={form.store.supportFreeShipping} onChange={(v) => S('store', 'supportFreeShipping', v)}>{t('demo.f_free_from')}</Toggle>
          {form.store.supportFreeShipping && (
            <label className={label}>{t('demo.f_free_min')}<input className={input} dir="ltr" inputMode="numeric" value={form.store.freeShippingMinAmount ?? ''} onChange={(e) => S('store', 'freeShippingMinAmount', e.target.value.replace(/[^\d]/g, ''))} /></label>
          )}
          <p className="text-xs text-gray-500">{t('demo.f_demo_shipping')}</p>
        </div>
      )}

      {tab === 'products' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-black">{t('demo.ed_products', { n: data.products.length, v: data.products.filter((p) => p.isActive).length })}</p>
            <div className="relative flex-1 min-w-[180px]"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-gray-400" /><input className={`${input} ps-8 bg-white`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('demo.search')} /></div>
            <button onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold"><Plus size={15} /> {t('demo.f_new_product')}</button>
          </div>
          <ul className="space-y-2">
            {list.map((p) => (
              <li key={p.id} className={`${card} p-3 flex items-center gap-3 ${p.isActive ? '' : 'bg-gray-50'}`}>
                {p.image ? <img src={p.image} alt="" loading="lazy" className="w-14 h-14 rounded-lg object-cover border shrink-0" /> : <span className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center shrink-0"><ImageOff size={18} className="text-gray-300" /></span>}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate" dir="auto">{p.name}</p>
                  <p className="text-xs text-gray-500" dir="auto">{p.price > 1 ? `${p.price.toLocaleString('en-US')} DA` : t('demo.f_no_price')} · {p.isActive ? t('demo.ed_shown') : t('demo.ed_hidden')} · {data.categories.find((c) => c.id === p.categoryId)?.name || t('demo.f_no_category')}</p>
                </div>
                {busy === p.id && <Loader2 size={15} className="animate-spin text-gray-400" />}
                <button onClick={() => setEditing(p.id)} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold">{t('demo.edit')}</button>
                <button onClick={() => toggleProduct(p)} title={p.isActive ? t('demo.ed_hide') : t('demo.ed_show')} className="p-2 rounded-lg border bg-white">{p.isActive ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                <button onClick={() => removeProduct(p)} title={t('demo.delete')} className="p-2 rounded-lg border bg-white text-red-600"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'categories' && (
        <div className={`${card} p-5 space-y-3`}>
          <div className="flex gap-2">
            <input className={input} value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder={t('demo.f_cat_name')} onKeyDown={(e) => e.key === 'Enter' && addCat()} />
            <button onClick={addCat} disabled={!newCat.trim() || busy === 'cat'} className="shrink-0 inline-flex items-center gap-1.5 px-4 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50"><Plus size={15} /> {t('demo.f_add')}</button>
          </div>
          {!data.categories.length ? <p className="text-sm text-gray-400">{t('demo.f_no_cats')}</p> : (
            <ul className="divide-y">
              {data.categories.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2.5">
                  <span className="flex-1 font-bold text-sm" dir="auto">{c.name}</span>
                  <span className="text-xs text-gray-400">{t('demo.f_cat_count', { n: data.products.filter((p) => p.categoryId === c.id).length })}</span>
                  {busy === c.id && <Loader2 size={14} className="animate-spin text-gray-400" />}
                  <button onClick={() => renameCat(c)} className="px-3 py-1.5 rounded-lg border text-xs font-bold">{t('demo.f_rename')}</button>
                  <button onClick={() => removeCat(c)} className="p-1.5 rounded-lg border text-red-600"><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {storeSections && (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-6 z-40 flex items-center gap-3 p-3 rounded-2xl bg-white border shadow-xl">
          <p className="text-xs font-bold text-gray-500">{dirty ? t('demo.f_unsaved') : t('demo.f_all_saved')}</p>
          <button onClick={saveAll} disabled={!dirty || busy === 'save'} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-black disabled:opacity-40">
            {busy === 'save' ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {t('demo.ed_save')}
          </button>
        </div>
      )}

      {editing && (
        <ProductEditor storeId={id} productId={editing} categories={data.categories} onClose={() => setEditing(null)}
          onSaved={(saved) => { load(); if (editing === 'new' && saved?.id) setEditing(saved.id); }} />
      )}
    </div>
  );
}
