// المحظورون: كل الحظر (الفعّال أو السجل كاملاً) مع السبب والمدة ومن حظر، ورفع الحظر.
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { liftBan, useBanStr } from "../../components/BanButton";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { "Content-Type": "application/json" } });

const PAGE = { ar: { title: "المحظورون", activeOnly: "الفعّال فقط", all: "السجل كاملاً", allTypes: "الكل", target: "الهدف", reason: "السبب", duration: "المدة", by: "بواسطة", date: "التاريخ", status: "الحالة", active: "فعّال", lifted: "مرفوع", expired: "انتهى", forever: "دائم", empty: "لا يوجد حظر", prev: "السابق", next: "التالي" },
  fr: { title: "Bannissements", activeOnly: "Actifs", all: "Historique", allTypes: "Tous", target: "Cible", reason: "Motif", duration: "Durée", by: "Par", date: "Date", status: "Statut", active: "Actif", lifted: "Levé", expired: "Expiré", forever: "Permanent", empty: "Aucun", prev: "Préc.", next: "Suiv." },
  en: { title: "Bans", activeOnly: "Active only", all: "Full history", allTypes: "All", target: "Target", reason: "Reason", duration: "Duration", by: "By", date: "Date", status: "Status", active: "Active", lifted: "Lifted", expired: "Expired", forever: "Permanent", empty: "No bans", prev: "Prev", next: "Next" } };

const LIMIT = 30;
const fmt = (d) => (d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");

export default function Bans() {
  const s = useBanStr();
  const { i18n } = useTranslation();
  const p = PAGE[(i18n.language || "ar").slice(0, 2)] || PAGE.ar;
  const [activeOnly, setActiveOnly] = useState(true);
  const [type, setType] = useState("");
  const [offset, setOffset] = useState(0);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: String(LIMIT), offset: String(offset), ...(activeOnly ? { active: "1" } : {}), ...(type ? { type } : {}) });
      const r = await api.get(`/admin/bans?${q}`);
      setRows(r.data?.data ?? []); setTotal(r.data?.total ?? 0);
    } catch { setRows([]); }
    setLoading(false);
  }, [activeOnly, type, offset]);
  useEffect(() => { load(); }, [load]);

  const label = (b) => {
    const t = b.target;
    if (!t) return b.targetId;
    if (b.targetType === "user") return `${t.name || ""} · ${t.email || ""}`;
    if (b.targetType === "store") return `${t.name} · ${t.subdomain}`;
    return `${t.name}${t.storeName ? ` · ${t.storeName}` : ""}`;
  };
  const status = (b) => (b.liftedAt ? p.lifted : b.isActive ? p.active : p.expired);
  const chip = (on, txt, onClick) => (
    <button type="button" onClick={onClick} style={{ padding: "6px 14px", borderRadius: 999, border: `1.5px solid ${on ? "#0f172a" : "#e2e8f0"}`, background: on ? "#0f172a" : "#fff", color: on ? "#fff" : "#475569", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>{txt}</button>
  );

  return (
    <div style={{ padding: "1.5rem", maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 1rem", color: "#0f172a" }}>⛔ {p.title} <span style={{ color: "#94a3b8", fontSize: 15 }}>({total})</span></h1>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {chip(activeOnly, p.activeOnly, () => { setActiveOnly(true); setOffset(0); })}
        {chip(!activeOnly, p.all, () => { setActiveOnly(false); setOffset(0); })}
        <span style={{ width: 1, background: "#e2e8f0", margin: "0 4px" }} />
        {[["", p.allTypes], ["user", s.user], ["store", s.store], ["product", s.product]].map(([k, txt]) => chip(type === k, txt, () => { setType(k); setOffset(0); }))}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 820 }}>
          <thead>
            <tr style={{ background: "#f8fafc", color: "#64748b", textAlign: "start" }}>
              {[p.target, p.reason, p.duration, p.by, p.date, p.status, ""].map((h, i) => <th key={i} style={{ padding: "10px 12px", textAlign: "start", fontWeight: 700 }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {!loading && rows.length === 0 && <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "#94a3b8" }}>{p.empty}</td></tr>}
            {rows.map((b) => (
              <tr key={b.id} style={{ borderTop: "1px solid #f1f5f9" }}>
                <td style={{ padding: "10px 12px", maxWidth: 260 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", background: "#f1f5f9", borderRadius: 6, padding: "1px 6px", marginInlineEnd: 6 }}>{s[b.targetType]}</span>
                  <span style={{ fontWeight: 700, color: "#0f172a" }}>{label(b)}</span>
                </td>
                <td style={{ padding: "10px 12px", maxWidth: 300, color: "#334155", whiteSpace: "pre-wrap" }}>{b.reason}{b.liftNote ? <div style={{ color: "#16a34a", fontSize: 12, marginTop: 4 }}>↩ {b.liftNote}</div> : null}</td>
                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{b.until ? `${s.until} ${fmt(b.until)}` : p.forever}</td>
                <td style={{ padding: "10px 12px", color: "#64748b" }}>{b.createdBy || "—"}{b.liftedBy ? <div style={{ fontSize: 12 }}>↩ {b.liftedBy}</div> : null}</td>
                <td style={{ padding: "10px 12px", whiteSpace: "nowrap", color: "#64748b" }}>{fmt(b.createdAt)}{b.liftedAt ? <div style={{ fontSize: 12 }}>↩ {fmt(b.liftedAt)}</div> : null}</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ padding: "2px 8px", borderRadius: 999, fontWeight: 700, fontSize: 12, background: b.isActive ? "#fee2e2" : "#f1f5f9", color: b.isActive ? "#b91c1c" : "#64748b" }}>{status(b)}</span>
                </td>
                <td style={{ padding: "10px 12px" }}>
                  {!b.liftedAt && (
                    <button type="button" onClick={async () => { try { if (await liftBan(b.id, s)) load(); } catch { alert(s.failed); } }}
                      style={{ padding: "6px 10px", borderRadius: 7, border: "1px solid #fca5a5", background: "#fef2f2", color: "#b91c1c", fontWeight: 700, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>{s.lift}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total > LIMIT && (
        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 14 }}>
          <button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - LIMIT))} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer" }}>{p.prev}</button>
          <button type="button" disabled={offset + LIMIT >= total} onClick={() => setOffset(offset + LIMIT)} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer" }}>{p.next}</button>
        </div>
      )}
    </div>
  );
}
