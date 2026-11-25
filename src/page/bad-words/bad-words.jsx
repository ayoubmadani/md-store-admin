// الكلمات الممنوعة: تُستبدل بـ *** في المتاجر والمنتجات وطلبات الزبائن وأسماء الحسابات.
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, headers: { "Content-Type": "application/json" } });

const S = {
  ar: { title: "الكلمات الممنوعة", hint: "تُستبدل بـ *** في المتاجر والمنتجات وطلبات الزبائن وأسماء الحسابات. المقارنة تتجاهل التشكيل والتطويل وأشكال الألف والحروف المكررة، وتلتقط الكلمة مع «ال» و«و» و«ب»… اكتب كل كلمة أو عبارة في سطر (أو افصل بفاصلة).", add: "إضافة", placeholder: "كلمة في كل سطر…", search: "بحث…", empty: "لا توجد كلمات بعد", show: "إظهار الكل", hide: "إخفاء الكل", tap: "اضغط على الكلمة لإظهارها وحدها", added: "أُضيفت {n}", del: "حذف", confirm: "حذف «{w}»؟", failed: "فشلت العملية" },
  fr: { title: "Mots interdits", hint: "Remplacés par *** dans les boutiques, produits, commandes et noms de comptes. Un mot ou une expression par ligne (ou séparés par des virgules).", add: "Ajouter", placeholder: "Un mot par ligne…", search: "Rechercher…", empty: "Aucun mot", show: "Tout afficher", hide: "Tout masquer", tap: "Cliquez sur un mot pour l’afficher", added: "{n} ajouté(s)", del: "Supprimer", confirm: "Supprimer « {w} » ?", failed: "Échec" },
  en: { title: "Bad words", hint: "Replaced with *** in stores, products, customer orders and account names. One word or phrase per line (or comma-separated).", add: "Add", placeholder: "One word per line…", search: "Search…", empty: "No words yet", show: "Show all", hide: "Hide all", tap: "Click a word to reveal it", added: "{n} added", del: "Delete", confirm: "Delete “{w}”?", failed: "Action failed" },
};

export default function BadWords() {
  const { i18n } = useTranslation();
  const s = S[(i18n.language || "ar").slice(0, 2)] || S.ar;
  const [rows, setRows] = useState([]);
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  // الكلمات مغطاة افتراضياً: زر إظهار/إخفاء للكل، والضغط على كلمة يُظهرها وحدها
  const [showAll, setShowAll] = useState(false);
  const [shownIds, setShownIds] = useState(() => new Set());
  const visible = (id) => showAll || shownIds.has(id);
  const toggleOne = (id) => setShownIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => { setShowAll((v) => !v); setShownIds(new Set()); };
  const cover = (w) => { const ch = Array.from(w); return ch[0] + "•".repeat(Math.min(6, Math.max(2, ch.length - 1))); };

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
    if (!window.confirm(s.confirm.replace("{w}", visible(row.id) ? row.word : cover(row.word)))) return;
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

      <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={s.search}
          style={{ flex: 1, minWidth: 0, boxSizing: "border-box", padding: "9px 12px", border: "1px solid #e2e8f0", borderRadius: 10, fontSize: 14 }} />
        <button type="button" onClick={toggleAll} aria-pressed={showAll}
          style={{ padding: "9px 14px", borderRadius: 10, border: `1.5px solid ${showAll ? "#0f172a" : "#e2e8f0"}`, background: showAll ? "#0f172a" : "#fff", color: showAll ? "#fff" : "#334155", fontWeight: 800, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
          {showAll ? `🙈 ${s.hide}` : `👁 ${s.show}`}
        </button>
      </div>
      {!showAll && rows.length > 0 && <p style={{ margin: "0 0 12px", fontSize: 12, color: "#94a3b8" }}>{s.tap}</p>}
      {shown.length === 0 ? (
        <p style={{ color: "#94a3b8", textAlign: "center", padding: 24 }}>{s.empty}</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {shown.map((r) => (
            <span key={r.id} title={r.createdBy || ""} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 6px 5px 12px", borderRadius: 999, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontWeight: 700, fontSize: 13 }}>
              <span role="button" tabIndex={0} onClick={() => !showAll && toggleOne(r.id)} onKeyDown={(e) => { if (!showAll && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleOne(r.id); } }}
                style={{ cursor: showAll ? "default" : "pointer", userSelect: visible(r.id) ? "text" : "none", letterSpacing: visible(r.id) ? 0 : 1 }}>
                {visible(r.id) ? r.word : cover(r.word)}
              </span>
              <button type="button" aria-label={s.del} onClick={() => remove(r)} style={{ width: 22, height: 22, borderRadius: "50%", border: "none", background: "#fee2e2", color: "#b91c1c", cursor: "pointer", fontWeight: 900, lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
