import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { CalendarRange, Loader2 } from 'lucide-react';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

const PERIODS = ['quarter', 'semester', 'year', 'biennial'];

// مدد الاشتراك: إيقاف مدة يخفيها من كل الخطط. المشتركون بها يكملون حتى النهاية ولا يجددون بها
// (يصلهم تذكير قبل 7 أيام وقبل يوم). سعر كل مدة يُكتب في الخطة نفسها — فارغ = غير معروضة لتلك الخطة.
export default function BillingPeriodsSettings() {
  const { t } = useTranslation();
  const [switches, setSwitches] = useState(null);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    api.get('/admin/settings')
      .then(({ data }) => setSwitches(data.billingIntervals))
      .catch(() => setMessage({ type: 'error', text: t('settings.load_failed') }));
  }, []);

  const toggle = async (key) => {
    const next = { ...switches, [key]: !switches[key] };
    if (!next[key] && !window.confirm(t('settings.bp_off_confirm', { period: t(`settings.bp_${key}`) }))) return;
    setBusy(key);
    setMessage(null);
    try {
      const { data } = await api.put('/admin/settings', { billingIntervals: next });
      setSwitches(data.billingIntervals);
      setMessage({ type: 'success', text: t('settings.saved') });
    } catch (err) {
      const msg = err.response?.data?.message;
      setMessage({ type: 'error', text: (Array.isArray(msg) ? msg[0] : msg) || t('settings.save_failed') });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
          <CalendarRange size={17} />
        </div>
        <div>
          <p className="font-bold text-gray-900 text-[15px]">{t('settings.bp_title')}</p>
          <p className="text-sm text-gray-400 mt-0.5">{t('settings.bp_desc')}</p>
        </div>
      </div>

      {!switches ? (
        <div className="flex justify-center py-6"><Loader2 className="animate-spin text-gray-300" /></div>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
          <div className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="font-bold text-gray-800">{t('settings.bp_month')}</span>
            <span className="text-xs text-gray-400">{t('settings.bp_always')}</span>
          </div>
          {PERIODS.map((key) => (
            <label key={key} className="flex items-center justify-between px-4 py-3 text-sm cursor-pointer">
              <span className={`font-bold ${switches[key] ? 'text-gray-800' : 'text-gray-400 line-through'}`}>{t(`settings.bp_${key}`)}</span>
              <span className="flex items-center gap-2">
                {busy === key && <Loader2 size={14} className="animate-spin text-gray-400" />}
                <button type="button" role="switch" aria-checked={!!switches[key]} disabled={!!busy} onClick={() => toggle(key)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${switches[key] ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                  <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${switches[key] ? 'translate-x-[22px] rtl:-translate-x-[22px]' : 'translate-x-0.5 rtl:-translate-x-0.5'}`} />
                </button>
              </span>
            </label>
          ))}
        </div>
      )}
      <p className="text-xs text-gray-400 mt-3 leading-relaxed">{t('settings.bp_note')}</p>
      {message && (
        <p className={`text-sm mt-3 font-bold ${message.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>{message.text}</p>
      )}
    </section>
  );
}
