import { useEffect, useState } from "react";
import axios from "axios";
import { User, Lock, HeartPulse, Download, Trash2, Check, AlertCircle } from "lucide-react";

const API = "http://localhost:5000/api/settings";

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("femmelyToken")}` },
});

const errorText = (err, fallback) => err.response?.data?.message || fallback;

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="bg-white border border-[#d9a0b0]/50 rounded-3xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-11 h-11 bg-rose-50 rounded-2xl flex items-center justify-center text-[#a3295c]">
          <Icon size={22} />
        </div>
        <div>
          <h3 className="font-bold text-lg">{title}</h3>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function Notice({ notice }) {
  if (!notice) return null;
  const ok = notice.type === "ok";
  return (
    <p
      role="status"
      className={`mt-4 text-xs flex items-center gap-2 rounded-xl p-3 ${
        ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
      }`}
    >
      {ok ? <Check size={14} /> : <AlertCircle size={14} />}
      {notice.text}
    </p>
  );
}

const inputClass =
  "w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0]";
const buttonClass =
  "mt-5 bg-[#a3295c] text-white rounded-xl px-5 py-3 text-sm font-semibold hover:bg-[#84204a] disabled:opacity-50";

export default function Settings({ onUserUpdate, onEditHealth, onLogout }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [account, setAccount] = useState({ email: "", createdAt: null });

  const [form, setForm] = useState({ name: "", language: "en" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);
  const [pwNotice, setPwNotice] = useState(null);

  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(API, authHeaders())
      .then((res) => {
        if (cancelled) return;
        const data = res.data.data;
        setAccount({ email: data.email, createdAt: data.createdAt });
        setForm({ name: data.name || "", language: data.language || "en" });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorText(err, "Could not load your settings."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileNotice(null);
    setSavingProfile(true);
    try {
      const res = await axios.put(`${API}/profile`, form, authHeaders());
      const data = res.data.data;
      onUserUpdate?.({ name: data.name, language: data.language });
      setProfileNotice({ type: "ok", text: "Your details have been saved." });
    } catch (err) {
      setProfileNotice({ type: "error", text: errorText(err, "Could not save your details.") });
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwNotice(null);

    if (pw.next.length < 6) {
      setPwNotice({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwNotice({ type: "error", text: "The new passwords do not match." });
      return;
    }

    setSavingPw(true);
    try {
      await axios.put(
        `${API}/password`,
        { currentPassword: pw.current, newPassword: pw.next },
        authHeaders()
      );
      setPw({ current: "", next: "", confirm: "" });
      setPwNotice({ type: "ok", text: "Your password has been changed." });
    } catch (err) {
      setPwNotice({ type: "error", text: errorText(err, "Could not change your password.") });
    } finally {
      setSavingPw(false);
    }
  };

  const downloadData = async () => {
    setExportNotice(null);
    setExporting(true);
    try {
      const res = await axios.get(`${API}/export`, authHeaders());
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "femmely-my-data.json";
      link.click();
      URL.revokeObjectURL(url);
      setExportNotice({ type: "ok", text: "Your data file has been downloaded." });
    } catch (err) {
      setExportNotice({ type: "error", text: errorText(err, "Could not download your data.") });
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    setDeleteNotice(null);
    setDeleting(true);
    try {
      await axios.delete(`${API}/account`, {
        ...authHeaders(),
        data: { password: deletePassword },
      });

      // Remove this browser's saved copies, then sign out
      Object.keys(localStorage)
        .filter((key) => key.startsWith("femmely_wellness_v1"))
        .forEach((key) => localStorage.removeItem(key));

      onLogout?.();
    } catch (err) {
      setDeleteNotice({ type: "error", text: errorText(err, "Could not delete your account.") });
      setDeleting(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-[#a3295c]">Loading your settings...</p>;
  }

  if (loadError) {
    return <p className="text-sm text-red-600 bg-red-50 rounded-xl p-4">{loadError}</p>;
  }

  const memberSince = account.createdAt
    ? new Date(account.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <Section icon={User} title="Profile" subtitle="Your basic details">
        <form onSubmit={saveProfile}>
          <label className="block text-sm font-medium mb-2">Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={60}
            required
            className={inputClass}
          />

          <label className="block text-sm font-medium mt-5 mb-2">Email address</label>
          <input
            type="email"
            value={account.email}
            disabled
            className={`${inputClass} bg-gray-50 text-gray-500 cursor-not-allowed`}
          />
          <p className="text-xs text-gray-400 mt-2">
            Your email is your login and cannot be changed here.
          </p>

          <label className="block text-sm font-medium mt-5 mb-2">Preferred language</label>
          <select
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
            className={inputClass}
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>

          {memberSince && (
            <p className="text-xs text-gray-400 mt-4">Member since {memberSince}</p>
          )}

          <button type="submit" disabled={savingProfile} className={buttonClass}>
            {savingProfile ? "Saving..." : "Save changes"}
          </button>
          <Notice notice={profileNotice} />
        </form>
      </Section>

      <Section icon={Lock} title="Password" subtitle="Keep your account secure">
        <form onSubmit={changePassword}>
          <label className="block text-sm font-medium mb-2">Current password</label>
          <input
            type="password"
            autoComplete="current-password"
            value={pw.current}
            onChange={(e) => setPw({ ...pw, current: e.target.value })}
            required
            className={inputClass}
          />

          <label className="block text-sm font-medium mt-5 mb-2">New password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={pw.next}
            onChange={(e) => setPw({ ...pw, next: e.target.value })}
            minLength={6}
            required
            className={inputClass}
          />

          <label className="block text-sm font-medium mt-5 mb-2">Confirm new password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={pw.confirm}
            onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
            minLength={6}
            required
            className={inputClass}
          />

          <button type="submit" disabled={savingPw} className={buttonClass}>
            {savingPw ? "Updating..." : "Change password"}
          </button>
          <Notice notice={pwNotice} />
        </form>
      </Section>

      <Section icon={HeartPulse} title="Health answers" subtitle="Used to personalise your guidance">
        <p className="text-sm text-gray-500 leading-6">
          Your age range, current situation and concerns help Femmely show guidance that fits you.
          You can update them any time.
        </p>
        <button type="button" onClick={onEditHealth} className={buttonClass}>
          Update my answers
        </button>
      </Section>

      <Section icon={Download} title="Your data" subtitle="You own your information">
        <p className="text-sm text-gray-500 leading-6">
          Download a copy of your account details, cycle records, check-ins, chats and appointments.
        </p>
        <button type="button" onClick={downloadData} disabled={exporting} className={buttonClass}>
          {exporting ? "Preparing..." : "Download my data"}
        </button>
        <Notice notice={exportNotice} />
      </Section>

      <div className="bg-white border border-red-200 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 bg-red-50 rounded-2xl flex items-center justify-center text-red-500">
            <Trash2 size={22} />
          </div>
          <div>
            <h3 className="font-bold text-lg text-red-600">Delete account</h3>
            <p className="text-xs text-gray-400">This cannot be undone</p>
          </div>
        </div>

        {!confirmDelete ? (
          <>
            <p className="text-sm text-gray-500 leading-6">
              This permanently deletes your account, cycle records, check-ins, chats and appointments.
            </p>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-5 border border-red-300 text-red-600 rounded-xl px-5 py-3 text-sm font-semibold hover:bg-red-50"
            >
              Delete my account
            </button>
          </>
        ) : (
          <>
            <label className="block text-sm font-medium mb-2">
              Enter your password to confirm
            </label>
            <input
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className={inputClass}
            />
            <div className="flex gap-3 mt-5">
              <button
                type="button"
                onClick={deleteAccount}
                disabled={deleting || !deletePassword}
                className="bg-red-600 text-white rounded-xl px-5 py-3 text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, delete everything"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  setDeletePassword("");
                  setDeleteNotice(null);
                }}
                className="border border-gray-300 text-gray-600 rounded-xl px-5 py-3 text-sm font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
            <Notice notice={deleteNotice} />
          </>
        )}
      </div>
    </div>
  );
}