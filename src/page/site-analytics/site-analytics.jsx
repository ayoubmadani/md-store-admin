import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, BarChart3, Loader2, Radio, RefreshCcw, Save } from 'lucide-react';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { 'Content-Type': 'application/json' } });

// إحصائيات mdstore.top من Google Analytics: الزوار، المصادر، والتحويل من زائر إلى تاجر (تسجيل ← تجربة ← اشتراك)
const RANGES = ['7d', '28d', '90d'];
const card = 'bg-white border border-gray-200 rounded-2xl p-5';
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const pct = (n) => `${Math.round((Number(n) || 0) * 100)}%`;
const dur = (s) => { const v = Math.round(Number(s) || 0); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };

function Change({ value }) {
  if (value === null || value === undefined) return null;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return <span dir="ltr" className={`inline-flex items-center text-[11px] font-black ${up ? 'text-emerald-600' : 'text-red-500'}`}><Icon size={12} />{Math.abs(value)}%</span>;
}

function Bars({ rows, label, value }) {
  const top = Math.max(1, ...rows.map(value));
  if (!rows.length) return <p className="text-xs text-gray-400">—</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={i} className="space-y-1">
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-gray-700 truncate" dir="auto">{label(r)}</span>
            <b className="text-gray-900 shrink-0">{fmt(value(r))}</b>
          </div>
          <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full bg-blue-500" style={{ width: `${(value(r) / top) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

// ربط مباشر من الأدمن: زر Google ← اختيار خاصية GA4 للموقع من القائمة
function Setup({ initial, onSaved }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [properties, setProperties] = useState(null);
  const [propertyId, setPropertyId] = useState(initial?.propertyId || '');
  const connected = !!initial?.email && initial?.reason !== 'not_connected';

  useEffect(() => {
    if (!connected) return;
    api.get('/admin/google-analytics/properties')
      .then(({ data }) => setProperties(data))
      .catch((err) => { setProperties([]); setError(err.response?.data?.message || err.message); });
  }, [connected]);

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      const { data } = await api.get('/admin/google-analytics/connect-url');
      window.location.href = data.url;
    } catch (err) {
      setError(err.response?.data?.message || err.message);
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await api.put('/admin/google-analytics/property', { propertyId });
      onSaved();
    } catch (err) {
      const m = err.response?.data?.message;
      setError((Array.isArray(m) ? m[0] : m) || t('settings.save_failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${card} space-y-4 max-w-xl`}>
      {!connected ? (
        <>
          <p className="text-sm text-gray-600 leading-relaxed">{t('siteGa.connect_hint')}</p>
          <button onClick={connect} disabled={busy} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />}{t('siteGa.connect')}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600">{t('siteGa.connected_as')} <b dir="ltr">{initial.email}</b></p>
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-gray-500">{t('siteGa.pick_property')}</span>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} disabled={!properties}
              className="w-full px-3 py-2 text-sm font-bold border border-gray-200 rounded-xl bg-gray-50">
              <option value="">{properties ? '—' : '…'}</option>
              {(properties ?? []).map((p) => <option key={p.propertyId} value={p.propertyId}>{p.propertyName} — {p.accountName} ({p.propertyId})</option>)}
            </select>
          </label>
          <button onClick={save} disabled={busy || !propertyId} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{t('siteGa.save')}
          </button>
        </>
      )}
      {error && <p className="text-sm font-bold text-red-600">{error}</p>}
    </div>
  );
}

export default function SiteAnalyticsPage() {
  const { t, i18n } = useTranslation();
  const [range, setRange] = useState('28d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState(() => {
    const q = new URLSearchParams(window.location.search).get('ga');
    return q === 'connected' ? 'ok' : q === 'error' ? 'error' : null;
  });
  useEffect(() => {
    if (notice) window.history.replaceState(null, '', window.location.pathname);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    api.get('/admin/google-analytics/report', { params: { range } })
      .then(({ data: d }) => alive && setData(d))
      .catch((err) => {
        if (!alive) return;
        const m = err.response?.data?.message;
        setError((Array.isArray(m) ? m[0] : m) || err.message);
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [range, nonce]);

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><BarChart3 size={18} /></div>
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('siteGa.title')}</h1>
          {data?.configured && <p className="text-[11px] text-gray-400" dir="ltr">{data.email} · {data.propertyId}</p>}
        </div>
      </div>
      {data?.configured && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black">
            <Radio size={12} className="animate-pulse" />{t('siteGa.realtime', { count: data.realtimeUsers ?? 0 })}
          </span>
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {RANGES.map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`px-3 py-1 text-xs font-bold rounded-lg ${range === r ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400'}`}>{t(`siteGa.range_${r}`)}</button>
            ))}
          </div>
          <button onClick={() => setNonce((n) => n + 1)} className="p-2 rounded-xl border border-gray-200 text-gray-500" title={t('siteGa.refresh')}><RefreshCcw size={14} /></button>
          <button onClick={() => setEditing((v) => !v)} className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600">{t('siteGa.change')}</button>
        </div>
      )}
    </div>
  );

  if (loading && !data) return <div className="p-6 space-y-6">{header}<div className="flex justify-center py-16"><Loader2 className="animate-spin text-gray-400" /></div></div>;
  if (error) return <div className="p-6 space-y-6">{header}<p className="text-sm font-bold text-red-600">{error}</p></div>;
  const banner = notice && (
    <p className={`p-3 rounded-xl text-sm font-bold ${notice === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
      {t(notice === 'ok' ? 'siteGa.ok_connected' : 'siteGa.err_connect')}
    </p>
  );
  const disconnect = async () => {
    if (!window.confirm(t('siteGa.disconnect_confirm'))) return;
    await api.delete('/admin/google-analytics/account');
    setEditing(false);
    setNonce((n) => n + 1);
  };
  if (!data?.configured || editing) {
    return (
      <div className="p-6 space-y-6">
        {header}
        {banner}
        <Setup initial={data} onSaved={() => { setEditing(false); setNotice(null); setNonce((n) => n + 1); }} />
        {data?.email && <button onClick={disconnect} className="text-xs font-bold text-red-600">{t('siteGa.disconnect')}</button>}
      </div>
    );
  }

  const tot = data.totals;
  const kpis = [
    ['activeUsers', t('siteGa.users')], ['newUsers', t('siteGa.new_users')], ['sessions', t('siteGa.sessions')],
    ['pageViews', t('siteGa.views')], ['engagementRate', t('siteGa.engagement'), pct], ['avgSessionSeconds', t('siteGa.avg_time'), dur],
  ];
  const convTop = Math.max(1, tot.newUsers.value);

  return (
    <div className="p-6 space-y-5">
      {header}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map(([k, label, f]) => (
          <div key={k} className={card}>
            <p className="text-[11px] font-bold text-gray-400">{label}</p>
            <div className="flex items-baseline gap-2 mt-1"><b className="text-xl text-gray-900" dir="ltr">{(f ?? fmt)(tot[k].value)}</b><Change value={tot[k].change} /></div>
          </div>
        ))}
      </div>

      <div className={card}>
        <p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.conversions')}</p>
        <ul className="space-y-3">
          <li className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-gray-700">{t('siteGa.ev_new_visitors')}</span><b dir="ltr">{fmt(tot.newUsers.value)}</b></div>
            <div className="h-2.5 rounded-full bg-gray-100"><div className="h-full rounded-full bg-gray-300" style={{ width: '100%' }} /></div>
          </li>
          {data.conversions.map((c) => (
            <li key={c.event} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-700">{t(`siteGa.ev_${c.event}`)}</span>
                <b dir="ltr">{fmt(c.count)} <span className="text-gray-400 font-medium">({((c.users / convTop) * 100).toFixed(1)}%)</span></b>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500" style={{ width: `${Math.min(100, (c.users / convTop) * 100)}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-gray-400 mt-3">{t('siteGa.conversions_hint')}</p>
      </div>

      <div className={card}>
        <p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.daily')}</p>
        <div className="h-56" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.daily} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip labelFormatter={(d) => new Date(d).toLocaleDateString(i18n.language)} />
              <Area type="monotone" dataKey="users" name={t('siteGa.users')} stroke="#2563eb" fill="#2563eb" fillOpacity={0.15} />
              <Area type="monotone" dataKey="sessions" name={t('siteGa.sessions')} stroke="#10b981" fill="#10b981" fillOpacity={0.08} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.signups_by_channel')}</p><Bars rows={data.signupsByChannel} label={(r) => r.channel} value={(r) => r.signups} /></div>
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.channels')}</p><Bars rows={data.channels} label={(r) => r.channel} value={(r) => r.sessions} /></div>
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.hosts')}</p><Bars rows={data.hosts} label={(r) => r.host} value={(r) => r.sessions} /></div>
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.pages')}</p><Bars rows={data.pages} label={(r) => r.path} value={(r) => r.views} /></div>
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.countries')}</p><Bars rows={data.countries} label={(r) => r.country} value={(r) => r.users} /></div>
        <div className={card}><p className="text-sm font-black text-gray-900 mb-3">{t('siteGa.devices')}</p><Bars rows={data.devices} label={(r) => r.device} value={(r) => r.sessions} /></div>
      </div>
      <p className="text-[11px] text-gray-400">{t('siteGa.updated', { time: new Date(data.fetchedAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }) })}</p>
    </div>
  );
}
