import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { "Content-Type": "application/json" },
});

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const ArrowLeftIcon = () => <Icon d="M19 12H5M12 19l-7-7 7-7" />;
const CheckIcon     = () => <Icon d="M20 6 9 17l-5-5" />;
const XIcon         = () => <Icon d="M18 6 6 18M6 6l12 12" />;
const UserIcon      = () => <Icon d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />;
const MailIcon      = () => <Icon d="M4 4h16v16H4V4zm0 0 8 8 8-8" size={15} />;
const PhoneIcon     = () => <Icon d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" size={15} />;
const CalendarIcon  = () => <Icon d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" size={15} />;
const StoreIcon     = () => <Icon d="M3 9l1-6h16l1 6M3 9a2 2 0 0 0 4 0m-4 0a2 2 0 0 0 2 2m2-2a2 2 0 0 0 4 0m-4 0a2 2 0 0 0 2 2m2-2a2 2 0 0 0 4 0m-4 0a2 2 0 0 0 2 2m2-2a2 2 0 0 0 4 0m-4 0a2 2 0 0 0 2 2M5 11v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" size={15} />;
const WalletIcon    = ({ size = 15 }) => <Icon d="M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4h-4z" size={size} />;
const PlusIcon      = ({ size }) => <Icon d="M12 5v14M5 12h14" size={size} />;
const PaletteIcon   = () => <Icon d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10a1.5 1.5 0 0 0 1.06-2.56 1.5 1.5 0 0 1 1.06-2.56H16a4 4 0 0 0 4-4c0-5.52-3.58-10-8-10z M6.5 12a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M8.5 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M13 7a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M17 9.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" size={15} />;
const SearchIcon    = () => <Icon d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" size={15} />;
const LayersIcon    = ({ size = 15 }) => <Icon d="M12 2 2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5" size={size} />;

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  const colors = { success: "#22c55e", error: "#ef4444", warning: "#f59e0b" };
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", background: colors[type] ?? colors.warning, color: "#fff", borderRadius: 10, fontSize: 14, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.2)", animation: "ush-slideUp .25s ease" }}>
      {msg}
      <button onClick={onClose} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", opacity: .8, padding: 0 }}><XIcon /></button>
    </div>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const card = { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14 };

// ─── Badges ───────────────────────────────────────────────────────────────────
const ROLE_COLORS = { ADMIN: { bg: "#fef3c7", color: "#d97706" }, SUPPORT: { bg: "#e0e7ff", color: "#4338ca" } };
function RoleBadge({ role }) {
  const c = ROLE_COLORS[role] ?? { bg: "#f1f5f9", color: "#64748b" };
  return (
    <span style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: c.bg, color: c.color }}>
      {role}
    </span>
  );
}
function VerifiedBadge({ verified }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 11px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: verified ? "#dcfce7" : "#f1f5f9", color: verified ? "#16a34a" : "#94a3b8" }}>
      {verified ? <><CheckIcon /> {ut('verified')}</> : ut('unverified')}
    </span>
  );
}
function ProviderBadge({ provider }) {
  const colors = { GOOGLE: { bg: "#fce7f3", color: "#db2777" }, CREDENTIALS: { bg: "#eff6ff", color: "#2563eb" }, CREDENTIALS_GOOGLE: { bg: "#f5f3ff", color: "#7c3aed" } };
  const c = colors[provider] ?? colors.CREDENTIALS;
  return <span style={{ padding: "4px 11px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: c.bg, color: c.color }}>{provider}</span>;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, size = 64 }) {
  const initials = (name ?? "?").slice(0, 2).toUpperCase();
  const hue = (name ?? "").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <div style={{ width: size, height: size, borderRadius: 16, background: `hsl(${hue},60%,90%)`, color: `hsl(${hue},60%,35%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.35, fontWeight: 800, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

// ─── Info stat box ────────────────────────────────────────────────────────────
function InfoBox({ icon, label, value }) {
  return (
    <div style={{ ...card, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em" }}>
        {icon}{label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>{value}</div>
    </div>
  );
}

const fmtDate = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const fmtNum  = n => Number(n ?? 0).toLocaleString("en-DZ");

const STATUS_COLORS = { pending: "#d97706", confirmed: "#2563eb", shipping: "#db2777", delivered: "#16a34a", cancelled: "#dc2626", returned: "#dc2626", postponed: "#64748b" };

// ─── Stat box ─────────────────────────────────────────────────────────────────
function StatBox({ label, value, color }) {
  return (
    <div style={{ background: "#f8fafc", borderRadius: 10, padding: "12px 14px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color }}>{value}</div>
    </div>
  );
}

// ─── Modal shell ──────────────────────────────────────────────────────────────
const overlayStyle = { position: "fixed", inset: 0, background: "rgba(15,17,23,.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(4px)" };
const modalCardStyle = { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 440, maxHeight: "85vh", overflow: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.15)", animation: "ush-modalIn .2s ease" };
const modalHeaderStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #f1f5f9", position: "sticky", top: 0, background: "#fff" };
const inp = { width: "100%", padding: "9px 11px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" };

function ModalShell({ title, onClose, children }) {
  return (
    <div style={overlayStyle} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={modalCardStyle}>
        <div style={modalHeaderStyle}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 4 }}><XIcon /></button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Recharge wallet modal ────────────────────────────────────────────────────
function RechargeModal({ onClose, onSubmit, loading }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState(""); // إلزامي — يُحفظ في السجل المالي للتاجر
  const invalid = !amount || Number(amount) <= 0 || reason.trim().length < 3;
  return (
    <ModalShell title={ut('recharge_title')} onClose={onClose}>
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>{ut('amount')}</label>
      <input type="number" min="0" step="1" value={amount} onChange={e => setAmount(e.target.value)}
        placeholder="0.00" style={inp} autoFocus />
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", margin: "14px 0 6px" }}>{ut('reason')}</label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={300} rows={3} dir="auto"
        placeholder={ut('reason_ph')} style={{ ...inp, resize: "vertical" }} />
      <button
        disabled={loading || invalid}
        onClick={() => onSubmit(Number(amount), reason.trim())}
        style={{ width: "100%", marginTop: 16, padding: "10px 0", border: "none", borderRadius: 8, background: invalid ? "#e2e8f0" : "#16a34a", color: "#fff", fontWeight: 700, fontSize: 13, cursor: (loading || invalid) ? "not-allowed" : "pointer" }}
      >
        {loading ? ut('processing') : ut('recharge')}
      </button>
    </ModalShell>
  );
}

// ─── رسالة بريد لهذا التاجر وحده (حملة بتاجر واحد: تُحفظ في «الحملات السابقة»، ولا تصل لمن ألغى الاشتراك)
function MessageModal({ email, onClose, onSubmit, loading }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const invalid = !subject.trim() || !body.trim();
  return (
    <ModalShell title={ut('msg_title')} onClose={onClose}>
      <p dir="ltr" style={{ margin: "0 0 12px", fontSize: 12, color: "#64748b", wordBreak: "break-all" }}>{email}</p>
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>{ut('subject')}</label>
      <input dir="auto" maxLength={255} value={subject} onChange={e => setSubject(e.target.value)} style={inp} autoFocus />
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", margin: "14px 0 6px" }}>{ut('body')}</label>
      <textarea dir="auto" rows={7} value={body} onChange={e => setBody(e.target.value)} style={{ ...inp, resize: "vertical" }} />
      <p style={{ margin: "6px 0 0", fontSize: 11, color: "#94a3b8" }}>{ut('vars')}</p>
      <button
        disabled={loading || invalid}
        onClick={() => onSubmit(subject.trim(), body.trim())}
        style={{ width: "100%", marginTop: 16, padding: "10px 0", border: "none", borderRadius: 8, background: invalid ? "#e2e8f0" : "#2563eb", color: "#fff", fontWeight: 700, fontSize: 13, cursor: (loading || invalid) ? "not-allowed" : "pointer" }}
      >
        {loading ? ut('sending') : ut('send')}
      </button>
    </ModalShell>
  );
}

// ─── Delete account modal ─────────────────────────────────────────────────────
// حذف نهائي: يجب كتابة البريد كما هو للتأكيد
function DeleteUserModal({ email, onClose, onConfirm, loading }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const [typed, setTyped] = useState("");
  const ok = typed.trim().toLowerCase() === String(email).toLowerCase();
  return (
    <ModalShell title={ut('delete_title')} onClose={onClose}>
      <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569", lineHeight: 1.6 }}>
        <span dangerouslySetInnerHTML={{ __html: ut('delete_text', { email: String(email).replace(/[<>&"]/g, "") }) }} />
      </p>
      <label style={{ fontSize: 12, fontWeight: 700, color: "#64748b", display: "block", marginBottom: 6 }}>{ut('type_email')}</label>
      <input value={typed} onChange={e => setTyped(e.target.value)} placeholder={email} style={inp} autoFocus />
      <button
        disabled={loading || !ok}
        onClick={onConfirm}
        style={{ width: "100%", marginTop: 16, padding: "10px 0", border: "none", borderRadius: 8, background: ok ? "#dc2626" : "#e2e8f0", color: "#fff", fontWeight: 700, fontSize: 13, cursor: (loading || !ok) ? "not-allowed" : "pointer" }}
      >
        {loading ? ut('deleting') : ut('delete_perm')}
      </button>
    </ModalShell>
  );
}

// ─── Assign theme modal ───────────────────────────────────────────────────────
function AssignThemeModal({ onClose, onAssign, assigning }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    api.get("/admin/themes?page=1&limit=100")
      .then(r => setThemes(r.data.data ?? r.data ?? []))
      .catch(() => setThemes([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = themes.filter(t => {
    const query = q.toLowerCase();
    return (t.name_en ?? "").toLowerCase().includes(query)
      || (t.slug ?? "").toLowerCase().includes(query)
      || (t.id ?? "").toLowerCase().includes(query);
  });

  return (
    <ModalShell title={ut('assign_theme_title')} onClose={onClose}>
      <div style={{ position: "relative", marginBottom: 12 }}>
        <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", pointerEvents: "none" }}><SearchIcon /></span>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={ut('search_theme')} style={{ ...inp, paddingInlineStart: 34 }} />
      </div>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {Array(4).fill(0).map((_, i) => <div key={i} style={{ height: 44, borderRadius: 8, background: "#f1f5f9" }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px 0", color: "#94a3b8", fontSize: 13 }}>{ut('no_themes')}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 340, overflow: "auto" }}>
          {filtered.map(t => (
            <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", background: "#f8fafc", borderRadius: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name_en}</div>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>{t.price ? `${t.price} DZD` : ut('free')}</div>
              </div>
              <button
                disabled={assigning}
                onClick={() => onAssign(t.id)}
                style={{ padding: "6px 12px", border: "1px solid #e2e8f0", borderRadius: 7, background: "#fff", color: "#2563eb", cursor: assigning ? "not-allowed" : "pointer", fontSize: 11, fontWeight: 700, flexShrink: 0 }}
              >
                {ut('assign')}
              </button>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

// ─── Assign plan modal ────────────────────────────────────────────────────────
function AssignPlanModal({ onClose, onAssign, assigning }) {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billingInterval, setBillingInterval] = useState("month");

  useEffect(() => {
    api.get("/plans")
      .then(r => setPlans(r.data.data ?? r.data ?? []))
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ModalShell title={ut('assign_plan_title')} onClose={onClose}>
      <div style={{ display: "flex", gap: 6, marginBottom: 14, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 4 }}>
        {["month", "year"].map(iv => (
          <button key={iv} onClick={() => setBillingInterval(iv)}
            style={{ flex: 1, padding: "7px 0", border: "none", borderRadius: 6, background: billingInterval === iv ? "#fff" : "transparent", color: billingInterval === iv ? "#0f172a" : "#94a3b8", fontWeight: 700, fontSize: 12, cursor: "pointer", boxShadow: billingInterval === iv ? "0 1px 3px rgba(0,0,0,.1)" : "none", textTransform: "capitalize" }}>
            {iv === "year" ? ut('yearly') : ut('monthly')}
          </button>
        ))}
      </div>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {Array(3).fill(0).map((_, i) => <div key={i} style={{ height: 52, borderRadius: 8, background: "#f1f5f9" }} />)}
        </div>
      ) : plans.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px 0", color: "#94a3b8", fontSize: 13 }}>{ut('no_plans')}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 340, overflow: "auto" }}>
          {plans.map(p => {
            const price = billingInterval === "year" ? p.yearlyPrice : p.monthlyPrice;
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "#f8fafc", borderRadius: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: "#0f172a", textTransform: "capitalize" }}>{p.name}</span>
                    {!p.isActive && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", background: "#f1f5f9", padding: "1px 6px", borderRadius: 20 }}>{ut('inactive')}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>{Number(price) > 0 ? `${fmtNum(price)} ${p.currency ?? "DZD"} / ${billingInterval === "year" ? ut('per_year') : ut('per_month')}` : ut('free')}</div>
                </div>
                <button
                  disabled={assigning}
                  onClick={() => onAssign(p.id, billingInterval)}
                  style={{ padding: "6px 12px", border: "1px solid #e2e8f0", borderRadius: 7, background: "#fff", color: "#2563eb", cursor: assigning ? "not-allowed" : "pointer", fontSize: 11, fontWeight: 700, flexShrink: 0 }}
                >
                  {ut('assign')}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function UserShow() {
  const { t: i18t } = useTranslation();
  const ut = (k, o) => i18t(`userShow.${k}`, o);
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [toast, setToast]     = useState(null);
  const [acting, setActing]   = useState(false);
  const [storeStats, setStoreStats]   = useState({});
  const [statsLoading, setStatsLoading] = useState(false);
  const [wallet, setWallet]           = useState(null);
  const [walletAvailable, setWalletAvailable] = useState(false);
  const [walletLoading, setWalletLoading]     = useState(true);
  const [transactions, setTransactions]       = useState([]);
  const [txAvailable, setTxAvailable]         = useState(false);
  const [txLoading, setTxLoading]             = useState(true);
  const [showRecharge, setShowRecharge]       = useState(false);
  const [showMessage, setShowMessage]         = useState(false);
  const [messaging, setMessaging]             = useState(false);
  const [recharging, setRecharging]           = useState(false);
  const [showAssignTheme, setShowAssignTheme] = useState(false);
  const [assigning, setAssigning]             = useState(false);
  const [subscription, setSubscription]       = useState(null);
  const [subAvailable, setSubAvailable]       = useState(false);
  const [subLoading, setSubLoading]           = useState(true);
  const [showAssignPlan, setShowAssignPlan]   = useState(false);
  const [assigningPlan, setAssigningPlan]     = useState(false);
  const [showDelete, setShowDelete]           = useState(false);
  const [deleting, setDeleting]               = useState(false);

  const showToast = (msg, type = "success") => setToast({ msg, type });

  const load = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await api.get(`/admin/users/${id}`);
      setUser(res.data.data ?? res.data);
    } catch (err) {
      if (err?.response?.status === 404) setNotFound(true);
      else showToast(ut('load_failed'), "error");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const loadWallet = useCallback(async () => {
    setWalletLoading(true);
    try {
      const r = await api.get(`/admin/users/${id}/wallet`);
      setWallet(r.data.data ?? r.data);
      setWalletAvailable(true);
    } catch { setWalletAvailable(false); }
    setWalletLoading(false);

    setTxLoading(true);
    try {
      const r2 = await api.get(`/admin/users/${id}/transactions`);
      setTransactions(r2.data.data ?? r2.data ?? []);
      setTxAvailable(true);
    } catch { setTxAvailable(false); }
    setTxLoading(false);
  }, [id]);

  useEffect(() => { loadWallet(); }, [loadWallet]);

  const submitRecharge = async (amount, reason) => {
    setRecharging(true);
    try {
      await api.post(`/admin/users/${id}/wallet/recharge`, { amount, reason });
      showToast(ut('recharged'));
      setShowRecharge(false);
      loadWallet();
    } catch (err) {
      showToast(err?.response?.data?.message ?? ut('recharge_failed'), "error");
    }
    setRecharging(false);
  };

  const submitMessage = async (subject, body) => {
    setMessaging(true);
    try {
      const { data: c } = await api.post("/admin/campaigns", { subject, body, filters: { userIds: [id] } });
      const { data: r } = await api.post(`/admin/campaigns/${c.id}/send`, { size: 1 });
      if (r.sent > 0) { showToast(ut('msg_sent')); setShowMessage(false); }
      else showToast(r.failed > 0 ? ut('msg_failed') : ut('msg_unsub'), "error");
    } catch (err) {
      const m = err?.response?.data?.message;
      const text = Array.isArray(m) ? m[0] : m;
      showToast(text === "لا يوجد مستخدم بهذه الشروط" ? ut('msg_cannot') : (text ?? ut('msg_failed')), "error");
    }
    setMessaging(false);
  };

  const submitAssignTheme = async (themeId) => {
    setAssigning(true);
    try {
      await api.post(`/admin/users/${id}/theme`, { themeId });
      showToast(ut('theme_assigned'));
      setShowAssignTheme(false);
      load();
    } catch (err) {
      showToast(err?.response?.data?.message ?? ut('assign_failed'), "error");
    }
    setAssigning(false);
  };

  const loadSubscription = useCallback(async () => {
    setSubLoading(true);
    try {
      const r = await api.get(`/admin/users/${id}/subscription`);
      setSubscription(r.data.data ?? r.data);
      setSubAvailable(true);
    } catch { setSubAvailable(false); }
    setSubLoading(false);
  }, [id]);

  useEffect(() => { loadSubscription(); }, [loadSubscription]);

  const submitAssignPlan = async (planId, interval) => {
    setAssigningPlan(true);
    try {
      await api.post(`/admin/users/${id}/plan`, { planId, interval });
      showToast(ut('plan_assigned'));
      setShowAssignPlan(false);
      loadSubscription();
    } catch (err) {
      showToast(err?.response?.data?.message ?? ut('assign_failed'), "error");
    }
    setAssigningPlan(false);
  };

  const storeIds = user?.stores?.map(s => s.id).join(",") ?? "";
  useEffect(() => {
    if (!storeIds) { setStoreStats({}); return; }
    setStatsLoading(true);
    Promise.all(
      storeIds.split(",").map(sid =>
        api.get(`/admin/stores/${sid}/stats`).then(r => [sid, r.data]).catch(() => [sid, null])
      )
    ).then(entries => setStoreStats(Object.fromEntries(entries)))
      .finally(() => setStatsLoading(false));
  }, [storeIds]);

  const aggStats = { totalProducts: 0, totalOrders: 0, totalRevenue: 0, byStatus: {} };
  for (const s of Object.values(storeStats)) {
    if (!s) continue;
    aggStats.totalProducts += s.totalProducts ?? 0;
    aggStats.totalOrders += s.totalOrders ?? 0;
    aggStats.totalRevenue += Number(s.totalRevenue ?? 0);
    for (const [k, v] of Object.entries(s.byStatus ?? {})) aggStats.byStatus[k] = (aggStats.byStatus[k] ?? 0) + v;
  }

  const toggleVerify = async () => {
    setActing(true);
    try {
      await api.patch(`/admin/users/${id}/verify`);
      showToast(user.isVerified ? ut('now_unverified') : ut('now_verified'));
      load();
    } catch { showToast(ut('action_failed'), "error"); }
    setActing(false);
  };

  const deleteUser = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/users/${id}`);
      navigate("/users");
    } catch (err) {
      showToast(err?.response?.data?.message ?? ut('delete_failed'), "error");
      setDeleting(false);
    }
  };

  const changeRole = async (role) => {
    setActing(true);
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      showToast(ut('role_changed', { role }));
      load();
    } catch { showToast(ut('action_failed'), "error"); }
    setActing(false);
  };

  return (
    <>
      <style>{`
        @keyframes ush-slideUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes ush-fadeIn  { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
        @keyframes ush-modalIn { from{opacity:0;transform:scale(.96)} to{opacity:1;transform:scale(1)} }
        .ush-back:hover { background: #eff6ff !important; border-color: #93c5fd !important; color: #1d4ed8 !important; }
        .ush-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 18px; align-items: start; }
        @media (max-width: 900px) { .ush-grid { grid-template-columns: 1fr; } }
        .ush-scroll::-webkit-scrollbar { width: 6px; }
        .ush-scroll::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 20px; }
        .ush-scroll::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "ush-fadeIn .3s ease", width: "100%" }}>

        {/* ── Back ── */}
        <button onClick={() => navigate(-1)} className="ush-back"
          style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: "#64748b", cursor: "pointer", fontSize: 13, fontWeight: 600, transition: "all .15s" }}>
          <ArrowLeftIcon /> {ut('back')}
        </button>

        {loading ? (
          <div style={{ ...card, padding: 24, display: "flex", gap: 16, alignItems: "center" }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: "#f1f5f9" }} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ width: "40%", height: 16, borderRadius: 6, background: "#f1f5f9" }} />
              <div style={{ width: "25%", height: 12, borderRadius: 6, background: "#f1f5f9" }} />
            </div>
          </div>
        ) : notFound ? (
          <div style={{ ...card, padding: "60px 0", textAlign: "center", color: "#94a3b8" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>👤</div>
            {ut('not_found')}
          </div>
        ) : user && (
          <>
            {/* ── Header: identity ── */}
            <div style={{ ...card, padding: 24, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
              <Avatar name={user.username} />
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontSize: 19, fontWeight: 800, color: "#0f172a" }}>{user.username}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: 13, fontFamily: "monospace", marginTop: 2 }}>
                  <MailIcon /> {user.email}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  <RoleBadge role={user.role} />
                  <ProviderBadge provider={user.provider} />
                  <VerifiedBadge verified={user.isVerified} />
                </div>
              </div>
            </div>

            {/* ── Actions bar ── */}
            <div style={{ ...card, padding: "14px 24px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".06em", marginInlineEnd: 4 }}>{ut('actions')}</span>
              <button
                onClick={() => setShowAssignTheme(true)}
                style={{ padding: "9px 16px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: "#64748b", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, transition: "all .15s" }}
                onMouseEnter={e => { e.currentTarget.style.background = "#f5f3ff"; e.currentTarget.style.color = "#7c3aed"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; }}
              >
                <PaletteIcon /> {ut('assign_theme')}
              </button>
              <button
                onClick={() => setShowAssignPlan(true)}
                style={{ padding: "9px 16px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: "#64748b", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, transition: "all .15s" }}
                onMouseEnter={e => { e.currentTarget.style.background = "#eef2ff"; e.currentTarget.style.color = "#4f46e5"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; }}
              >
                <LayersIcon /> {ut('assign_plan')}
              </button>
              <button
                disabled={acting}
                onClick={toggleVerify}
                style={{ padding: "9px 16px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: "#64748b", cursor: acting ? "not-allowed" : "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, transition: "all .15s" }}
                onMouseEnter={e => { e.currentTarget.style.background = user.isVerified ? "#fee2e2" : "#dcfce7"; e.currentTarget.style.color = user.isVerified ? "#dc2626" : "#16a34a"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; }}
              >
                {user.isVerified ? <XIcon /> : <CheckIcon />} {user.isVerified ? ut('unverify') : ut('verify')}
              </button>
              <select
                disabled={acting}
                value={user.role}
                onChange={e => changeRole(e.target.value)}
                title={ut('change_role')}
                style={{ padding: "9px 12px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: "#64748b", cursor: acting ? "not-allowed" : "pointer", fontSize: 12, fontWeight: 700 }}
              >
                <option value="NORMAL_USER">{ut('r_user')}</option>
                <option value="SUPPORT">{ut('r_support')}</option>
                <option value="ADMIN">{ut('r_admin')}</option>
              </select>
              {user.role === "NORMAL_USER" && (
                <button
                  onClick={() => setShowMessage(true)}
                  style={{ padding: "9px 16px", border: "1px solid #bfdbfe", borderRadius: 8, background: "#fff", color: "#2563eb", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
                >
                  <MailIcon /> {ut('send_msg')}
                </button>
              )}
              {user.role !== "ADMIN" && (
                <button
                  onClick={() => setShowDelete(true)}
                  style={{ marginInlineStart: "auto", padding: "9px 16px", border: "1px solid #fecaca", borderRadius: 8, background: "#fff", color: "#dc2626", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, transition: "all .15s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#fee2e2"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#fff"; }}
                >
                  <XIcon /> {ut('delete_title')}
                </button>
              )}
            </div>

            {/* ── Wallet ── */}
            <div style={{ ...card, padding: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap", background: "linear-gradient(135deg,#f0fdf4,#f8fafc)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: "#dcfce7", color: "#16a34a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <WalletIcon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".06em" }}>{ut('wallet_balance')}</div>
                  {walletLoading ? (
                    <div style={{ width: 90, height: 22, borderRadius: 6, background: "#e2e8f0", marginTop: 4 }} />
                  ) : walletAvailable ? (
                    <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a" }}>{fmtNum(wallet?.balance)} {wallet?.currency ?? "DZD"}</div>
                  ) : (
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#cbd5e1" }} title={ut('wallet_load_failed')}>{ut('na')}</div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowRecharge(true)}
                style={{ padding: "10px 18px", border: "none", borderRadius: 9, background: "#16a34a", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
                onMouseEnter={e => e.currentTarget.style.background = "#15803d"}
                onMouseLeave={e => e.currentTarget.style.background = "#16a34a"}
              >
                <PlusIcon size={14} /> {ut('recharge_wallet')}
              </button>
            </div>

            {/* ── Plan ── */}
            <div style={{ ...card, padding: 20, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap", background: "linear-gradient(135deg,#eef2ff,#f8fafc)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: "#e0e7ff", color: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <LayersIcon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".06em" }}>{ut('current_plan')}</div>
                  {subLoading ? (
                    <div style={{ width: 110, height: 22, borderRadius: 6, background: "#e2e8f0", marginTop: 4 }} />
                  ) : subAvailable && subscription ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                      <span style={{ fontSize: 22, fontWeight: 800, color: "#4f46e5", textTransform: "capitalize" }}>{subscription.plan?.name ?? "—"}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>· {subscription.interval}ly · expires {fmtDate(subscription.endDate)}</span>
                    </div>
                  ) : (
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#cbd5e1" }} title={ut('sub_load_failed')}>{ut('na')}</div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowAssignPlan(true)}
                style={{ padding: "10px 18px", border: "none", borderRadius: 9, background: "#4f46e5", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}
                onMouseEnter={e => e.currentTarget.style.background = "#4338ca"}
                onMouseLeave={e => e.currentTarget.style.background = "#4f46e5"}
              >
                <LayersIcon size={14} /> {subscription ? ut('change_plan') : ut('assign_plan')}
              </button>
            </div>

            {/* ── Info grid ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <InfoBox icon={<PhoneIcon />} label={ut('phone')} value={user.phone ?? "—"} />
              <InfoBox icon={<CalendarIcon />} label={ut('joined')} value={fmtDate(user.createdAt)} />
              <InfoBox icon={<StoreIcon />} label={ut('stores')} value={user.stores?.length ?? 0} />
              <InfoBox icon={<UserIcon />} label={ut('user_id')} value={<span style={{ fontFamily: "monospace", fontSize: 12 }}>{user.id}</span>} />
            </div>

            {/* ── Left: stats + wallet · Right: stores ── */}
            <div className="ush-grid">
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {/* ── Store statistics (aggregated across all stores) ── */}
                {user.stores?.length > 0 && (
                  <div style={{ ...card, padding: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 12 }}>{ut('store_stats')}</div>
                    {statsLoading ? (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                        {Array(3).fill(0).map((_, i) => <div key={i} style={{ height: 58, borderRadius: 10, background: "#f1f5f9" }} />)}
                      </div>
                    ) : (
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
                          <StatBox label={ut('products')} value={fmtNum(aggStats.totalProducts)} color="#2563eb" />
                          <StatBox label={ut('orders')} value={fmtNum(aggStats.totalOrders)} color="#d97706" />
                          <StatBox label={ut('revenue')} value={`${fmtNum(aggStats.totalRevenue)} DZD`} color="#16a34a" />
                        </div>
                        {Object.entries(aggStats.byStatus).some(([, v]) => v > 0) && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 4 }}>
                            {Object.entries(aggStats.byStatus).filter(([, v]) => v > 0).map(([status, count]) => (
                              <span key={status} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: `${STATUS_COLORS[status] ?? "#64748b"}18`, color: STATUS_COLORS[status] ?? "#64748b" }}>
                                {status} · {count}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* ── Wallet transactions ── */}
                <div style={{ ...card, padding: 20 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a", marginBottom: 12 }}>{ut('transactions')}</div>
                  {txLoading ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {Array(3).fill(0).map((_, i) => <div key={i} style={{ height: 40, borderRadius: 8, background: "#f1f5f9" }} />)}
                    </div>
                  ) : !txAvailable ? (
                    <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 13 }}>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>💳</div>
                      {ut('tx_failed')}
                    </div>
                  ) : transactions.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 13 }}>{ut('no_tx')}</div>
                  ) : (
                    <div className="ush-scroll" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
                      {transactions.map((t, i) => (
                        <div key={t.id ?? i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: "#f8fafc", borderRadius: 8, fontSize: 13 }}>
                          <div>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{t.type ? i18t(`ledger.t_${t.type}`, { defaultValue: t.type }) : (t.description ?? ut('transaction'))}</div>
                            <div style={{ fontSize: 11, color: "#94a3b8" }}>{fmtDate(t.createdAt)}</div>
                          </div>
                          <span style={{ fontWeight: 700, color: Number(t.amount ?? 0) < 0 ? "#dc2626" : "#16a34a" }}>
                            {Number(t.amount ?? 0) > 0 ? "+" : ""}{fmtNum(t.amount)} {t.currency ?? "DZD"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Stores ── */}
              <div style={{ ...card, padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{ut('stores')}</div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", background: "#f1f5f9", padding: "2px 8px", borderRadius: 20 }}>{user.stores?.length ?? 0}</span>
                </div>
                {user.stores?.length > 0 ? (
                  <div className="ush-scroll" style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 540, overflowY: "auto", paddingRight: 4 }}>
                    {user.stores.map((s, i) => {
                      const stats = storeStats[s.id];
                      return (
                        <div key={s.id ?? i} style={{ padding: "10px 12px", background: "#f8fafc", borderRadius: 8, fontSize: 13 }}>
                          <div style={{ fontWeight: 600, color: "#0f172a" }}>{s.name ?? s.title ?? ut('store_n', { n: s.id ?? i + 1 })}</div>
                          {s.id && <div style={{ fontSize: 10, color: "#94a3b8", fontFamily: "monospace", marginTop: 2 }}>{s.id}</div>}
                          {s.domains?.length > 0 && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
                              {[...s.domains].sort((a, b) => Number(b.isSub) - Number(a.isSub)).map(d => (
                                <a key={d.id} href={`https://${d.domain}`} target="_blank" rel="noreferrer" dir="ltr"
                                  title={d.isActive ? ut('domain_active') : ut('domain_inactive')}
                                  style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: d.isActive ? "#1d4ed8" : "#94a3b8", textDecoration: "none", alignSelf: "flex-end" }}>
                                  {!d.isSub && <span style={{ fontSize: 10, fontWeight: 700, color: "#7c3aed", background: "#f5f3ff", padding: "1px 6px", borderRadius: 10 }}>{ut('custom_domain')}</span>}
                                  {d.domain}
                                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: d.isActive ? "#16a34a" : "#cbd5e1", flexShrink: 0 }} />
                                </a>
                              ))}
                            </div>
                          )}
                          {stats && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 6, fontSize: 11, color: "#64748b" }}>
                              <span>{ut('n_products', { n: fmtNum(stats.totalProducts) })}</span>
                              <span>{ut('n_orders', { n: fmtNum(stats.totalOrders) })}</span>
                              <span>{fmtNum(stats.totalRevenue)} DZD</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "24px 0", color: "#94a3b8", fontSize: 13 }}>{ut('no_stores')}</div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      {showRecharge && <RechargeModal onClose={() => setShowRecharge(false)} onSubmit={submitRecharge} loading={recharging} />}
      {showAssignTheme && <AssignThemeModal onClose={() => setShowAssignTheme(false)} onAssign={submitAssignTheme} assigning={assigning} />}
      {showMessage && user && <MessageModal email={user.email} onClose={() => setShowMessage(false)} onSubmit={submitMessage} loading={messaging} />}
      {showDelete && user && <DeleteUserModal email={user.email} onClose={() => setShowDelete(false)} onConfirm={deleteUser} loading={deleting} />}
      {showAssignPlan && <AssignPlanModal onClose={() => setShowAssignPlan(false)} onAssign={submitAssignPlan} assigning={assigningPlan} />}
    </>
  );
}
