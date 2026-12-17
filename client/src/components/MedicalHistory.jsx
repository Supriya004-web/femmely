import { useState } from "react";
import { HeartPulse, Pencil, Check, Lock } from "lucide-react";
import { MEDICAL_OPTIONS, NO_CONDITIONS, OTHER } from "../onboardingData";

const OTHER_MAX = 500;

export default function MedicalHistory({ profile, onSave }) {
  const items = profile?.medicalHistory || [];
  const other = profile?.medicalHistoryOther || "";
  const share = profile?.medicalHistoryShareWithAI !== false;
  const updatedAt = profile?.medicalHistoryUpdatedAt;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState([]);
  const [draftOther, setDraftOther] = useState("");
  const [draftShare, setDraftShare] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const startEdit = () => {
    setDraft(items);
    setDraftOther(other);
    setDraftShare(share);
    setError("");
    setNotice("");
    setEditing(true);
  };

  const toggle = (value) => {
    setDraft((list) => {
      if (value === NO_CONDITIONS) return list.includes(value) ? [] : [value];
      const without = list.filter((v) => v !== NO_CONDITIONS);
      return without.includes(value) ? without.filter((v) => v !== value) : [...without, value];
    });
  };

  const otherSelected = draft.includes(OTHER);
  const canSave = draft.length > 0 && (!otherSelected || draftOther.trim().length >= 2);

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      await onSave({
        medicalHistory: draft,
        medicalHistoryOther: otherSelected ? draftOther.trim() : "",
        medicalHistoryShareWithAI: draftShare,
      });
      setEditing(false);
      setNotice("Your medical history has been updated.");
    } catch (e) {
      setError(e.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#d9a0b0]/50 rounded-3xl p-6 shadow-sm mb-7">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-rose-50 text-[#a3295c] rounded-2xl flex items-center justify-center">
            <HeartPulse size={22} />
          </div>
          <div>
            <h3 className="font-bold text-lg">My Medical History</h3>
            <p className="text-xs text-gray-400 flex items-center gap-1">
              <Lock size={11} /> Private to you
            </p>
          </div>
        </div>

        {!editing && (
          <button
            onClick={startEdit}
            className="text-xs font-semibold text-[#a3295c] flex items-center gap-1 hover:underline"
          >
            <Pencil size={13} /> {items.length ? "Edit" : "Add"}
          </button>
        )}
      </div>

      {!editing ? (
        <>
          {items.length === 0 ? (
            <p className="text-sm text-gray-500 leading-6">
              You have not added your medical history yet. It helps Femmely give more careful guidance.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {items.map((c) => (
                  <span key={c} className="text-xs bg-rose-50 text-[#a3295c] rounded-full px-3 py-1">
                    {c}
                  </span>
                ))}
              </div>
              {other && (
                <p className="text-xs text-gray-600 mt-3 leading-5">
                  <span className="font-semibold">In your own words:</span> {other}
                </p>
              )}
              <p className="text-xs text-gray-400 mt-3">
                {share
                  ? "The AI assistant takes this into account when it answers."
                  : "The AI assistant does not use this information."}
                {updatedAt
                  ? ` Last updated ${new Date(updatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}.`
                  : ""}
              </p>
            </>
          )}

          {notice && (
            <p role="status" className="mt-3 text-xs bg-green-50 text-green-700 rounded-xl p-3 flex items-center gap-2">
              <Check size={14} /> {notice}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-3">
            Select any medical conditions you currently have or have been diagnosed with in the past.
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            {MEDICAL_OPTIONS.map((option) => {
              const on = draft.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggle(option)}
                  className={`text-left rounded-2xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-2 transition ${
                    on
                      ? "border-[#a3295c] bg-[#fff0f4] text-[#a3295c]"
                      : "border-[#d9a0b0]/50 hover:bg-[#fff7f8]"
                  }`}
                >
                  <span>{option}</span>
                  {on && <Check size={16} />}
                </button>
              );
            })}
          </div>

          {otherSelected && (
            <div className="mt-4">
              <textarea
                value={draftOther}
                onChange={(e) => setDraftOther(e.target.value.slice(0, OTHER_MAX))}
                rows={3}
                maxLength={OTHER_MAX}
                placeholder="Please describe your medical condition here"
                className="w-full border border-[#d9a0b0]/60 rounded-2xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#d9a0b0] resize-none"
              />
              <p className="text-[11px] text-gray-400 mt-1 text-right">{draftOther.length}/{OTHER_MAX}</p>
            </div>
          )}

          <label className="flex items-start gap-3 mt-4 text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={draftShare}
              onChange={(e) => setDraftShare(e.target.checked)}
              className="mt-1 accent-[#a3295c]"
            />
            <span>
              Use my medical history in AI assistant answers
              <span className="block text-xs text-gray-400">
                When on, this list is sent with your chat message so answers can be more careful.
                Turn it off to keep it out of the AI completely.
              </span>
            </span>
          </label>

          {error && <p role="alert" className="text-xs text-red-500 mt-3">{error}</p>}

          <div className="flex gap-3 mt-5">
            <button
              onClick={save}
              disabled={!canSave || saving}
              className="bg-[#a3295c] text-white rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-[#84204a] disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save"}
            </button>
            <button
              onClick={() => setEditing(false)}
              disabled={saving}
              className="border border-gray-300 text-gray-600 rounded-xl px-5 py-2.5 text-sm font-semibold hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </>
      )}

      <p className="text-[11px] text-gray-400 mt-4 leading-5">
        This is information you entered yourself. It is not a diagnosis and has not been checked by a doctor.
      </p>
    </div>
  );
}