import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: { "Content-Type": "application/json" },
});

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 18, stroke = "currentColor", fill = "none" }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
    </svg>
);
const SearchIcon = () => <Icon d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />;
const PlusIcon = () => <Icon d="M12 5v14M5 12h14" />;
const TrashIcon = () => <Icon d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />;
const EditIcon = () => <Icon d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />;
const TagIcon = () => <Icon d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" />;
const ChevronIcon = ({ dir = "right" }) => <Icon d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />;
const XIcon = () => <Icon d="M18 6 6 18M6 6l12 12" />;
const GridIcon = () => <Icon d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />;
const ListIcon = () => <Icon d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />;
const SlidersIcon = () => <Icon d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />;
const CrownIcon = () => <Icon d="M2 20h20M5 20V9l7-5 7 5v11M9 20v-5h6v5" />;
const CheckIcon = () => <Icon d="M20 6 9 17l-5-5" />;
const NoteIcon = () => <Icon d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" />;

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
    useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
    const colors = { success: "#22c55e", error: "#ef4444", warning: "#f59e0b" };
    return (
        <div className="m-toast" style={{
            position: "fixed", bottom: 24, right: 24, zIndex: 9999,
            display: "flex", alignItems: "center", gap: 10,
            padding: "12px 18px", background: colors[type] ?? colors.warning,
            color: "#fff", borderRadius: 10, fontSize: 14, fontWeight: 500,
            boxShadow: "0 8px 24px rgba(0,0,0,.2)", animation: "tm-slideUp .25s ease",
        }}>
            {msg}
            <button onClick={onClose} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", opacity: .8, padding: 0 }}><XIcon /></button>
        </div>
    );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, wide }) {
    return (
        <div
            className="m-sheet"
            style={{ position: "fixed", inset: 0, background: "rgba(15,17,23,.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(4px)" }}
            onClick={e => e.target === e.currentTarget && onClose()}
        >
            <div className="m-sheet-card" style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: wide ? 720 : 540, maxHeight: "92vh", overflow: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.15)", animation: "tm-modalIn .2s ease" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #f1f5f9" }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{title}</h2>
                    <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 4, borderRadius: 6 }}><XIcon /></button>
                </div>
                <div className="m-pad" style={{ padding: 24 }}>{children}</div>
            </div>
        </div>
    );
}

// ─── Form helpers ─────────────────────────────────────────────────────────────
const inp = {
    width: "100%", padding: "9px 11px", background: "#f8fafc",
    border: "1px solid #e2e8f0", borderRadius: 8, color: "#0f172a",
    fontSize: 14, outline: "none", boxSizing: "border-box",
};

function Field({ label, required, children }) {
    return (
        <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 5, textTransform: "uppercase", letterSpacing: ".06em" }}>
                {label}{required && <span style={{ color: "#3b82f6", marginLeft: 3 }}>*</span>}
            </label>
            {children}
        </div>
    );
}

// ─── ThemeForm ────────────────────────────────────────────────────────────────
// المجالات: أساسي واحد (فارغ = عام يناسب الكل) + ثانوية بلا حد — بدل «النوع» تدريجياً
function NichePicker({ niches, nicheId, secondary, onChange }) {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);
    const [q, setQ] = useState("");
    const shown = niches.filter(n => n.id !== nicheId && (!q || `${n.name_ar} ${n.name_en} ${n.name_fr}`.toLowerCase().includes(q.toLowerCase())));
    const toggle = id => onChange(secondary.includes(id) ? secondary.filter(x => x !== id) : [...secondary, id]);
    return (
        <>
            <Field label={th('primary_niche')}>
                <select style={inp} value={nicheId || ""} onChange={e => onChange(secondary.filter(x => x !== e.target.value), e.target.value || null)}>
                    <option value="">{th('general')}</option>
                    {niches.map(n => <option key={n.id} value={n.id}>{n.icon} {n.name_en} — {n.name_ar}</option>)}
                </select>
            </Field>
            <Field label={th('secondary', { n: secondary.length })}>
                <input style={{ ...inp, marginBottom: 8 }} value={q} onChange={e => setQ(e.target.value)} placeholder={th('search_niches')} />
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxHeight: 150, overflowY: "auto" }}>
                    {shown.map(n => {
                        const on = secondary.includes(n.id);
                        return (
                            <button type="button" key={n.id} onClick={() => toggle(n.id)}
                                style={{ padding: "5px 10px", borderRadius: 16, border: "1px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", borderColor: on ? "#2563eb" : "#e2e8f0", background: on ? "#eff6ff" : "#fff", color: on ? "#2563eb" : "#475569" }}>
                                {n.icon} {n.name_en}{on ? " ✓" : ""}
                            </button>
                        );
                    })}
                </div>
            </Field>
        </>
    );
}

function ThemeForm({ initial = {}, niches = [], onSubmit, loading }) {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);
    const [f, setF] = useState({
        name_en: "", name_ar: "", name_fr: "", slug: "", price: 0,
        desc_en: "", desc_ar: "", desc_fr: "", imageUrl: "", tag: "",
        ...initial,
        ownerEmail: initial.ownerEmail ?? "",
        isTesting: !!initial.isTesting,
        nicheId: initial.nicheId ?? null,
        secondaryNicheIds: (initial.secondaryNiches ?? []).map(n => n.id),
    });
    const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));
    const handleSubmit = e => {
        e.preventDefault();
        // الحقول المسموح بإرسالها فقط (لا علاقات ولا id)
        // النوع (typeId) لم يعد يُرسل: المجالات وزر التجربة والبريد حلّت محله
        const { niche: _n, secondaryNiches: _s, type: _t, typeId: _ty, themePlans: _p, themeUsers: _u, id: _id, nicheMatch: _m, ...body } = f;
        onSubmit({ ...body, price: Number(f.price), tag: f.tag ? (Array.isArray(f.tag) ? f.tag : String(f.tag).split(",").map(t => t.trim()).filter(Boolean)) : [] });
    };
    const col2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 };
    const ta = { ...inp, resize: "vertical", minHeight: 72 };

    return (
        <form onSubmit={handleSubmit}>
            <div className="m-stack" style={col2}>
                <Field label={th('name_en')} required><input style={inp} value={f.name_en} onChange={set("name_en")} required /></Field>
                <Field label={th('name_ar')}><input style={inp} value={f.name_ar} onChange={set("name_ar")} dir="rtl" /></Field>
            </div>
            <div className="m-stack" style={col2}>
                <Field label={th('name_fr')}><input style={inp} value={f.name_fr} onChange={set("name_fr")} /></Field>
                <Field label={th('slug')} required><input style={inp} value={f.slug} onChange={set("slug")} required /></Field>
            </div>
            <div className="m-stack" style={col2}>
                <Field label={th('price')} required>
                    <input style={inp} type="number" step="0.01" min="0" value={f.price} onChange={set("price")} required />
                </Field>
            </div>
            {/* ثيم مخصص: بريد التاجر ← يراه ويثبّته هو فقط. التجربة: مخفي عن كل التجار */}
            <div className="m-stack" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end" }}>
                <Field label={th('owner')}>
                    <input style={inp} type="email" dir="ltr" value={f.ownerEmail || ""} onChange={set("ownerEmail")} placeholder="merchant@email.com" />
                </Field>
                <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", marginBottom: 12, border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 13, fontWeight: 700, color: f.isTesting ? "#b45309" : "#475569", background: f.isTesting ? "#fffbeb" : "#fff", cursor: "pointer" }}>
                    <input type="checkbox" checked={f.isTesting} onChange={e => setF(p => ({ ...p, isTesting: e.target.checked }))} />
                    {th('testing')}
                </label>
            </div>
            <NichePicker niches={niches} nicheId={f.nicheId} secondary={f.secondaryNicheIds}
                onChange={(secondary, primary) => setF(p => ({ ...p, secondaryNicheIds: secondary, ...(primary !== undefined ? { nicheId: primary } : {}) }))} />
            <Field label={th('image_url')}>
                <input style={inp} type="url" value={f.imageUrl} onChange={set("imageUrl")} placeholder="https://…" />
            </Field>
            <Field label={th('desc_en')}>
                <textarea style={ta} value={f.desc_en} onChange={set("desc_en")} />
            </Field>
            <div className="m-stack" style={col2}>
                <Field label={th('desc_ar')}><textarea style={ta} value={f.desc_ar} onChange={set("desc_ar")} dir="rtl" /></Field>
                <Field label={th('desc_fr')}><textarea style={ta} value={f.desc_fr} onChange={set("desc_fr")} /></Field>
            </div>
            <Field label={th('tags')}>
                <input style={inp} value={Array.isArray(f.tag) ? f.tag.join(", ") : f.tag} onChange={set("tag")} placeholder="tag1, tag2, …" />
            </Field>
            <button
                type="submit" disabled={loading}
                style={{ width: "100%", padding: "11px 0", marginTop: 6, background: loading ? "#cbd5e1" : "#2563eb", border: "none", borderRadius: 8, color: "#fff", fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer" }}
            >
                {loading ? th('saving') : th('save')}
            </button>
        </form>
    );
}

// ─── ThemePlanModal ───────────────────────────────────────────────────────────
function ThemePlanModal({ theme, plans, onClose, onToast }) {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);
    const [assignedPlanIds, setAssignedPlanIds] = useState([]);
    const [toggling, setToggling] = useState(null); // planId being toggled    

    // جلب الخطط المرتبطة بهذا الثيم
    // جلب الخطط المرتبطة بهذا الثيم
    useEffect(() => {
        api.get(`/admin/theme/${theme.id}/plans`)
            .then(res => {
                console.log("Data from backend:", res.data);

                // 1. تصفية الخطط المرتبطة فقط (isAssigned === true)
                // 2. استخراج الـ ID الخاص بها
                const assignedIds = (res.data ?? [])
                    .filter(plan => plan.isAssigned === true)
                    .map(plan => plan.planId);

                setAssignedPlanIds(assignedIds);
            })
            .catch(() => onToast(th('plans_load_failed'), "error"));
    }, [theme.id]);

    const handleToggle = async (planId) => {
        const isAssigned = assignedPlanIds.includes(planId);
        setToggling(planId);
        try {
            if (isAssigned) {
                await api.delete(`/admin/theme/${theme.id}/plans/${planId}`);
                setAssignedPlanIds(prev => prev.filter(id => id !== planId));
                onToast(th('removed'));
            } else {
                await api.post(`/admin/theme/${theme.id}/plans`, { planId });
                setAssignedPlanIds(prev => [...prev, planId]);
                onToast(th('added'));
            }
        } catch {
            onToast(th('assign_failed'), "error");
        } finally {
            setToggling(null);
        }
    };

    return (
        <Modal title={th('plan_access_title', { name: theme.name_en || theme.slug })} onClose={onClose}>
            {/* Theme preview strip */}
            <div style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 14px", background: "#f8fafc", borderRadius: 10,
                border: "1px solid #e2e8f0", marginBottom: 20,
            }}>
                {theme.imageUrl && (
                    <img src={theme.imageUrl} alt="" style={{ width: 40, height: 40, borderRadius: 6, objectFit: "cover" }}
                        onError={e => { e.target.style.display = "none"; }} />
                )}
                <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{theme.name_en}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>{theme.slug}</div>
                </div>
                <div style={{ marginInlineStart: "auto", fontWeight: 800, fontSize: 15, color: "#2563eb" }}>
                    ${Number(theme.price).toFixed(2)}
                </div>
            </div>

            <p style={{ fontSize: 12, color: "#64748b", marginBottom: 16, lineHeight: 1.6 }}>
                {th('plan_access_hint')}
            </p>

            {plans.length === 0 ? (
                <div style={{ textAlign: "center", padding: "32px 0", color: "#94a3b8", fontSize: 13 }}>
                    {th('no_plans')}
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {plans.map(plan => {
                        const isAssigned = assignedPlanIds.includes(plan.id);
                        const isLoading = toggling === plan.id;
                        return (
                            <div
                                key={plan.id}
                                onClick={() => !isLoading && handleToggle(plan.id)}
                                style={{
                                    display: "flex", alignItems: "center", gap: 14,
                                    padding: "14px 16px", borderRadius: 10, cursor: "pointer",
                                    border: `1.5px solid ${isAssigned ? "#6366f1" : "#e2e8f0"}`,
                                    background: isAssigned ? "#eef2ff" : "#fff",
                                    transition: "all .15s",
                                    opacity: isLoading ? 0.6 : 1,
                                }}
                            >
                                {/* Crown icon */}
                                <div style={{
                                    width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    background: isAssigned ? "#6366f1" : "#f1f5f9",
                                    color: isAssigned ? "#fff" : "#94a3b8",
                                    transition: "all .15s",
                                }}>
                                    <CrownIcon />
                                </div>

                                {/* Plan info */}
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{plan.name}</div>
                                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                                        {Number(plan.monthlyPrice) > 0
                                            ? th('per_mo', { price: Number(plan.monthlyPrice).toFixed(2) })
                                            : th('free_plan')
                                        }
                                        {Number(plan.yearlyPrice) > 0 && th('per_yr', { price: Number(plan.yearlyPrice).toFixed(2) })}
                                    </div>
                                </div>

                                {/* Toggle indicator */}
                                {isLoading ? (
                                    <div style={{ width: 22, height: 22, borderRadius: "50%", border: "2px solid #6366f1", borderTopColor: "transparent", animation: "tm-spin .6s linear infinite", flexShrink: 0 }} />
                                ) : (
                                    <div style={{
                                        width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        background: isAssigned ? "#6366f1" : "#f1f5f9",
                                        border: `1.5px solid ${isAssigned ? "#6366f1" : "#e2e8f0"}`,
                                        color: "#fff", transition: "all .15s",
                                    }}>
                                        {isAssigned && <CheckIcon />}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <div style={{ marginTop: 20, padding: "12px 14px", background: "#fffbeb", borderRadius: 8, border: "1px solid #fde68a" }}>
                <p style={{ margin: 0, fontSize: 11, color: "#92400e", lineHeight: 1.6 }}>
                    <strong>{th('note')}</strong> {th('note_text', { price: `$${Number(theme.price).toFixed(2)}` })}
                </p>
            </div>
        </Modal>
    );
}

// ─── ThemeCard ────────────────────────────────────────────────────────────────
// ─── ملاحظات الثيم للتاجر (تظهر في إطار الثيم المفعّل بلوحة التحكم) ───
function ThemeNotesModal({ theme, onClose, onToast }) {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);
    const [notes, setNotes] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get(`/admin/themes/${theme.id}/notes`)
            .then(res => setNotes((res.data ?? []).map(n => ({ text_ar: n.text_ar, text_fr: n.text_fr, text_en: n.text_en }))))
            .catch(() => { setNotes([]); onToast(th('notes_load_failed'), "error"); });
    }, [theme.id]);

    const set = (i, k, v) => setNotes(ns => ns.map((n, j) => (j === i ? { ...n, [k]: v } : n)));
    const move = (i, d) => setNotes(ns => { const a = [...ns]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
    const save = async () => {
        setSaving(true);
        try {
            await api.put(`/admin/themes/${theme.id}/notes`, { notes: notes.map((n, i) => ({ ...n, sortOrder: i })) });
            onToast(th('notes_saved'), "success");
            onClose();
        } catch { onToast(th('notes_save_failed'), "error"); }
        finally { setSaving(false); }
    };

    const inp = { width: "100%", padding: "8px 10px", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 13, fontFamily: "inherit", resize: "vertical" };
    return (
        <Modal title={th('notes_title', { name: theme.name_en || theme.slug })} onClose={onClose} wide>
            <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px" }}>{th('notes_hint')}</p>
            {notes === null ? <p style={{ fontSize: 13, color: "#94a3b8" }}>…</p> : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {notes.map((n, i) => (
                        <div key={i} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                            <textarea rows={2} dir="rtl" placeholder="العربية" value={n.text_ar} onChange={e => set(i, "text_ar", e.target.value)} style={inp} />
                            <textarea rows={2} dir="ltr" placeholder="Français" value={n.text_fr} onChange={e => set(i, "text_fr", e.target.value)} style={inp} />
                            <textarea rows={2} dir="ltr" placeholder="English" value={n.text_en} onChange={e => set(i, "text_en", e.target.value)} style={inp} />
                            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} style={{ padding: "4px 10px", border: "1px solid #e2e8f0", borderRadius: 6, background: "#fff", cursor: "pointer" }}>↑</button>
                                <button type="button" onClick={() => move(i, 1)} disabled={i === notes.length - 1} style={{ padding: "4px 10px", border: "1px solid #e2e8f0", borderRadius: 6, background: "#fff", cursor: "pointer" }}>↓</button>
                                <button type="button" onClick={() => setNotes(ns => ns.filter((_, j) => j !== i))} style={{ padding: "4px 10px", border: "1px solid #fecaca", borderRadius: 6, background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}><TrashIcon /></button>
                            </div>
                        </div>
                    ))}
                    <button type="button" onClick={() => setNotes(ns => [...ns, { text_ar: "", text_fr: "", text_en: "" }])}
                        style={{ padding: "9px 0", border: "1px dashed #93c5fd", borderRadius: 8, background: "#eff6ff", color: "#2563eb", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>
                        + {th('notes_add')}
                    </button>
                    <button type="button" onClick={save} disabled={saving}
                        style={{ padding: "10px 0", border: "none", borderRadius: 8, background: "#2563eb", color: "#fff", fontWeight: 800, fontSize: 14, cursor: "pointer", opacity: saving ? .6 : 1 }}>
                        {saving ? "…" : th('notes_save')}
                    </button>
                </div>
            )}
        </Modal>
    );
}

function ThemeCard({ theme, onEdit, onDelete, toggleActive, onManagePlans, onNotes }) {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);

    const btnBase = {
        flex: 1, padding: "7px 0", background: "#f8fafc", border: "1px solid #e2e8f0",
        borderRadius: 8, color: "#475569", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        gap: 6, fontSize: 12, fontWeight: 600, transition: "all .15s",
    };

    return (
        <div
            style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, overflow: "hidden", transition: "box-shadow .2s, transform .2s" }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 8px 24px rgba(37,99,235,.1)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "translateY(0)"; }}
        >
            <div style={{ position: "relative", height: 148, background: "#f1f5f9", overflow: "hidden" }}>
                {theme.imageUrl
                    ? <img src={theme.imageUrl} alt={theme.name_en} style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { e.target.style.display = "none"; }} />
                    : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#cbd5e1" }}><TagIcon /></div>
                }
                {/* المجال الأساسي (أو «عام») + عدد الثانوية */}
                <span title={(theme.secondaryNiches ?? []).map(n => n.name_en).join(", ")} style={{ position: "absolute", top: 8, left: 8, background: theme.niche ? "#2563eb" : "#64748b", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20 }}>
                    {theme.niche ? `${theme.niche.icon} ${theme.niche.name_en}` : "🌐 General"}{theme.secondaryNiches?.length ? ` +${theme.secondaryNiches.length}` : ""}
                </span>
                {(theme.isTesting || theme.ownerEmail) && (
                    <span title={theme.ownerEmail || ""} style={{ position: "absolute", bottom: 8, left: 8, maxWidth: "85%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", background: theme.isTesting ? "#f59e0b" : "#7c3aed", color: "#fff", fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20 }}>
                        {theme.isTesting ? th('testing_badge') : `👤 ${theme.ownerEmail}`}
                    </span>
                )}
            </div>

            <div style={{ padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {theme.name_en || theme.name_ar}
                        </div>
                        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, fontFamily: "monospace" }}>{theme.slug}</div>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#2563eb", flexShrink: 0 }}>
                        ${Number(theme.price).toFixed(2)}
                    </div>
                </div>
                {theme.desc_en && (
                    <p style={{ margin: "8px 0 0", fontSize: 12, color: "#64748b", lineHeight: 1.55, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {theme.desc_en}
                    </p>
                )}

                {/* Row 1: Edit + Active toggle */}
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button
                        onClick={() => onEdit(theme)}
                        style={btnBase}
                        onMouseEnter={e => { e.currentTarget.style.background = "#dbeafe"; e.currentTarget.style.borderColor = "#93c5fd"; e.currentTarget.style.color = "#1d4ed8"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#475569"; }}
                    >
                        <EditIcon /> {th('edit')}
                    </button>

                    <button
                        onClick={() => toggleActive(theme.id, theme.isActive)}
                        style={{
                            display: "flex", alignItems: "center", gap: 6,
                            padding: "7px 14px", flex: 1, justifyContent: "center",
                            background: theme.isActive ? "#f0fdf4" : "#f8fafc",
                            border: `1px solid ${theme.isActive ? "#bbf7d0" : "#e2e8f0"}`,
                            borderRadius: 20, color: theme.isActive ? "#16a34a" : "#64748b",
                            fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all .2s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-1px)"; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                    >
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: theme.isActive ? "#22c55e" : "#94a3b8", display: "inline-block" }} />
                        {theme.isActive ? th('active') : th('inactive')}
                    </button>

                    <button
                        onClick={() => onDelete(theme.id)}
                        style={{ padding: "7px 12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, color: "#475569", cursor: "pointer", transition: "all .15s" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "#fee2e2"; e.currentTarget.style.borderColor = "#fca5a5"; e.currentTarget.style.color = "#dc2626"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#475569"; }}
                    >
                        <TrashIcon />
                    </button>
                </div>

                {/* Row 2: Manage Plans */}
                <button
                    onClick={() => onManagePlans(theme)}
                    style={{
                        width: "100%", marginTop: 8, padding: "7px 0",
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                        background: "#faf5ff", border: "1px solid #e9d5ff",
                        borderRadius: 8, color: "#7c3aed", fontSize: 12, fontWeight: 700,
                        cursor: "pointer", transition: "all .15s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = "#ede9fe"; e.currentTarget.style.borderColor = "#c4b5fd"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "#faf5ff"; e.currentTarget.style.borderColor = "#e9d5ff"; }}
                >
                    <CrownIcon size={16} /> {th('manage_plans')}
                </button>

                {/* ملاحظات للتاجر */}
                <button onClick={() => onNotes(theme)}
                    style={{ width: "100%", marginTop: 8, padding: "7px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                        background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, color: "#2563eb", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    <NoteIcon /> {th('notes_button')}
                </button>
            </div>
        </div>
    );
}

// ─── Stat Chip ────────────────────────────────────────────────────────────────
function Stat({ label, value, accent }) {
    return (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 18px", display: "flex", flexDirection: "column", gap: 2, minWidth: 90 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: ".08em" }}>{label}</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: accent ?? "#0f172a" }}>{value}</span>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ThemePage() {
    const { t: i18t } = useTranslation();
    const th = (k, o) => i18t(`themeAdmin.${k}`, o);
    const [themes, setThemes] = useState([]);
    const [plans, setPlans] = useState([]);
    const [meta, setMeta] = useState({ totalItems: 0, totalPages: 1, currentPage: 1 });
    const [query, setQuery] = useState("");
    const [filterType, setFilterType] = useState("");
    const [niches, setNiches] = useState([]);
    const [filterNiche, setFilterNiche] = useState("");
    const [page, setPage] = useState(1);
    const LIMIT = 12;

    const [loading, setLoading] = useState(false);
    const [viewMode, setViewMode] = useState("grid");
    const [modal, setModal] = useState(null);   // "create" | "edit" | "type" | "plans"
    const [editing, setEditing] = useState(null);
    const [planTarget, setPlanTarget] = useState(null);
    const [toast, setToast] = useState(null);
    const [saving, setSaving] = useState(false);

    const showToast = (msg, type = "success") => setToast({ msg, type });


    const loadNiches = useCallback(async () => {
        try { const res = await api.get("/niches"); const d = res.data?.data ?? res.data; setNiches(Array.isArray(d) ? [...d].sort((a, b) => a.name_en.localeCompare(b.name_en)) : []); }
        catch { /* silent */ }
    }, []);

    // جلب كل الخطط للـ plan assignment modal
    const loadPlans = useCallback(async () => {
        try { const res = await api.get("/plans"); setPlans(res.data ?? []); }
        catch { /* silent — plans optional */ }
    }, []);

    const loadThemes = useCallback(async () => {
        setLoading(true);
        try {
            const params = { page, limit: LIMIT, isAdmin: true };
            if (query) params.query = query;
            if (filterNiche) params.niche = filterNiche;
            const res = await api.get("/theme/admin-list", { params });
            setThemes(res.data.data ?? []);
            setMeta(res.data.meta ?? { totalItems: 0, totalPages: 1, currentPage: 1 });
        } catch { showToast(th('load_failed'), "error"); }
        finally { setLoading(false); }
    }, [query, filterType, filterNiche, page]);

    useEffect(() => { loadPlans(); loadNiches(); }, [loadPlans, loadNiches]);
    useEffect(() => { loadThemes(); }, [loadThemes]);
    useEffect(() => {
        const t = setTimeout(() => setPage(1), 350);
        return () => clearTimeout(t);
    }, [query, filterType]);

    const handleCreate = async dto => {
        setSaving(true);
        try { await api.post("/theme", [dto]); showToast(th('created')); setModal(null); loadThemes(); }
        catch { showToast(th('create_failed'), "error"); }
        setSaving(false);
    };

    const handleUpdate = async dto => {
        setSaving(true);
        try { await api.patch(`/theme/${editing.id}`, dto); showToast(th('updated')); setModal(null); setEditing(null); loadThemes(); }
        catch { showToast(th('update_failed'), "error"); }
        setSaving(false);
    };

    const handleDelete = async id => {
        if (!confirm(th('delete_q'))) return;
        try { await api.delete(`/admin/theme/${id}`); showToast(th('deleted')); loadThemes(); }
        catch { showToast(th('delete_failed'), "error"); }
    };

    const handleToggle = async (id, currentStatus) => {
        if (!confirm(currentStatus ? th('deactivate_q') : th('activate_q'))) return;
        try { await api.patch(`/theme/${id}`, { isActive: !currentStatus }); showToast(!currentStatus ? th('activated') : th('deactivated')); loadThemes(); }
        catch { showToast(th('update_failed'), "error"); }
    };

    const openPlanModal  = (theme) => { setPlanTarget(theme); setModal("plans"); };
    const openNotesModal = (theme) => { setPlanTarget(theme); setModal("notes"); };

    const btnPrimary = {
        padding: "9px 18px", background: "#2563eb", border: "none", borderRadius: 8,
        color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer",
        display: "flex", alignItems: "center", gap: 7,
        boxShadow: "0 2px 8px rgba(37,99,235,.2)",
    };
    const btnOutline = active => ({
        padding: "8px 10px", border: "1px solid",
        borderColor: active ? "#2563eb" : "#e2e8f0",
        borderRadius: 8,
        background: active ? "#eff6ff" : "#fff",
        color: active ? "#2563eb" : "#94a3b8",
        cursor: "pointer",
    });

    return (
        <>
            <style>{`
                @keyframes tm-slideUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
                @keyframes tm-modalIn { from{opacity:0;transform:scale(.96)}       to{opacity:1;transform:scale(1)}    }
                @keyframes tm-fadeIn  { from{opacity:0}                             to{opacity:1}                       }
                @keyframes tm-spin    { to{transform:rotate(360deg)} }
            `}</style>

            <div style={{ display: "flex", flexDirection: "column", gap: 18, animation: "tm-fadeIn .3s ease" }}>

                {/* ── Toolbar ── */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
                        <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8", pointerEvents: "none" }}><SearchIcon /></span>
                        <input
                            value={query} onChange={e => setQuery(e.target.value)}
                            placeholder={th('search')}
                            style={{ ...inp, paddingLeft: 36, width: "100%", maxWidth: 340 }}
                        />
                    </div>

                    {/* فلتر بالمجال فقط (أساسي أو ثانوي) — قائمة منسدلة */}
                    <select className="m-full" value={filterNiche} onChange={e => { setFilterNiche(e.target.value); setPage(1); }} style={{ ...inp, width: 260 }}>
                        <option value="">{th('all_niches')}</option>
                        {niches.map(n => <option key={n.id} value={n.id}>{n.icon} {n.name_en} — {n.name_ar}</option>)}
                    </select>

                    <div className="m-hide" style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
                        <button style={btnOutline(viewMode === "grid")} onClick={() => setViewMode("grid")} title={th('grid')}><GridIcon /></button>
                        <button style={btnOutline(viewMode === "list")} onClick={() => setViewMode("list")} title={th('list')}><ListIcon /></button>
                        <button style={btnPrimary} onClick={() => setModal("create")}><PlusIcon /> {th('new')}</button>
                    </div>
                </div>

                {/* ── Stats ── */}
                <div style={{ display: "flex", gap: 10 }}>
                    <Stat label={th('s_total')} value={meta.totalItems} accent="#2563eb" />
                    <Stat label={th('s_page')} value={`${meta.currentPage} / ${meta.totalPages}`} />
                    <Stat label={th('s_niches')} value={niches.length} />
                    <Stat label={th('s_plans')} value={plans.length} accent="#7c3aed" />
                </div>

                {/* ── Content ── */}
                {loading ? (
                    <div style={{ display: "grid", gridTemplateColumns: viewMode === "grid" ? "repeat(auto-fill,minmax(240px,1fr))" : "1fr", gap: 14 }}>
                        {Array(6).fill(0).map((_, i) => (
                            <div key={i} style={{ height: viewMode === "grid" ? 300 : 68, background: "#f1f5f9", borderRadius: 12, animation: `tm-fadeIn ${.1 * i + .2}s ease` }} />
                        ))}
                    </div>
                ) : themes.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "80px 0" }}>
                        <div style={{ fontSize: 44, marginBottom: 10 }}>◈</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: "#94a3b8" }}>{th('empty')}</div>
                        <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 4 }}>{th('empty_hint')}</div>
                    </div>
                ) : viewMode === "grid" ? (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 14 }}>
                        {themes.map(t => (
                            <ThemeCard key={t.id} theme={t}
                                onEdit={th => { setEditing(th); setModal("edit"); }}
                                onDelete={handleDelete}
                                toggleActive={handleToggle}
                                onManagePlans={openPlanModal}
                                onNotes={openNotesModal}
                            />
                        ))}
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {themes.map(t => {
                            const tName = t.niche ? `${t.niche.icon} ${t.niche.name_en}` : "🌐 General";
                            return (
                                <div key={t.id}
                                    className="m-wrap"
                                    style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 18px", display: "flex", alignItems: "center", gap: 14, transition: "box-shadow .15s" }}
                                    onMouseEnter={e => e.currentTarget.style.boxShadow = "0 2px 12px rgba(37,99,235,.08)"}
                                    onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
                                >
                                    <div style={{ width: 44, height: 44, borderRadius: 8, background: "#f1f5f9", overflow: "hidden", flexShrink: 0 }}>
                                        {t.imageUrl && <img src={t.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { e.target.style.display = "none"; }} />}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name_en || t.name_ar}</div>
                                        <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>{t.slug}</div>
                                    </div>
                                    {tName && <span style={{ padding: "3px 10px", background: "#eff6ff", color: "#2563eb", borderRadius: 20, fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{tName}</span>}
                                    <div style={{ fontSize: 14, fontWeight: 800, color: "#2563eb", minWidth: 56, textAlign: "end" }}>${Number(t.price).toFixed(2)}</div>
                                    <div style={{ display: "flex", gap: 6 }}>
                                        <button onClick={() => openNotesModal(t)} title={th('notes_button')}
                                            style={{ padding: "7px 10px", border: "1px solid #bfdbfe", borderRadius: 7, background: "#eff6ff", color: "#2563eb", cursor: "pointer" }}>
                                            <NoteIcon />
                                        </button>
                                        <button onClick={() => openPlanModal(t)}
                                            style={{ padding: "7px 10px", border: "1px solid #e9d5ff", borderRadius: 7, background: "#faf5ff", color: "#7c3aed", cursor: "pointer" }}
                                            title={th('manage_access')}
                                            onMouseEnter={e => { e.currentTarget.style.background = "#ede9fe"; }}
                                            onMouseLeave={e => { e.currentTarget.style.background = "#faf5ff"; }}>
                                            <CrownIcon />
                                        </button>
                                        <button onClick={() => { setEditing(t); setModal("edit"); }}
                                            style={{ padding: "7px 10px", border: "1px solid #e2e8f0", borderRadius: 7, background: "#fff", color: "#64748b", cursor: "pointer" }}
                                            onMouseEnter={e => { e.currentTarget.style.background = "#dbeafe"; e.currentTarget.style.color = "#1d4ed8"; }}
                                            onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; }}>
                                            <EditIcon />
                                        </button>
                                        <button onClick={() => handleDelete(t.id)}
                                            style={{ padding: "7px 10px", border: "1px solid #e2e8f0", borderRadius: 7, background: "#fff", color: "#64748b", cursor: "pointer" }}
                                            onMouseEnter={e => { e.currentTarget.style.background = "#fee2e2"; e.currentTarget.style.color = "#dc2626"; }}
                                            onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#64748b"; }}>
                                            <TrashIcon />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* ── Pagination ── */}
                {meta.totalPages > 1 && (
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 6, paddingTop: 8 }}>
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                            style={{ padding: "7px 11px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: page <= 1 ? "#cbd5e1" : "#475569", cursor: page <= 1 ? "not-allowed" : "pointer" }}>
                            <ChevronIcon dir="left" />
                        </button>
                        {Array.from({ length: Math.min(7, meta.totalPages) }, (_, i) => {
                            const p = meta.currentPage <= 4 ? i + 1 : meta.currentPage - 3 + i;
                            if (p < 1 || p > meta.totalPages) return null;
                            return (
                                <button key={p} onClick={() => setPage(p)}
                                    style={{ padding: "7px 13px", border: "1px solid", borderColor: p === page ? "#2563eb" : "#e2e8f0", borderRadius: 8, background: p === page ? "#eff6ff" : "#fff", color: p === page ? "#2563eb" : "#64748b", fontWeight: p === page ? 700 : 500, cursor: "pointer", fontSize: 13, minWidth: 36 }}>
                                    {p}
                                </button>
                            );
                        })}
                        <button onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))} disabled={page >= meta.totalPages}
                            style={{ padding: "7px 11px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff", color: page >= meta.totalPages ? "#cbd5e1" : "#475569", cursor: page >= meta.totalPages ? "not-allowed" : "pointer" }}>
                            <ChevronIcon dir="right" />
                        </button>
                    </div>
                )}
            </div>

            {/* ── Modals ── */}
            {modal === "create" && (
                <Modal title={th('create_title')} onClose={() => setModal(null)} wide>
                    <ThemeForm niches={niches} onSubmit={handleCreate} loading={saving} />
                </Modal>
            )}
            {modal === "edit" && editing && (
                <Modal title={th('edit_title', { name: editing.name_en || editing.slug })} onClose={() => { setModal(null); setEditing(null); }} wide>
                    <ThemeForm initial={editing} niches={niches} onSubmit={handleUpdate} loading={saving} />
                </Modal>
            )}
            {modal === "notes" && planTarget && (
                <ThemeNotesModal theme={planTarget} onClose={() => { setModal(null); setPlanTarget(null); }} onToast={showToast} />
            )}
            {modal === "plans" && planTarget && (
                <ThemePlanModal
                    theme={planTarget}
                    plans={plans}
                    onClose={() => { setModal(null); setPlanTarget(null); }}
                    onToast={showToast}
                />
            )}

            {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
        </>
    );
}