import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, FileUp, Link2, Loader2, MapPin, MessageCircle, Pencil, Phone, Search, Send, Star, Store, Trash2, Upload, X } from 'lucide-react';
import { api, card, input, errText } from '../demo-stores/shared';

const STATUSES = ['new', 'check_instagram', 'demo_created', 'sent', 'replied', 'subscribed', 'rejected'];
const STATUS_STYLE = {
  new: 'bg-blue-50 text-blue-700',
  check_instagram: 'bg-purple-50 text-purple-700',
  demo_created: 'bg-amber-50 text-amber-700',
  sent: 'bg-sky-50 text-sky-700',
  replied: 'bg-emerald-50 text-emerald-700',
  subscribed: 'bg-green-100 text-green-800',
  rejected: 'bg-gray-100 text-gray-500',
};

/** استيراد ملف التنقيب (CSV كما يصدّره Claude) */
function Importer({ onDone }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const file = useRef(null);

  const send = async (csv) => {
    setBusy(true); setErr(''); setRes(null);
    try {
      const r = await api.post('/admin/prospects/import-csv', { csv });
      setRes(r.data); setText(''); onDone();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const pick = (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (f) f.text().then(send).catch(() => setErr(t('prospects.err_file')));
  };

  return (
    <div className={`${card} p-4 space-y-3`}>
      <p className="text-sm font-black">{t('prospects.import_title')}</p>
      <p className="text-xs text-gray-500">{t('prospects.import_hint')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-black disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />} {t('prospects.open_csv')}
        </button>
        <input ref={file} type="file" accept=".csv,text/csv" className="hidden" onChange={pick} />
      </div>
      <textarea className={`${input} h-28 font-mono text-xs`} dir="auto" placeholder={t('prospects.paste_ph')} value={text} onChange={(e) => setText(e.target.value)} />
      {text.trim() && (
        <button type="button" disabled={busy} onClick={() => send(text)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-black disabled:opacity-50">
          <Upload size={15} /> {t('prospects.import_btn')}
        </button>
      )}
      {err && <p role="status" className="text-sm font-bold text-red-600">{err}</p>}
      {res && (
        <div role="status" className="text-sm font-bold text-emerald-700 space-y-1">
          <p>{t('prospects.import_done', { added: res.added, updated: res.updated })}{res.linked ? ` — ${t('prospects.linked', { n: res.linked })}` : ''}</p>
          {res.skipped?.length > 0 && <p className="text-amber-700">{t('prospects.skipped', { n: res.skipped.length })}: {res.skipped.map((s) => `#${s.row} ${s.reason}`).join('، ')}</p>}
        </div>
      )}
    </div>
  );
}

function Stars({ n }) {
  if (!n) return null;
  return (
    <span className="inline-flex" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={12} className={i <= n ? 'fill-amber-400 text-amber-400' : 'text-gray-200'} />)}
    </span>
  );
}

function Row({ p, onChange, onRemove }) {
  const { t, i18n } = useTranslation();
  const [showMsg, setShowMsg] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState(p.adminNote || '');
  const [storeUrl, setStoreUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setNote(p.adminNote || ''); }, [p.adminNote]);

  const patch = async (body) => {
    setBusy(true); setErr('');
    try { onChange((await api.patch(`/admin/prospects/${p.id}`, body)).data); } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(p.message || ''); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { setErr(t('prospects.err_copy')); }
  };
  const date = (d) => (d ? new Date(d).toLocaleDateString(i18n.language) : '');

  return (
    <li className={`${card} p-4 space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-black truncate" dir="auto">{p.name}</p>
          <p className="text-xs text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-1">
            {p.city && <span className="inline-flex items-center gap-1"><MapPin size={12} /> {p.city}</span>}
            <Stars n={p.rating} />
            <span>{t(`prospects.src_${p.sourceType}`)}</span>
            {p.phone && <a href={`tel:${p.phone}`} dir="ltr" className="inline-flex items-center gap-1 font-bold text-gray-700"><Phone size={12} /> {p.phone}</a>}
            {!p.phone && p.channel && <span>{p.channel}</span>}
          </p>
        </div>
        <select aria-label={t('prospects.status')} value={p.status} disabled={busy} onChange={(e) => patch({ status: e.target.value })}
          className={`text-xs font-black rounded-lg px-2 py-1.5 border-0 ${STATUS_STYLE[p.status] || ''}`}>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`prospects.st_${s}`)}</option>)}
        </select>
      </div>

      {p.notes && <p className="text-xs text-gray-600 bg-gray-50 rounded-xl px-3 py-2" dir="auto">{p.notes}</p>}

      {/* المتجر التجريبي */}
      {p.demo ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`font-black ${p.demo.claimed ? 'text-green-700' : 'text-amber-700'}`}>{p.demo.claimed ? t('prospects.demo_claimed') : t('prospects.demo_ready', { date: date(p.demo.expiresAt) })}</span>
          <a href={p.demo.url} target="_blank" rel="noreferrer" dir="ltr" className="inline-flex items-center gap-1 font-bold text-blue-700"><ExternalLink size={12} /> {p.demo.url.replace('https://', '')}</a>
          {!p.demo.claimed && <Link to={`/demo-stores/${p.demo.id}`} className="inline-flex items-center gap-1 font-bold text-gray-700"><Pencil size={12} /> {t('prospects.demo_edit')}</Link>}
        </div>
      ) : p.canCreateDemo ? (
        <div className="flex flex-wrap items-center gap-2">
          <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500 text-white text-xs font-black"><Store size={14} /> {t('prospects.create_demo')}</a>
          <span className="text-[11px] text-gray-500">{t('prospects.create_demo_hint')}</span>
        </div>
      ) : p.needsStoreLink ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-amber-700">{t('prospects.needs_store_link')}</span>
          <input className={`${input} max-w-sm py-1.5 text-xs`} dir="ltr" placeholder="https://www.ouedkniss.com/store/…" value={storeUrl} onChange={(e) => setStoreUrl(e.target.value)} />
          <button type="button" disabled={busy || !storeUrl.trim()} onClick={() => patch({ url: storeUrl.trim() })} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-black disabled:opacity-40"><Link2 size={13} /> {t('prospects.save_link')}</button>
        </div>
      ) : null}

      {/* الرسالة والإرسال اليدوي */}
      <div className="flex flex-wrap items-center gap-2">
        {p.message && (
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-black">
            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />} {copied ? t('prospects.copied') : t('prospects.copy_msg')}
          </button>
        )}
        {p.whatsapp && (
          <a href={p.whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black"><MessageCircle size={14} /> {t('prospects.whatsapp')}</a>
        )}
        {p.url && (
          <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-black"><ExternalLink size={14} /> {t(`prospects.open_${p.sourceType === 'google_maps' ? 'maps' : 'link'}`)}</a>
        )}
        {['new', 'check_instagram', 'demo_created'].includes(p.status) && (
          <button type="button" disabled={busy} onClick={() => patch({ status: 'sent' })} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-black disabled:opacity-50"><Send size={14} /> {t('prospects.mark_sent')}</button>
        )}
        {p.message && <button type="button" onClick={() => setShowMsg((v) => !v)} className="text-xs font-bold text-gray-500 underline">{showMsg ? t('prospects.hide_msg') : t('prospects.show_msg')}</button>}
        <button type="button" onClick={() => onRemove(p)} title={t('prospects.remove')} aria-label={t('prospects.remove')} className="ms-auto p-2 rounded-lg text-gray-400 hover:text-red-600"><Trash2 size={15} /></button>
      </div>
      {showMsg && <p className="text-sm bg-blue-50/50 rounded-xl px-3 py-2 whitespace-pre-wrap" dir="auto">{p.message}</p>}

      <textarea className={`${input} h-14 text-xs`} dir="auto" placeholder={t('prospects.note_ph')} value={note}
        onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== (p.adminNote || '')) patch({ adminNote: note }); }} />
      {p.contactedAt && <p className="text-[11px] text-gray-400">{t('prospects.contacted_at', { date: date(p.contactedAt) })}</p>}
      {err && <p role="status" className="text-xs font-bold text-red-600">{err}</p>}
    </li>
  );
}

export default function ProspectsPage() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    const params = {};
    if (status) params.status = status;
    if (q.trim()) params.q = q.trim();
    if (city.trim()) params.city = city.trim();
    return api.get('/admin/prospects', { params }).then((r) => setData(r.data)).catch((e) => { setData({ items: [], counts: {} }); setMsg(errText(e)); });
  }, [status, q, city]);
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);

  const replace = (row) => setData((d) => ({ ...d, items: d.items.map((x) => (x.id === row.id ? row : x)) }));
  const remove = async (p) => {
    if (!window.confirm(t('prospects.remove_confirm', { name: p.name }))) return;
    try { await api.delete(`/admin/prospects/${p.id}`); load(); } catch (e) { setMsg(errText(e)); }
  };
  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black">{t('prospects.title')}</h1>
          <p className="text-sm text-gray-500">{t('prospects.subtitle')}</p>
        </div>
        <button type="button" onClick={() => setImporting((v) => !v)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-black">
          {importing ? <X size={16} /> : <Upload size={16} />} {importing ? t('prospects.close') : t('prospects.import')}
        </button>
      </div>

      {importing && <Importer onDone={load} />}

      <div className="flex flex-wrap gap-1.5">
        {[['', total], ...STATUSES.map((s) => [s, counts[s] || 0])].map(([s, n]) => (
          <button key={s || 'all'} type="button" onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-black border ${status === s ? 'bg-gray-900 text-white border-gray-900' : 'bg-white border-gray-200 text-gray-600'}`}>
            {s ? t(`prospects.st_${s}`) : t('prospects.all')} <span className="opacity-60">{n}</span>
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-2">
        <label className="relative">
          <Search size={15} className="absolute top-3 start-3 text-gray-400" />
          <input className={`${input} ps-9`} placeholder={t('prospects.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <input className={input} placeholder={t('prospects.city')} value={city} onChange={(e) => setCity(e.target.value)} />
      </div>

      {msg && <p role="status" className="text-sm font-bold text-red-600">{msg}</p>}
      {!data ? (
        <p className="text-sm text-gray-500 inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> {t('prospects.loading')}</p>
      ) : data.items.length === 0 ? (
        <p className={`${card} p-6 text-center text-sm text-gray-500`}>{total ? t('prospects.no_match') : t('prospects.empty')}</p>
      ) : (
        <ul className="space-y-3">{data.items.map((p) => <Row key={p.id} p={p} onChange={replace} onRemove={remove} />)}</ul>
      )}
    </div>
  );
}
