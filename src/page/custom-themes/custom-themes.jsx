import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { CheckCircle2, Clock, Loader2, RefreshCw, Sparkles, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

const STATUS = {
  queued: ['st_queued', 'bg-blue-50 text-blue-700'],
  review: ['st_review', 'bg-amber-50 text-amber-700'],
  live: ['st_live', 'bg-green-50 text-green-700'],
  failed: ['st_failed', 'bg-red-50 text-red-600'],
  rejected: ['st_rejected', 'bg-gray-100 text-gray-500'],
};

const fmt = (d, lng = 'en') => (d ? new Date(d).toLocaleString(lng === 'ar' ? 'ar-DZ' : lng, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

// ثيمات خاصة يطلبها التجار (يصنعها Claude): مراجعتها خلال مدة الانتظار — نشر فوري أو رفض مع استرجاع المبلغ
export default function CustomThemes() {
  const { t, i18n } = useTranslation();
  const ct = (k, o) => t(`ctheme.${k}`, o);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    return api.get('/admin/custom-themes')
      .then(({ data }) => { setOrders(data); setError(null); })
      .catch((err) => setError(err.response?.data?.message || ct('load_failed')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (job, action) => {
    let body = {};
    if (action === 'reject') {
      const reason = window.prompt(ct('reject_prompt'));
      if (reason === null) return;
      body = { reason };
    } else if (!window.confirm(ct('publish_confirm'))) return;
    setBusy(job.id);
    try { await api.post(`/admin/custom-themes/jobs/${job.id}/${action}`, body); await load(); }
    catch (err) { setError(err.response?.data?.message || ct('action_failed')); }
    finally { setBusy(null); }
  };

  const inReview = orders.flatMap((o) => o.jobs).filter((j) => j.status === 'review').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-gray-900">{ct('title')}</h1>
          <p className="text-sm text-gray-400 mt-0.5">{ct('subtitle')}</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 bg-white text-sm font-bold rounded-2xl hover:bg-gray-50">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> {ct('refresh')}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {[{ label: ct('orders'), value: orders.length }, { label: ct('waiting'), value: inReview }].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-2xl px-5 py-4">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide mb-1">{s.label}</p>
            <p className="text-2xl font-black text-gray-900">{s.value}</p>
          </div>
        ))}
      </div>

      {error && <p className="text-sm font-semibold text-red-500">{error}</p>}

      {loading && !orders.length ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-blue-600" /></div>
      ) : !orders.length ? (
        <div className="text-center py-16 bg-white border border-dashed border-gray-200 rounded-2xl">
          <Sparkles className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm text-gray-400">{ct('empty')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <p className="font-bold text-gray-900">{o.storeName || o.storeId}</p>
                  <p className="text-xs text-gray-400 font-mono">{o.slug}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                  <span className="bg-gray-50 rounded-lg px-2.5 py-1 text-gray-600">{o.pricePaid.toLocaleString()} DZD</span>
                  <span className="bg-gray-50 rounded-lg px-2.5 py-1 text-gray-600">{ct('revisions', { used: o.revisionsUsed, total: o.revisionsTotal })}</span>
                  {o.isLive && <span className="bg-green-50 rounded-lg px-2.5 py-1 text-green-700">{ct('live_on_store')}</span>}
                </div>
              </div>

              <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
                {o.jobs.map((j) => {
                  const [label, cls] = STATUS[j.status] ?? STATUS.queued;
                  return (
                    <div key={j.id} className="p-4 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[11px] font-bold rounded-lg px-2 py-1 ${cls}`}>{ct(label)}</span>
                        <span className="text-[11px] font-bold text-gray-400 uppercase">{j.kind}</span>
                        <span className="text-[11px] text-gray-400">· {fmt(j.createdAt, i18n.language)} · {ct('attempts', { n: j.attempts })}</span>
                        {j.status === 'review' && (
                          <span className="flex items-center gap-1 text-[11px] text-amber-700"><Clock size={12} /> {ct('auto_publish', { at: fmt(j.liveAt, i18n.language) })}</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap" dir="auto">{j.request}</p>
                      {j.error && <p className="text-xs text-red-500" dir="auto">{j.error}</p>}
                      {['queued', 'review'].includes(j.status) && (
                        <div className="flex gap-2 pt-1">
                          {j.status === 'review' && (
                            <button disabled={busy === j.id} onClick={() => act(j, 'approve')}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 disabled:opacity-50">
                              <CheckCircle2 size={13} /> {ct('publish_now')}
                            </button>
                          )}
                          <button disabled={busy === j.id} onClick={() => act(j, 'reject')}
                            className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 text-red-600 text-xs font-bold rounded-xl hover:bg-red-50 disabled:opacity-50">
                            <XCircle size={13} /> {ct('reject')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
