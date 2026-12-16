import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Flower2 } from "lucide-react";
import {
  AGE_RANGES, GENDERS, LIFE_STAGES, NONE_CONCERN, NOT_SURE,
  getConcernOptions, getReasonConfig,
} from "../onboardingData";

const val = (o) => (typeof o === "string" ? o : o.value);
const lbl = (o) => (typeof o === "string" ? o : o.label);

export default function Onboarding({ user, initial, onComplete, onCancel }) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState({
    ageRange: initial?.ageRange || "",
    gender: initial?.gender || "",
    lifeStage: initial?.lifeStage || "",
    concerns: initial?.concerns || [],
    reasons: initial?.reasons || [],
  });

  const reasonConfig = getReasonConfig(answers.lifeStage);

  const steps = [
    { key: "ageRange", type: "single", title: "What's your age?", subtitle: "This helps us give guidance that fits you.", options: AGE_RANGES },
    { key: "gender", type: "single", title: "What's your gender?", subtitle: "Choose what feels right for you.", options: GENDERS },
    { key: "lifeStage", type: "single", title: "Which describes you best right now?", subtitle: "We'll tailor the next questions to this.", options: LIFE_STAGES },
    { key: "concerns", type: "multi", title: "What are you facing with your body?", subtitle: "Select all that apply.", options: getConcernOptions(answers.lifeStage), exclusive: NONE_CONCERN },
    { key: "reasons", type: "multi", title: reasonConfig.title, subtitle: "Select all that apply.", options: reasonConfig.options, exclusive: NOT_SURE },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const canNext = current.type === "single" ? !!answers[current.key] : answers[current.key].length > 0;

  const pickSingle = (value) => {
    setAnswers((a) =>
      current.key === "lifeStage" && a.lifeStage !== value
        ? { ...a, lifeStage: value, concerns: [], reasons: [] }
        : { ...a, [current.key]: value }
    );
  };

  const toggleMulti = (value) => {
    setAnswers((a) => {
      const list = a[current.key];
      if (value === current.exclusive) {
        return { ...a, [current.key]: list.includes(value) ? [] : [value] };
      }
      const without = list.filter((v) => v !== current.exclusive);
      return {
        ...a,
        [current.key]: without.includes(value) ? without.filter((v) => v !== value) : [...without, value],
      };
    });
  };

  const next = async () => {
    if (!canNext) return;
    if (!isLast) {
      setStep(step + 1);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onComplete(answers);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  const selected = (value) =>
    current.type === "single" ? answers[current.key] === value : answers[current.key].includes(value);

  return (
    <div className="min-h-screen bg-[#fff9f8] text-[#3b1d3a] flex items-center justify-center p-5">
      <div className="w-full max-w-xl bg-white border border-[#d9a0b0]/50 rounded-3xl shadow-sm p-6 md:p-9">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center">
            <Flower2 className="text-[#a3295c]" size={22} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-[#a3295c]">
              {step === 0 ? `Welcome${user?.name ? `, ${user.name}` : ""}` : "Femmely"}
            </p>
            <p className="text-xs text-gray-400">Step {step + 1} of {steps.length}</p>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="text-xs text-gray-400 hover:text-[#a3295c]">
              Cancel
            </button>
          )}
        </div>

        <div className="h-1.5 w-full bg-rose-100 rounded-full overflow-hidden mb-8">
          <div
            className="h-full bg-[#a3295c] transition-all"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>

        <h2 className="text-2xl font-bold">{current.title}</h2>
        <p className="text-sm text-gray-500 mt-1 mb-6">{current.subtitle}</p>

        <div className="grid sm:grid-cols-2 gap-3">
          {current.options.map((option) => {
            const v = val(option);
            const on = selected(v);
            return (
              <button
                key={v}
                onClick={() => (current.type === "single" ? pickSingle(v) : toggleMulti(v))}
                className={`text-left rounded-2xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-2 transition ${
                  on
                    ? "border-[#a3295c] bg-[#fff0f4] text-[#a3295c] shadow-sm"
                    : "border-[#d9a0b0]/50 hover:bg-[#fff7f8]"
                }`}
              >
                <span>{lbl(option)}</span>
                {on && <Check size={16} />}
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="text-xs text-red-500 mt-4">{error}</p>}

        <div className="flex justify-between items-center mt-8">
          <button
            onClick={() => setStep(step - 1)}
            disabled={step === 0 || saving}
            className="flex items-center gap-2 text-sm text-gray-500 disabled:opacity-0"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <button
            onClick={next}
            disabled={!canNext || saving}
            className="bg-[#a3295c] text-white rounded-xl px-6 py-3 text-sm font-semibold hover:bg-[#84204a] disabled:opacity-40 flex items-center gap-2"
          >
            {saving ? "Saving..." : isLast ? "Finish" : "Next"} {!saving && <ArrowRight size={16} />}
          </button>
        </div>

        <p className="text-[11px] text-gray-400 mt-6 leading-5">
          Your answers are used only to personalise your guidance. Femmely is a wellness tool, not a medical service.
        </p>
      </div>
    </div>
  );
}