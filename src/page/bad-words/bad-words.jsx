// الكلمات الممنوعة: تُستبدل بـ *** في المتاجر والمنتجات وطلبات الزبائن وأسماء الحسابات.
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { "Content-Type": "application/json" } });

const S = {
  ar: { title: "الكلمات الممنوعة", hint: "تُستبدل بـ *** في المتاجر والمنتجات وطلبات الزبائن وأسماء الحسابات. المقارنة تتجاهل التشكيل والتطويل وأشكال الألف والحروف المكررة، وتلتقط الكلمة مع «ال» و«و» و«ب»… اكتب كل كلمة أو عبارة في سطر (أو افصل بفاصلة).", add: "إضافة", placeholder: "كلمة في كل سطر…", search: "بحث…", empty: "لا توجد كلمات بعد", added: "أُضيفت {n}", del: "حذف", confirm: "حذف «{w}»؟", failed: "فشلت العملية" },
  fr: { title: "Mots interdits", hint: "Remplacés par *** dans les boutiques, produits, commandes et noms de comptes. Un mot ou une expression par ligne (ou séparés par des virgules).", add: "Ajouter", placeholder: "Un mot par ligne…", search: "Rechercher…", empty: "Aucun mot", added: "{n} ajouté(s)", del: "Supprimer", confirm: "Supprimer « {w} » ?", failed: "Échec" },
  en: { title: "Bad words", hint: "Replaced with *** in stores, products, customer orders and account names. One word or phrase per line (or comma-separated).", add: "Add", placeholder: "One word per line…", search: "Search…", empty: "No words yet", added: "{n} added", del: "Delete", confirm: "Delete “{w}”?", failed: "Action failed" },
};

export default function BadWords() {
  const { i18n } = useTranslation();
  const s = S[(i18n.language || "ar").slice(0, 2)] || S.ar;
  const [rows, setRows] = useState([]);
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try { const r = await api.get("/admin/bad-words"); setRows(Array.isArray(r.data) ? r.data : []); } catch { setMsg(s.failed); }
  }, [s.failed]);
  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setMsg("");
    try {
      const r = await api.post("/admin/bad-words", { words: text });
      setMsg(s.added.replace("{n}", r.data?.added ?? 0)); setText(""); load();
    } catch (ex) { setMsg(ex?.response?.data?.message || s.failed); }
    setBusy(false);
  };

  const remove = async (row) => {
    if (!window.confirm(s.confirm.replace("{w}", row.word))) return;
    try { await api.delete(`/admin/bad-words/${row.id}`); setRows((r) => r.filter((x) => x.id !== row.id)); } catch { setMsg(s.failed); }
  };

  const shown = useMemo(() => (q.trim() ? rows.filter((r) => r.word.toLowerCase().includes(q.trim().toLowerCase())) : rows), [rows, q]);

  return (
    <div style={{ padding: "1.5rem", maxWidth: 900, margin: "0 auto" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 .4rem", color: "#0f172a" }}>🚫 {s.title} <span style={{ color: "#94a3b8", fontSize: 15 }}>({rows.length})</span></h1>
      <p style={{ margin: "0 0 1rem", color: "#64748b", fontSize: 13, lineHeight: 1.7 }}>{s.hint}</p>

      <form onSubmit={add} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 14, marginBottom: 16 }}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={s.placeholder} rows={4}
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, fontFamily: "inherit", resize: "vertical" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
          <button type="submit" disabled={busy || !text.trim()} style={{ padding: "9px 18px", borderRadius: 10, border: "none", background: "#0f172a", color: "#fff", fontWeight: 800, cursor: busy ? "wait" : "pointer", opacity: !text.trim() ? 0.5 : 1 }}>{s.add}</button>
          {msg && <span style={{ fontSize: 13, color: "#475569" }}>{msg}</span>}
        </div>
      </form>

      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={s.search}
        style={{ width: "100%", boxSizing: "border-box", padding: "9px 12px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14, marginBottom: 12 }} />
      {shown.length === 0 ? (
        <p style={{ color: "#94a3b8", textAlign: "center", padding: 24 }}>{s.empty}</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {shown.map((r) => (
            <span key={r.id} title={r.createdBy || ""} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 6px 5px 12px", borderRadius: 999, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontWeight: 700, fontSize: 13 }}>
              {r.word}
              <button type="button" aria-label={s.del} onClick={() => remove(r)} style={{ width: 22, height: 22, borderRadius: "50%", border: "none", background: "#fee2e2", color: "#b91c1c", cursor: "pointer", fontWeight: 900, lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
