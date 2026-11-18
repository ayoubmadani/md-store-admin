import React, { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';

// شاشة القفل: الخادم يختار 3 أسماء عشوائية، مثلاً ZZMMHH، والمدير يُدخل
// الرقمين 1-2 من رمز ZZ + الرقمين 3-4 من MM + الرقمين 5-6 من HH
export default function PinLock() {
  const { t } = useTranslation();
  const { user, getPinChallenge, unlock, logout } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadChallenge = useCallback(async () => {
    setPin('');
    try {
      setChallenge(await getPinChallenge());
    } catch {
      setError(t('auth.server_error'));
    }
  }, [getPinChallenge]);

  useEffect(() => { loadChallenge(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // يُرسَل تلقائياً عند كتابة 6 أرقام (بلا زر)
  const submit = async (code) => {
    if (!challenge || code.length !== 6 || loading) return;
    setLoading(true);
    try {
      await unlock(challenge.challenge_token, code);
    } catch (err) {
      setError(err.message);
      loadChallenge(); // رمز جديد بعد كل محاولة خاطئة
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => { e.preventDefault(); submit(pin); };
  // كتابة الرمز (لوحة المفاتيح أو أزرار الأرقام): 6 أرقام ← يُرسَل تلقائياً
  const typePin = (v) => { const d = v.replace(/\D/g, '').slice(0, 6); setPin(d); setError(''); if (d.length === 6) submit(d); };
  const press = (k) => { if (loading) return; if (k === 'del') { setPin((p) => p.slice(0, -1)); setError(''); } else if (pin.length < 6) typePin(pin + k); };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-gray-50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-gray-200 rounded-2xl shadow-sm p-8 flex flex-col items-center gap-5"
      >
        <div className="relative">
          <img src="/icon-192.png" alt="" className="w-16 h-16" />
          <span className="absolute -top-2 -end-2 w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center ring-2 ring-white"><Lock size={14} /></span>
        </div>

        <p className="text-sm font-bold text-gray-500 text-center">{user?.email}</p>

        <p className="text-base font-black text-gray-800 text-center">
          {t('auth.enter_pin')}{' '}
          <span className="text-blue-600 tracking-widest" dir="ltr">{challenge?.label ?? '…'}</span>
        </p>

        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={6}
          value={pin}
          onChange={(e) => typePin(e.target.value)}
          readOnly={loading}
          dir="ltr"
          className="w-full text-center text-2xl tracking-[0.5em] font-black border border-gray-300 rounded-xl py-3 focus:outline-none focus:border-blue-500"
        />

        {/* أزرار الأرقام تحت الحقل */}
        <div dir="ltr" className="grid grid-cols-3 gap-2 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => k === '' ? <span key={i} /> : (
            <button key={i} type="button" onClick={() => press(k)} disabled={loading || !challenge}
              aria-label={k === 'del' ? 'delete' : k}
              className="h-12 rounded-xl border border-gray-200 bg-gray-50 text-xl font-black text-gray-800 active:bg-blue-50 active:border-blue-400 disabled:opacity-50">
              {k === 'del' ? '⌫' : k}
            </button>
          ))}
        </div>

        {loading && <p className="text-sm font-bold text-gray-400">…</p>}

        {error && <p className="text-sm font-bold text-red-500 text-center">{error}</p>}

        <button type="button" onClick={logout} className="text-xs font-bold text-gray-400 hover:text-gray-600">
          {t('layout.logout')}
        </button>
      </form>
    </div>
  );
}
