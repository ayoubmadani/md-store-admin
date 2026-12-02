/* eslint-disable react-refresh/only-export-components -- ثوابت ومكوّنات مشتركة بين صفحتين */
// مشترك بين صفحة المتاجر التجريبية وصفحة تعديل المتجر
import React from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { 'Content-Type': 'application/json' } });
export const card = 'bg-white border border-gray-200 rounded-2xl';
export const input = 'w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:border-blue-500';
export const PLAN_LIMIT = 20; // خطة E com: 20 منتجاً — أكثر من ذلك تطفئه حدود الخطة عند التاجر بعد النقل
export const errText = (e) => { const m = e?.response?.data?.message; return Array.isArray(m) ? m.join(' — ') : m || e?.message; };


// الثيمات التي تقرأ لون المتجر (البقية ألوانها داخلها) — الألوان تُحفظ دائماً وتظهر متى استُعمل ثيم منها
export const COLOR_THEMES = ['ecom-color-showcase-theme', 'ecom-swift-simple-ecommerce-theme', 'ecommerce-eshop-pro-theme'];
// لغة المتجر (نصوص الثيم وصفحة التأكيد ورسائل SMS) — أسماء اللغات بلغتها
export const STORE_LANGS = [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']];
const SWATCHES = ['#4f46e5', '#2563eb', '#0891b2', '#059669', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#7c3aed', '#111827', '#8b5e34'];

/** لونا المتجر (رئيسي وثانوي): ألوان جاهزة + اختيار حر */
export function ColorPickers({ value, onChange, themeSlug }) {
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
export function ContactFields({ value, onChange }) {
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

