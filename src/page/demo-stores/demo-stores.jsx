import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Bookmark, CheckCircle2, Clock, ExternalLink, Eye, EyeOff, FileUp, ImageOff, Loader2, Mail, Pencil, Power, RefreshCcw, Save, Search, Store, Trash2, Upload, X } from 'lucide-react';
import { MSG, OK_ORIGIN, bestFirst, bookmarkletCode, parseOuedkniss, toCreateBody } from '../../lib/ouedkniss';
import { clearDraft, loadDraft, saveDraft } from '../../lib/draft-store';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { 'Content-Type': 'application/json' } });
const card = 'bg-white border border-gray-200 rounded-2xl';
const input = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500';
const PLAN_LIMIT = 20; // خطة E com: 20 منتجاً — أكثر من ذلك تطفئه حدود الخطة عند التاجر بعد النقل
const errText = (e) => { const m = e?.response?.data?.message; return Array.isArray(m) ? m.join(' — ') : m || e?.message; };

/** زر المفضّلة: React يمنع href يبدأ بـ javascript: — نضعه مباشرة في الـ DOM */
function BookmarkletLink({ label }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.setAttribute('href', bookmarkletCode(window.location.origin)); }, []);
  return (
    <a ref={ref} onClick={(e) => e.preventDefault()} draggable
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-black cursor-grab select-none">
      <Bookmark size={16} /> {label}
    </a>
  );
}

// الثيمات التي تقرأ لون المتجر (البقية ألوانها داخلها) — الألوان تُحفظ دائماً وتظهر متى استُعمل ثيم منها
const COLOR_THEMES = ['ecom-color-showcase-theme', 'ecom-swift-simple-ecommerce-theme', 'ecommerce-eshop-pro-theme'];
// لغة المتجر (نصوص الثيم وصفحة التأكيد ورسائل SMS) — أسماء اللغات بلغتها
const STORE_LANGS = [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']];
const SWATCHES = ['#4f46e5', '#2563eb', '#0891b2', '#059669', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#7c3aed', '#111827', '#8b5e34'];

/** لونا المتجر (رئيسي وثانوي): ألوان جاهزة + اختيار حر */
function ColorPickers({ value, onChange, themeSlug }) {
  const { t } = useTranslation();
  const used = COLOR_THEMES.includes(themeSlug);
  const row = (key, label) => (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-gray-500">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {SWATCHES.map((c) => (
          <button key={c} type="button" onClick={() => onChange({ ...value, [key]: c })} aria-label={c} title={c}
            className={`w-7 h-7 rounded-lg border-2 ${value[key] === c ? 'border-gray-900 scale-110' : 'border-white shadow'}`} style={{ background: c }} />
        ))}
        <label className="relative w-7 h-7 rounded-lg border-2 border-dashed border-gray-300 overflow-hidden cursor-pointer" title={t('demo.color_custom')}>
          <input type="color" value={value[key] || '#000000'} onChange={(e) => onChange({ ...value, [key]: e.target.value })} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          <span className="absolute inset-1 rounded" style={{ background: value[key] }} />
        </label>
        <code className="text-[11px] text-gray-500" dir="ltr">{value[key]}</code>
      </div>
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        {row('primaryColor', t('demo.color_primary'))}
        {row('secondaryColor', t('demo.color_secondary'))}
      </div>
      <p className={`text-xs font-bold ${used ? 'text-emerald-700' : 'text-gray-500'}`}>{used ? t('demo.color_used') : t('demo.color_fixed')}</p>
    </div>
  );
}

const CONTACT_FIELDS = [['phone', 'tel'], ['whatsapp', 'tel'], ['email', 'email'], ['wilaya', 'text'], ['address', 'text']];
/** معلومات الاتصال (من وادكنيس، قابلة للتعديل) — تظهر في تذييل المتجر وصفحة التأكيد */
function ContactFields({ value, onChange }) {
  const { t } = useTranslation();
  const v = value || {};
  return (
    <div className="space-y-2">
      <p className="text-xs font-black text-gray-700">{t('demo.contact')}</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {CONTACT_FIELDS.map(([k, type]) => (
          <label key={k} className={`text-[11px] font-bold text-gray-500 space-y-1 ${k === 'address' ? 'sm:col-span-2' : ''}`}>{t(`demo.c_${k}`)}
            <input className={input} type={type} dir={type === 'text' ? 'auto' : 'ltr'} value={v[k] || ''} onChange={(e) => onChange({ ...v, [k]: e.target.value })} />
          </label>
        ))}
      </div>
    </div>
  );
}

function Importer({ onSaved }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [edits, setEdits] = useState({});
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [themes, setThemes] = useState([]);
  const [form, setForm] = useState({ name: '', subdomain: '', themeId: '', email: '', language: 'ar', primaryColor: '#4f46e5', secondaryColor: '#f59e0b' });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(null); // { page, last, count } من صفحة وادكنيس
  const [restored, setRestored] = useState(null); // وقت النسخة المستعادة (بلا إعادة جلب)
  const ready = useRef(false);
  const waiting = new URLSearchParams(window.location.search).get('from') === 'ouedkniss' && !data;

  // نسخة محفوظة من آخر جلب ← تُستعاد عند فتح الصفحة (إلا إن وصلت بيانات جديدة من وادكنيس)
  useEffect(() => {
    loadDraft().then((d) => {
      if (d?.data && !ready.current) {
        setData(d.data); setPicked(new Set(d.picked || [])); setEdits(d.edits || {});
        setForm((f) => ({ ...f, ...(d.form || {}) })); setRestored(d.savedAt || Date.now());
      }
      ready.current = true;
    });
  }, []);
  // كل تغيير يُحفظ (بعد الاستعادة، وما دامت النتيجة لم تُحفظ بعد)
  useEffect(() => {
    if (!ready.current || result) return;
    if (data) saveDraft({ data, picked: [...picked], edits, form });
  }, [data, picked, edits, form, result]);
  const discard = () => { clearDraft(); setData(null); setRestored(null); };

  const load = (payload) => {
    ready.current = true;
    setRestored(null);
    const parsed = parseOuedkniss(payload);
    if (!parsed.products.length) { setError(t('demo.err_empty')); return; }
    setData(parsed);
    setPicked(bestFirst(parsed.products, PLAN_LIMIT));
    setForm((f) => ({ ...f, name: parsed.store.name.replace(/_/g, ' ').trim(), contact: parsed.contact }));
    setResult(null); setError(''); setEdits({});
  };

  // البيانات من زر المفضّلة (نافذة وادكنيس) — نقبل فقط من وادكنيس، ونؤكد الاستلام
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== OK_ORIGIN) return;
      if (e.data?.type === `${MSG}-progress`) { setProgress({ page: Number(e.data.page) || 0, last: Number(e.data.last) || 1, count: Number(e.data.count) || 0 }); return; }
      if (e.data?.type === `${MSG}-error`) { setError(`${t('demo.err_fetch')} ${String(e.data.message || '').slice(0, 200)}`); setProgress(null); return; }
      if (e.data?.type !== MSG) return;
      e.source?.postMessage({ type: `${MSG}-ack` }, e.origin);
      load(e.data);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { api.get('/admin/demo-stores/themes').then((r) => setThemes(r.data || [])).catch(() => setThemes([])); }, []);

  const openFile = async (file) => {
    try { load(JSON.parse(await file.text())); } catch { setError(t('demo.err_file')); }
  };

  const shown = useMemo(() => {
    if (!data) return [];
    const s = q.trim().toLowerCase();
    return data.products.filter((p) => (filter === 'price' ? p.hasRealPrice : filter === 'images' ? p.images.length > 0 : filter === 'picked' ? picked.has(p.id) : true)
      && (!s || p.title.toLowerCase().includes(s)));
  }, [data, filter, q, picked]);

  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const priceOf = (p) => (edits[p.id]?.price !== undefined ? edits[p.id].price : p.hasRealPrice ? String(p.price) : '');
  const selected = data ? data.products.filter((p) => picked.has(p.id)) : [];
  const noPrice = selected.filter((p) => !(Number(priceOf(p)) > 1)).length;

  const save = async () => {
    setSaving(true); setError('');
    try {
      const r = await api.post('/admin/demo-stores', toCreateBody(data, selected, edits, form), { timeout: 10 * 60_000 });
      setResult(r.data); clearDraft(); onSaved?.();
    } catch (e) { setError(errText(e)); } finally { setSaving(false); }
  };

  if (result) {
    return (
      <div className={`${card} p-6 space-y-3`}>
        <p className="flex items-center gap-2 font-black text-emerald-700"><CheckCircle2 size={20} /> {t('demo.saved', { n: result.products })}</p>
        {result.hidden > 0 && <p className="text-sm text-amber-700">{t('demo.saved_hidden', { n: result.hidden })}</p>}
        {result.failed?.length > 0 && <p className="text-sm text-red-600">{t('demo.saved_failed', { n: result.failed.length })}</p>}
        {result.transferred && <p className="text-sm text-blue-700">{t('demo.transferred')}</p>}
        <div className="flex flex-wrap gap-2">
          <a href={result.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold"><ExternalLink size={15} /> {result.url.replace('https://', '')}</a>
          <button onClick={() => { setData(null); setResult(null); }} className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-bold">{t('demo.another')}</button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${card} p-6 space-y-5`}>
        {waiting && !error && (
          <div className="space-y-2" role="status">
            <p className="flex items-center gap-2 text-sm font-bold text-blue-700"><Loader2 size={16} className="animate-spin" />
              {progress ? t('demo.progress', { page: progress.page, last: progress.last, count: progress.count }) : t('demo.waiting')}
            </p>
            <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden" aria-hidden="true">
              <div className={`h-full rounded-full bg-blue-600 transition-all duration-500 ${progress ? '' : 'w-1/4 animate-pulse'}`} style={progress ? { width: `${Math.max(4, Math.round((progress.page / progress.last) * 100))}%` } : undefined} />
            </div>
          </div>
        )}
        <ol className="space-y-3 text-sm text-gray-700 list-decimal ps-5">
          <li>{t('demo.step1')} <span className="inline-block align-middle ms-1"><BookmarkletLink label={t('demo.bookmark')} /></span></li>
          <li>{t('demo.step2')}</li>
          <li>{t('demo.step3')}</li>
        </ol>
        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-gray-300 text-sm font-bold text-gray-600 cursor-pointer hover:bg-gray-50">
          <FileUp size={16} /> {t('demo.open_file')}
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && openFile(e.target.files[0])} />
        </label>
        {error && <p className="text-sm text-red-600 font-bold">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {restored && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-blue-50 text-blue-800 text-sm font-bold">
          <RefreshCcw size={15} /> {t('demo.restored', { time: new Date(restored).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}
          <button onClick={() => window.confirm(t('demo.discard_confirm')) && discard()} className="ms-auto px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs">{t('demo.discard')}</button>
        </div>
      )}
      <div className={`${card} p-5 grid md:grid-cols-[auto_1fr] gap-5 items-start`}>
        <div className="flex items-center gap-3">
          {data.store.logo ? <img src={data.store.logo} referrerPolicy="no-referrer" alt="" className="w-16 h-16 rounded-xl object-cover border" /> : <span className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center"><Store size={22} className="text-gray-400" /></span>}
          <div>
            <p className="font-black">{data.store.name}</p>
            <p className="text-xs text-gray-500">{t('demo.found', { n: data.products.length, real: data.products.filter((p) => p.hasRealPrice).length })}</p>
            {data.url && <a href={data.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 inline-flex items-center gap-1"><ExternalLink size={11} /> Ouedkniss</a>}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.store_name')}<input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.subdomain')}<input className={input} dir="ltr" placeholder="auto" value={form.subdomain} onChange={(e) => setForm({ ...form, subdomain: e.target.value })} /></label>
          <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.theme')}
            <select className={input} value={form.themeId} onChange={(e) => setForm({ ...form, themeId: e.target.value })}>
              <option value="">{t('demo.theme_none')}</option>
              {themes.map((th) => <option key={th.id} value={th.id}>{th.name}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.email')}<input className={input} dir="ltr" type="email" placeholder="merchant@mail.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.language')}
            <select className={input} value={form.language || 'ar'} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              {STORE_LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <div className="sm:col-span-2 pt-1">
            <ContactFields value={form.contact} onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
          </div>
          <div className="sm:col-span-2 pt-1">
            <ColorPickers value={form} onChange={(c) => setForm((f) => ({ ...f, primaryColor: c.primaryColor, secondaryColor: c.secondaryColor }))} themeSlug={themes.find((th) => th.id === form.themeId)?.slug} />
          </div>
        </div>
      </div>

      <div className={`${card} p-4 flex flex-wrap items-center gap-2`}>
        {['all', 'price', 'images', 'picked'].map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${filter === k ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}>{t(`demo.f_${k}`)}</button>
        ))}
        <div className="relative flex-1 min-w-[160px]"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-gray-400" /><input className={`${input} ps-8`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('demo.search')} /></div>
        <button onClick={() => setPicked((s) => new Set([...s, ...shown.map((p) => p.id)]))} className="px-3 py-1.5 rounded-lg text-xs font-bold border">{t('demo.pick_shown')}</button>
        <button onClick={() => setPicked(new Set())} className="px-3 py-1.5 rounded-lg text-xs font-bold border">{t('demo.pick_none')}</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {shown.map((p) => {
          const on = picked.has(p.id);
          return (
            <div key={p.id} className={`${card} overflow-hidden ${on ? 'ring-2 ring-blue-500' : 'opacity-75'}`}>
              <button type="button" onClick={() => toggle(p.id)} className="relative block w-full aspect-square bg-gray-100">
                {p.images[0] ? <img src={p.images[0]} referrerPolicy="no-referrer" alt="" loading="lazy" className="w-full h-full object-cover" /> : <ImageOff className="m-auto text-gray-300" />}
                <span className={`absolute top-2 start-2 w-6 h-6 rounded-md border-2 flex items-center justify-center ${on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-300'}`}>{on && <CheckCircle2 size={14} />}</span>
                <span className="absolute bottom-2 end-2 px-1.5 rounded bg-black/60 text-white text-[10px] font-bold">{p.images.length}</span>
              </button>
              <div className="p-2.5 space-y-1.5">
                <p className="text-xs font-bold line-clamp-2 min-h-[2rem]" dir="auto">{p.title}</p>
                <input className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-xs" dir="ltr" inputMode="numeric" placeholder={t('demo.price_ph')}
                  value={priceOf(p)} onChange={(e) => setEdits((x) => ({ ...x, [p.id]: { ...x[p.id], price: e.target.value.replace(/[^\d]/g, '') } }))} />
              </div>
            </div>
          );
        })}
      </div>

      <div className={`${card} p-4 sticky bottom-3 flex flex-wrap items-center gap-3 shadow-lg`}>
        <p className="text-sm font-black">{t('demo.selected', { n: selected.length })}</p>
        {selected.length > PLAN_LIMIT && <p className="flex items-center gap-1 text-xs font-bold text-amber-700"><AlertTriangle size={14} /> {t('demo.over_limit', { n: PLAN_LIMIT })}</p>}
        {noPrice > 0 && <p className="text-xs text-gray-500">{t('demo.no_price', { n: noPrice })}</p>}
        {error && <p className="text-xs font-bold text-red-600">{error}</p>}
        <div className="ms-auto flex gap-2">
          <button onClick={() => window.confirm(t('demo.discard_confirm')) && discard()} title={t('demo.discard')} className="px-4 py-2.5 rounded-xl border text-sm font-bold"><X size={15} /></button>
          <button disabled={saving || !selected.length || !form.name.trim()} onClick={save} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-black disabled:opacity-50">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {saving ? t('demo.saving') : t('demo.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** محرر المتجر التجريبي داخل الأدمن (لا دخول لحساب المنصة من أي تطبيق — للحماية) */
function DemoEditor({ id, onClose, onChanged }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [themes, setThemes] = useState([]);
  const [store, setStore] = useState({ name: '', themeId: '', language: 'ar', primaryColor: '#4f46e5', secondaryColor: '#f59e0b' });
  const [rows, setRows] = useState({}); // تعديلات غير محفوظة لكل منتج
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);
  const [q, setQ] = useState('');

  // الصفحة خلف النافذة لا تتمرر
  useEffect(() => { const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prev; }; }, []);

  const load = async () => {
    const r = await api.get(`/admin/demo-stores/${id}`);
    setData(r.data);
    setStore({ name: r.data.store.name, themeId: r.data.store.themeId || '', language: r.data.store.language || 'ar', contact: r.data.store.contact || {}, primaryColor: r.data.store.primaryColor || '#4f46e5', secondaryColor: r.data.store.secondaryColor || '#f59e0b' });
    setRows({});
  };
  useEffect(() => {
    load().catch((e) => setMsg({ err: true, text: errText(e) }));
    api.get('/admin/demo-stores/themes').then((r) => setThemes(r.data || [])).catch(() => setThemes([]));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn, okText) => {
    setBusy(key); setMsg(null);
    try { await fn(); setMsg({ err: false, text: okText || t('demo.ed_saved') }); onChanged?.(); } catch (e) { setMsg({ err: true, text: errText(e) }); } finally { setBusy(null); }
  };
  const setActive = (on) => run('active', async () => { const r = await api.patch(`/admin/demo-stores/${id}`, { isActive: on }); setData(r.data); }, on ? t('demo.ed_activated') : t('demo.ed_deactivated'));
  const saveStore = () => run('store', async () => { const r = await api.patch(`/admin/demo-stores/${id}`, { name: store.name, themeId: store.themeId || null, language: store.language, contact: store.contact, primaryColor: store.primaryColor, secondaryColor: store.secondaryColor }); setData(r.data); });
  const edit = (p, k, v) => setRows((x) => ({ ...x, [p.id]: { ...x[p.id], [k]: v } }));
  const val = (p, k) => (rows[p.id]?.[k] !== undefined ? rows[p.id][k] : p[k] ?? '');
  const dirty = (p) => !!rows[p.id] && Object.keys(rows[p.id]).length > 0;
  const patchLocal = (pid, patch) => setData((d) => ({ ...d, products: d.products.map((x) => (x.id === pid ? { ...x, ...patch } : x)) }));
  const saveProduct = (p) => run(p.id, async () => {
    const body = { ...rows[p.id] };
    if (body.price !== undefined) body.price = Number(body.price) || 0;
    const r = await api.patch(`/admin/demo-stores/${id}/products/${p.id}`, body);
    const { ok, ...patch } = r.data; // eslint-disable-line no-unused-vars
    patchLocal(p.id, patch);
    setRows((x) => { const n = { ...x }; delete n[p.id]; return n; });
  });
  const toggle = (p) => run(p.id, async () => {
    const r = await api.patch(`/admin/demo-stores/${id}/products/${p.id}`, { isActive: !p.isActive, ...(rows[p.id]?.price !== undefined ? { price: Number(rows[p.id].price) || 0 } : {}) });
    const { ok, ...patch } = r.data; // eslint-disable-line no-unused-vars
    patchLocal(p.id, patch);
  });
  const remove = (p) => window.confirm(t('demo.ed_delete_confirm', { name: p.name })) && run(p.id, async () => {
    await api.delete(`/admin/demo-stores/${id}/products/${p.id}`);
    setData((d) => ({ ...d, products: d.products.filter((x) => x.id !== p.id) }));
  });

  const list = data ? data.products.filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const visible = data ? data.products.filter((p) => p.isActive).length : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-center items-center p-3 sm:p-6" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {/* رأس ثابت، والمحتوى وحده يتمرر — لا يخرج شيء فوق الرأس */}
      <div role="dialog" aria-modal="true" className="w-full max-w-5xl max-h-full flex flex-col bg-gray-50 rounded-2xl shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 p-4 bg-white border-b">
          <div className="min-w-0">
            <p className="font-black truncate">{t('demo.ed_title')} — {data?.store.name || '…'}</p>
            {data && <a href={data.store.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 inline-flex items-center gap-1" dir="ltr"><ExternalLink size={11} /> {data.store.url.replace('https://', '')}</a>}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg border" aria-label="close"><X size={18} /></button>
        </div>
        {msg && <p role="status" className={`shrink-0 mx-4 mt-3 p-3 rounded-xl text-sm font-bold ${msg.err ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{msg.text}</p>}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {!data ? <div className="flex justify-center py-16"><Loader2 className="animate-spin text-gray-400" /></div> : (
          <div className="p-4 space-y-4">
            <div className={`${card} p-4 flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <p className="flex items-center gap-2 font-black text-sm">
                  <span className={`w-2.5 h-2.5 rounded-full ${data.store.isActive ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                  {data.store.isActive ? t('demo.ed_active') : t('demo.ed_inactive')}
                </p>
                <p className="text-xs text-gray-500 mt-1">{t('demo.ed_active_hint')}</p>
              </div>
              <button onClick={() => setActive(!data.store.isActive)} disabled={busy === 'active'}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 ${data.store.isActive ? 'border border-gray-300 text-gray-700' : 'bg-emerald-600 text-white'}`}>
                {busy === 'active' ? <Loader2 size={15} className="animate-spin" /> : <Power size={15} />} {data.store.isActive ? t('demo.ed_deactivate') : t('demo.ed_activate')}
              </button>
            </div>

            <div className={`${card} p-4 grid sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end`}>
              <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.store_name')}<input className={input} value={store.name} onChange={(e) => setStore({ ...store, name: e.target.value })} /></label>
              <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.theme')}
                <select className={input} value={store.themeId} onChange={(e) => setStore({ ...store, themeId: e.target.value })}>
                  <option value="">{t('demo.theme_none')}</option>
                  {themes.map((th) => <option key={th.id} value={th.id}>{th.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-gray-500 space-y-1">{t('demo.language')}
            <select className={input} value={store.language || 'ar'} onChange={(e) => setStore({ ...store, language: e.target.value })}>
              {STORE_LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
              <button onClick={saveStore} disabled={busy === 'store'} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">{busy === 'store' ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} {t('demo.ed_save')}</button>
              <div className="sm:col-span-4 pt-1">
                <ContactFields value={store.contact} onChange={(contact) => setStore((s) => ({ ...s, contact }))} />
              </div>
              <div className="sm:col-span-4 pt-1">
                <ColorPickers value={store} onChange={(c) => setStore((s) => ({ ...s, primaryColor: c.primaryColor, secondaryColor: c.secondaryColor }))} themeSlug={themes.find((th) => th.id === store.themeId)?.slug} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-black">{t('demo.ed_products', { n: data.products.length, v: visible })}</p>
              <div className="relative flex-1 min-w-[180px]"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-gray-400" /><input className={`${input} ps-8 bg-white`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('demo.search')} /></div>
            </div>

            <ul className="space-y-2">
              {list.map((p) => (
                <li key={p.id} className={`${card} p-3 grid grid-cols-[56px_1fr] sm:grid-cols-[56px_1fr_110px_110px_auto] gap-3 items-center ${p.isActive ? '' : 'bg-gray-50'}`}>
                  {p.image ? <img src={p.image} alt="" loading="lazy" className="w-14 h-14 rounded-lg object-cover border" /> : <span className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center"><ImageOff size={18} className="text-gray-300" /></span>}
                  <div className="min-w-0 space-y-1">
                    <input className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-sm font-bold" dir="auto" value={val(p, 'name')} onChange={(e) => edit(p, 'name', e.target.value)} />
                    <p className="text-[11px] text-gray-400">{p.isActive ? t('demo.ed_shown') : t('demo.ed_hidden')} · {t('demo.ed_images', { n: p.images })}</p>
                  </div>
                  <label className="text-[11px] font-bold text-gray-500 space-y-1 col-span-1">{t('demo.price_ph')}
                    <input className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-sm" dir="ltr" inputMode="numeric" value={val(p, 'price') || ''} onChange={(e) => edit(p, 'price', e.target.value.replace(/[^\d]/g, ''))} />
                  </label>
                  <label className="text-[11px] font-bold text-gray-500 space-y-1">{t('demo.ed_old_price')}
                    <input className="w-full px-2 py-1.5 rounded-lg border border-gray-200 text-sm" dir="ltr" inputMode="numeric" value={val(p, 'priceOriginal') || ''} onChange={(e) => edit(p, 'priceOriginal', e.target.value.replace(/[^\d]/g, ''))} />
                  </label>
                  <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1.5">
                    {busy === p.id && <Loader2 size={15} className="animate-spin text-gray-400" />}
                    <button onClick={() => saveProduct(p)} disabled={!dirty(p) || busy === p.id} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold disabled:opacity-40">{t('demo.ed_save')}</button>
                    <button onClick={() => toggle(p)} disabled={busy === p.id} title={p.isActive ? t('demo.ed_hide') : t('demo.ed_show')} className="p-2 rounded-lg border hover:bg-gray-50">{p.isActive ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                    <button onClick={() => remove(p)} disabled={busy === p.id} title={t('demo.delete')} className="p-2 rounded-lg border text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

function DemoList({ reloadKey }) {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState(null);
  const load = () => api.get('/admin/demo-stores').then((r) => setRows(r.data || [])).catch((e) => { setRows([]); setMsg(errText(e)); });
  useEffect(() => { load(); }, [reloadKey]);
  const act = async (id, fn) => { setBusy(id); setMsg(''); try { await fn(); await load(); } catch (e) { setMsg(errText(e)); } finally { setBusy(null); } };
  const date = (d) => (d ? new Date(d).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }) : '—');
  const badge = { demo: 'bg-gray-100 text-gray-700', waiting: 'bg-amber-50 text-amber-700', claimed: 'bg-emerald-50 text-emerald-700' };

  if (!rows) return <div className="flex justify-center py-8"><Loader2 className="animate-spin text-gray-400" /></div>;
  return (
    <div className={`${card} overflow-x-auto`}>
      {msg && <p className="p-3 text-sm text-red-600 font-bold">{msg}</p>}
      {!rows.length ? <p className="p-6 text-center text-sm text-gray-400">{t('demo.list_empty')}</p> : (
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-gray-500 text-start border-b">{['store', 'status', 'email', 'expires', 'products', ''].map((h) => <th key={h} className="p-3 text-start font-bold">{h && t(`demo.h_${h}`)}</th>)}</tr></thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3"><a href={r.url} target="_blank" rel="noreferrer" className="font-bold text-blue-700 inline-flex items-center gap-1">{r.name} <ExternalLink size={12} /></a><p className="text-[11px] text-gray-400" dir="ltr">{r.subdomain}</p></td>
                <td className="p-3"><span className={`px-2 py-1 rounded-lg text-xs font-bold ${badge[r.status]}`}>{t(`demo.st_${r.status}`)}</span></td>
                <td className="p-3 text-xs" dir="ltr">{r.status === 'claimed' ? r.ownerEmail : r.demoEmail || '—'}</td>
                <td className="p-3 text-xs">{r.status === 'claimed' ? date(r.demoClaimedAt) : <span className="inline-flex items-center gap-1"><Clock size={12} />{date(r.demoExpiresAt)}</span>}</td>
                <td className="p-3 text-xs">{r.products}</td>
                <td className="p-3">
                  {r.status !== 'claimed' && (
                    <div className="flex gap-1.5 justify-end">
                      {busy === r.id && <Loader2 size={16} className="animate-spin text-gray-400" />}
                      <button onClick={() => setEditing(r.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"><Pencil size={14} /> {t('demo.edit')}</button>
                      <button title={t('demo.set_email')} onClick={() => { const e = window.prompt(t('demo.set_email'), r.demoEmail || ''); if (e) act(r.id, () => api.put(`/admin/demo-stores/${r.id}/email`, { email: e })); }} className="p-2 rounded-lg border hover:bg-gray-50"><Mail size={15} /></button>
                      <button title={t('demo.extend')} onClick={() => act(r.id, () => api.post(`/admin/demo-stores/${r.id}/extend`, { days: 7 }))} className="p-2 rounded-lg border hover:bg-gray-50"><RefreshCcw size={15} /></button>
                      <button title={t('demo.delete')} onClick={() => window.confirm(t('demo.delete_confirm', { name: r.name })) && act(r.id, () => api.delete(`/admin/demo-stores/${r.id}`))} className="p-2 rounded-lg border text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editing && <DemoEditor id={editing} onClose={() => setEditing(null)} onChanged={load} />}
    </div>
  );
}

// المتاجر التجريبية: استيراد متجر من وادكنيس (يجلبه متصفح الأدمن) ← اختيار المنتجات ← متجر تجريبي ينتقل لصاحبه عند تسجيله
export default function DemoStoresPage() {
  const { t } = useTranslation();
  const [key, setKey] = useState(0);
  const [open, setOpen] = useState(new URLSearchParams(window.location.search).get('from') === 'ouedkniss');
  // نسخة محفوظة من جلب سابق ← نفتح الاستيراد مباشرة (تُستعاد بلا إعادة الجلب)
  useEffect(() => { loadDraft().then((d) => { if (d?.data) setOpen(true); }); }, []);
  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black">{t('demo.title')}</h1>
          <p className="text-sm text-gray-500">{t('demo.subtitle')}</p>
        </div>
        {!open && <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-black"><Upload size={16} /> {t('demo.import')}</button>}
      </div>
      {open && <Importer onSaved={() => setKey((k) => k + 1)} />}
      <DemoList reloadKey={key} />
    </div>
  );
}
