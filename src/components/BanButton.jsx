// حظر حساب/متجر/منتج من صفوف الجداول: زر «حظر» يفتح نافذة (السبب + المدة)، والمحظور يظهر له «رفع الحظر».
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { "Content-Type": "application/json" } });

export const BAN_STR = {
  ar: { ban: "حظر", lift: "رفع الحظر", title: "حظر", reason: "سبب الحظر", reasonPh: "يراه التاجر في لوحته ورسالة الدخول", duration: "المدة", forever: "دائم", d1: "يوم واحد", d7: "7 أيام", d30: "30 يوماً", custom: "حتى تاريخ…", cancel: "إلغاء", confirm: "تأكيد الحظر", banned: "محظور", until: "حتى", liftNote: "ملاحظة رفع الحظر (اختياري):", done: "تم", failed: "فشلت العملية", user: "حساب", store: "متجر", product: "منتج", userHint: "يُمنع من الدخول وتتوقف كل متاجره.", storeHint: "يرى الزوار صفحة «المتجر موقوف» ولا تُقبل طلبات جديدة.", productHint: "يختفي من المتجر ولا يمكن طلبه." },
  fr: { ban: "Bannir", lift: "Lever", title: "Bannir", reason: "Motif", reasonPh: "Visible par le marchand", duration: "Durée", forever: "Permanent", d1: "1 jour", d7: "7 jours", d30: "30 jours", custom: "Jusqu'au…", cancel: "Annuler", confirm: "Confirmer", banned: "Banni", until: "jusqu'au", liftNote: "Note (facultatif) :", done: "Fait", failed: "Échec", user: "Compte", store: "Boutique", product: "Produit", userHint: "Connexion bloquée, toutes ses boutiques suspendues.", storeHint: "Page « boutique suspendue », plus de commandes.", productHint: "Masqué de la boutique, non commandable." },
  en: { ban: "Ban", lift: "Lift ban", title: "Ban", reason: "Reason", reasonPh: "Shown to the merchant", duration: "Duration", forever: "Permanent", d1: "1 day", d7: "7 days", d30: "30 days", custom: "Until…", cancel: "Cancel", confirm: "Confirm ban", banned: "Banned", until: "until", liftNote: "Lift note (optional):", done: "Done", failed: "Action failed", user: "Account", store: "Store", product: "Product", userHint: "Cannot log in; all their stores stop.", storeHint: "Visitors see 'store suspended'; no new orders.", productHint: "Hidden from the store; cannot be ordered." },
};
export const useBanStr = () => { const { i18n } = useTranslation(); return BAN_STR[i18n.language?.slice(0, 2)] || BAN_STR.ar; };

/** الحظر الفعّال لنوع معيّن: { [targetId]: ban } + دالة إعادة التحميل */
export function useActiveBans(type) {
  const [map, setMap] = useState({});
  const load = useCallback(async () => {
    try {
      const r = await api.get(`/admin/bans?active=1&type=${type}&limit=200`);
      setMap(Object.fromEntries((r.data?.data ?? []).map((b) => [b.targetId, b])));
    } catch { /* القائمة تعمل بدونه */ }
  }, [type]);
  useEffect(() => { load(); }, [load]);
  return [map, load];
}

export async function liftBan(id, s) {
  const note = window.prompt(s.liftNote, "");
  if (note === null) return false;
  await api.patch(`/admin/bans/${id}/lift`, { note });
  return true;
}

const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "");

export function BanBadge({ ban }) {
  const s = useBanStr();
  if (!ban) return null;
  return (
    <span title={ban.reason} style={{ display: "inline-block", marginInlineStart: 6, padding: "1px 7px", borderRadius: 999, background: "#fee2e2", color: "#b91c1c", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      ⛔ {s.banned}{ban.until ? ` ${s.until} ${fmt(ban.until)}` : ""}
    </span>
  );
}

/** زر صف الجدول: «حظر» أو «رفع الحظر» */
export function BanButton({ type, id, name, ban, onDone }) {
  const s = useBanStr();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const lift = async () => {
    setBusy(true);
    try { if (await liftBan(ban.id, s)) onDone?.(); } catch { alert(s.failed); }
    setBusy(false);
  };

  const base = { padding: "6px 10px", border: "1px solid", borderRadius: 7, cursor: busy ? "not-allowed" : "pointer", fontSize: 12, fontWeight: 700, transition: "all .15s", whiteSpace: "nowrap" };
  return (
    <>
      {ban ? (
        <button type="button" disabled={busy} onClick={lift} title={ban.reason} style={{ ...base, borderColor: "#fca5a5", background: "#fef2f2", color: "#b91c1c" }}>{s.lift}</button>
      ) : (
        <button type="button" disabled={busy} onClick={() => setOpen(true)} style={{ ...base, borderColor: "#e2e8f0", background: "#fff", color: "#64748b" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#fee2e2"; e.currentTarget.style.color = "#dc2626"; e.currentTarget.style.borderColor = "#fca5a5"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "#e2e8f0"; }}>
          ⛔ {s.ban}
        </button>
      )}
      {open && <BanModal type={type} id={id} name={name} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone?.(); }} />}
    </>
  );
}

function BanModal({ type, id, name, onClose, onDone }) {
  const s = useBanStr();
  const [reason, setReason] = useState("");
  const [dur, setDur] = useState("forever");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const untilOf = () => {
    const days = { d1: 1, d7: 7, d30: 30 }[dur];
    if (days) return new Date(Date.now() + days * 86_400_000).toISOString();
    if (dur === "custom") return date ? new Date(`${date}T23:59:59`).toISOString() : undefined;
    return null;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 3) { setErr(s.reason); return; }
    const until = untilOf();
    if (until === undefined) { setErr(s.custom); return; }
    setBusy(true); setErr("");
    try {
      await api.post("/admin/bans", { targetType: type, targetId: id, reason: reason.trim(), until });
      onDone();
    } catch (ex) {
      setErr(ex?.response?.data?.message || s.failed);
    }
    setBusy(false);
  };

  const inp = { width: "100%", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, fontFamily: "inherit", boxSizing: "border-box" };
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 440, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,.25)" }}>
        <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800, color: "#0f172a" }}>⛔ {s.title} {s[type]}</h3>
        <p style={{ margin: "0 0 4px", color: "#334155", fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</p>
        <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: 13 }}>{s[`${type}Hint`]}</p>

        <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, color: "#334155" }}>{s.reason}</label>
        <textarea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={s.reasonPh} rows={3} maxLength={2000} style={{ ...inp, resize: "vertical", marginBottom: 12 }} />

        <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 6, color: "#334155" }}>{s.duration}</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {["forever", "d1", "d7", "d30", "custom"].map((k) => (
            <button key={k} type="button" onClick={() => setDur(k)} style={{ padding: "6px 12px", borderRadius: 999, border: `1.5px solid ${dur === k ? "#dc2626" : "#e2e8f0"}`, background: dur === k ? "#fef2f2" : "#fff", color: dur === k ? "#b91c1c" : "#475569", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{s[k]}</button>
          ))}
        </div>
        {dur === "custom" && <input type="date" value={date} min={new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} style={{ ...inp, marginBottom: 10 }} />}

        {err && <p style={{ color: "#dc2626", fontSize: 13, margin: "0 0 10px" }}>{err}</p>}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 6 }}>
          <button type="button" onClick={onClose} style={{ padding: "9px 16px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", fontWeight: 700, cursor: "pointer" }}>{s.cancel}</button>
          <button type="submit" disabled={busy} style={{ padding: "9px 16px", borderRadius: 10, border: "none", background: "#dc2626", color: "#fff", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>{s.confirm}</button>
        </div>
      </form>
    </div>
  );
}
