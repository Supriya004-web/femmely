
import useCycleSync from "../useCycleSync";
import { useMemo, useState } from "react";
import useProfile from "../useProfile";
import Onboarding from "./Onboarding";
import { getGuidance } from "../onboardingData";
import FindDoctors from "./FindDoctors";
import MyAppointments from "./MyAppointments";
import DoctorDashboard from "./DoctorDashboard";
import SettingsPage from "./Settings";
import { getEffectiveCycle } from "../cycleMath";
import MedicalHistory from "./MedicalHistory";

import {
  Heart, LayoutDashboard, CalendarDays, Smile, Sparkles,
  MessageCircle, History, Stethoscope, Settings, LogOut,
  Menu, X, ArrowRight, Activity, Droplets, Moon,
  Sun, ChevronRight, Flower2, ShieldCheck, ChevronLeft,
  Plus, Check, Trash2, Coffee, RefreshCw
} from "lucide-react";
import ChatAssistant from "./ChatAssistant";
import ChatHistory from "./ChatHistory";

const navItems = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "cycle", label: "Cycle Tracker", icon: CalendarDays },
  { id: "wellness", label: "Daily Wellness", icon: Smile },
  { id: "insights", label: "Health Insights", icon: Activity },
];

const STORAGE_KEY = "femmely_wellness_v1";

const moods = [
  { label: "Happy", emoji: "😊" },
  { label: "Calm", emoji: "😌" },
  { label: "Okay", emoji: "😐" },
  { label: "Low", emoji: "😔" },
  { label: "Stressed", emoji: "😣" },
  { label: "Loved", emoji: "🥰" },
];

const symptomOptions = [
  "Cramps", "Bloating", "Headache", "Fatigue",
  "Acne", "Back pain", "Breast tenderness",
  "Food cravings", "Nausea", "None",
];

const bunnyMessages = [
  "Hewwo! I'm BunBun 🐰 Your little wellness buddy!",
  "Remember to drink some water today. 💧",
  "It's okay to slow down. You deserve rest. 🌷",
  "Your body is doing its best. Be kind to yourself! 💗",
  "A little check-in can help you understand your patterns. ✨",
  "Sending you a soft, warm hug. 🐰💕",
];

function dateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDate(value) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return null;

  const [day, month, year] = value.split("/").map(Number);
  const date = new Date(year, month - 1, day, 12);

  if (
    year < 1900 ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) return null;

  return date;
}

// Convert between stored DD/MM/YYYY and the date picker's YYYY-MM-DD
function toInputDate(value) {
  const date = parseDate(value);
  return date ? dateKey(date) : "";
}

function fromInputDate(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function formatDate(date) {
  if (!date) return "Not available";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function daysBetween(first, second) {
  return Math.round(
    (new Date(second).setHours(12, 0, 0, 0) -
      new Date(first).setHours(12, 0, 0, 0)) / 86400000
  );
}

function getPhase(cycleDay, cycleLength) {
  if (!cycleDay || cycleDay < 1) {
    return {
      name: "Not set",
      emoji: "🌷",
      description: "Add your last period date to explore your cycle phases.",
      color: "bg-rose-100 text-[#a3295c]",
    };
  }

  const ovulationDay = Math.max(10, cycleLength - 14);

  if (cycleDay <= 5) {
    return {
      name: "Menstrual",
      emoji: "🌸",
      description: "Your period phase. Rest and comfort may feel especially welcome.",
      color: "bg-rose-100 text-[#a3295c]",
    };
  }

  if (cycleDay < ovulationDay - 2) {
    return {
      name: "Follicular",
      emoji: "🌱",
      description: "The phase after menstruation, leading up to ovulation.",
      color: "bg-green-100 text-green-700",
    };
  }

  if (cycleDay <= ovulationDay + 1) {
    return {
      name: "Ovulation",
      emoji: "✨",
      description: "An estimated ovulation window. This is not a reliable fertility or contraception indicator.",
      color: "bg-amber-100 text-amber-700",
    };
  }

  return {
    name: "Luteal",
    emoji: "🌙",
    description: "The phase after estimated ovulation and before your next period.",
    color: "bg-purple-100 text-purple-700",
  };
}

// Defined OUTSIDE Dashboard so inputs don't lose focus while typing.
function Card({ children, className = "" }) {
  return (
    <div className={`bg-white border border-[#d9a0b0]/50 rounded-3xl p-6 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function Dashboard({ onLogout, user, onUserUpdate }) {
  // 1) storageKey MUST come first
  const storageKey = `${STORAGE_KEY}_${user?.id || user?._id || user?.email || user?.name || "guest"}`;
  const sessionKey = `${storageKey}_onboarded_session`;

  const [activeView, setActiveView] = useState("dashboard");
  const [showChat, setShowChat] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showDoctors, setShowDoctors] = useState(false);
  const [showAppointments, setShowAppointments] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [lastPeriod, setLastPeriod] = useState("");
  const [cycleLength, setCycleLength] = useState(28);
  const [periodDuration, setPeriodDuration] = useState(5);
  const [cycleType, setCycleType] = useState("fixed");
  const [variationDirection, setVariationDirection] = useState("late");
  const [variationDays, setVariationDays] = useState(0);
  const [periods, setPeriods] = useState([]);
  const [wellnessHistory, setWellnessHistory] = useState([]);

  const [mood, setMood] = useState("");
  const [energy, setEnergy] = useState(3);
  const [symptoms, setSymptoms] = useState([]);
  const [checkInDone, setCheckInDone] = useState(false);

  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [bunnyMessageIndex, setBunnyMessageIndex] = useState(0);
  const [periodNotice, setPeriodNotice] = useState("");

  // Onboarding: asked again after every login
  const [editProfile, setEditProfile] = useState(false);
  const [onboardedThisSession, setOnboardedThisSession] = useState(
    () => sessionStorage.getItem(sessionKey) === "1"
  );

  const handleLogout = () => {
    sessionStorage.removeItem(sessionKey);
    onLogout();
  };

  // Cycle data sync (localStorage + MongoDB)
    const { syncStatus } = useCycleSync({
    storageKey,
    lastPeriod,
    cycleLength,
    periodDuration,
    cycleType,
    variationDirection,
    variationDays,
    periods,
    wellnessHistory,
    setLastPeriod,
    setCycleLength,
    setPeriodDuration,
    setCycleType,
    setVariationDirection,
    setVariationDays,
    setPeriods,
    setWellnessHistory,
  });

  // Onboarding profile
    const { profile, loading: profileLoading, saveProfile, saveMedicalHistory } = useProfile(storageKey);

  const validLastPeriod = useMemo(() => parseDate(lastPeriod), [lastPeriod]);

  //new
  // Cycle length used for predictions (fixed days, or usual days moved early/late)
  const effectiveCycle = getEffectiveCycle({
    cycleLength,
    cycleType,
    variationDirection,
    variationDays,
  });

  const nextPeriod = useMemo(() => {
    if (!validLastPeriod) return null;
    return addDays(validLastPeriod, effectiveCycle);
  }, [validLastPeriod, effectiveCycle]);

  // The date without the early/late shift (shown for variable cycles)
  const usualNextPeriod = useMemo(() => {
    if (!validLastPeriod) return null;
    return addDays(validLastPeriod, Number(cycleLength) || 28);
  }, [validLastPeriod, cycleLength]);

  const periodStarts = useMemo(() => {
    const saved = periods.map((item) => ({
      start: item.start,
      duration: item.duration || 5,
    }));

    if (validLastPeriod) {
      const key = dateKey(validLastPeriod);
      if (!saved.some((item) => item.start === key)) {
        saved.push({ start: key, duration: Number(periodDuration) || 5 });
      }
    }

    return saved;
  }, [periods, validLastPeriod, periodDuration]);

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const cycleDay = validLastPeriod
    ? Math.max(1, daysBetween(validLastPeriod, today) % effectiveCycle + 1)
    : null;

  const phase = getPhase(cycleDay, effectiveCycle);
  const ovulationDate = validLastPeriod
    ? addDays(validLastPeriod, Math.max(9, effectiveCycle - 14))
    : null;

  const toggleSymptom = (item) => {
    if (item === "None") {
      setSymptoms(symptoms.includes("None") ? [] : ["None"]);
      setCheckInDone(false);
      return;
    }

    setSymptoms((current) => {
      const withoutNone = current.filter((s) => s !== "None");
      return withoutNone.includes(item)
        ? withoutNone.filter((s) => s !== item)
        : [...withoutNone, item];
    });
    setCheckInDone(false);
  };

  const savePeriod = () => {
    const date = parseDate(lastPeriod);

    if (!date) {
      setPeriodNotice("Please pick a valid date for your last period.");
      return;
    }

    const length = Number(cycleLength);
    const duration = Number(periodDuration);

    if (length < 15 || length > 60 || !Number.isFinite(length)) {
      setPeriodNotice("Cycle length should be between 15 and 60 days.");
      return;
    }

    if (duration < 1 || duration > 10 || !Number.isFinite(duration)) {
      setPeriodNotice("Period duration should be between 1 and 10 days.");
      return;
    }

        if (cycleType === "variable") {
      const days = Number(variationDays);
      if (!Number.isInteger(days) || days < 1 || days > 15) {
        setPeriodNotice(`Please enter by how many days your period usually comes ${variationDirection} (1 to 15).`);
        return;
      }
    }

    const key = dateKey(date);
    setPeriods((current) => {
      const updated = current.filter((item) => item.start !== key);
      return [...updated, { start: key, duration }].sort((a, b) => a.start.localeCompare(b.start));
    });

    setPeriodNotice("Your period dates have been saved. 💗");
  };

  const saveCheckIn = () => {
    if (!mood) return;

    const entry = {
      id: `${Date.now()}`,
      date: dateKey(new Date()),
      mood,
      energy,
      symptoms: [...symptoms],
    };

    setWellnessHistory((current) => [
      entry,
      ...current.filter((item) => item.date !== entry.date),
    ]);

    setCheckInDone(true);
  };

  const removeCheckIn = (id) => {
    setWellnessHistory((current) => current.filter((item) => item.id !== id));
  };

  const getPeriodForDate = (date) => {
    return periodStarts.some((period) => {
      const start = new Date(`${period.start}T12:00:00`);
      const offset = daysBetween(start, date);
      return offset >= 0 && offset < period.duration;
    });
  };

    const getPredictedPeriodForDate = (date) => {
    if (!validLastPeriod || !nextPeriod) return false;

    const offset = daysBetween(validLastPeriod, date);
    if (offset < 0) return false;

    const dayInCycle = offset % effectiveCycle;
    return offset >= effectiveCycle && dayInCycle < Number(periodDuration);
  };

  const getCalendarDays = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1, 12);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - startOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) return null;
      return new Date(year, month, dayNumber, 12);
    });
  };

  const calendarDays = getCalendarDays();

  const syncLabel =
    syncStatus === "synced" ? "Your data is synced"
      : syncStatus === "saving" ? "Saving your data..."
        : syncStatus === "offline" ? "Offline — saved on this device"
          : syncStatus === "local" ? "Saved on this device"
            : "Syncing your data...";

  const syncDot =
    syncStatus === "synced" ? "bg-green-500"
      : syncStatus === "offline" ? "bg-red-500"
        : "bg-amber-400";

  // One heading only (this was printed twice before)
  const pageTitle =
    activeView === "dashboard" ? `Hello, ${user?.name || "there"} ✨`
      : activeView === "cycle" ? "Your Cycle 🌸"
        : activeView === "wellness" ? "Daily Check-in 💗"
          : activeView === "settings" ? "Settings ⚙️"
            : "Your Insights ✨";

  // Plain JSX elements (not components) so React doesn't remount them on every render.
  const sidebarContent = (
    <>
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-11 h-11 rounded-2xl bg-rose-100 flex items-center justify-center">
          <Flower2 className="text-[#a3295c]" size={25} />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#a3295c]">Femmely</h1>
          <p className="text-xs text-gray-400">Your wellness companion</p>
          <div className="text-xs flex items-center gap-2 text-[#a3295c] mt-2">
            <span className={`w-2 h-2 rounded-full ${syncDot}`} />
            {syncLabel}
          </div>
        </div>
        <button className="md:hidden ml-auto" onClick={() => setMobileMenu(false)}>
          <X size={21} />
        </button>
      </div>

      <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 px-3 mb-3">
        Your Space
      </p>

      <nav className="space-y-1">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setActiveView(id);
              setMobileMenu(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
              activeView === id
                ? "bg-rose-100 text-[#a3295c]"
                : "text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
            }`}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}

        <button
          onClick={() => { setShowChat(true); setMobileMenu(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
        >
          <MessageCircle size={19} /> AI Assistant
        </button>

        <button
          onClick={() => { setShowHistory(true); setMobileMenu(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
        >
          <History size={19} /> Chat History
        </button>
      </nav>

      <div className="mt-8 border-t border-[#d9a0b0]/50 pt-6 space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-400 px-3 mb-3">
          Support
        </p>
        <button
          onClick={() => { setShowDoctors(true); setMobileMenu(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
        >
          <Stethoscope size={19} /> Find Doctors
        </button>
        <button
          onClick={() => { setShowAppointments(true); setMobileMenu(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
        >
          <CalendarDays size={19} /> My Appointments
        </button>
        <button
          onClick={() => { setActiveView("settings"); setMobileMenu(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
            activeView === "settings"
              ? "bg-rose-100 text-[#a3295c]"
              : "text-gray-500 hover:bg-rose-50 hover:text-[#a3295c]"
          }`}
        >
          <Settings size={19} /> Settings
        </button>
      </div>

      <div className="mt-auto pt-6 border-t border-[#d9a0b0]/50">
        <div className="flex items-center gap-3 px-2 mb-4">
          <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-[#a3295c] font-bold">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">
              {user?.name || "My Account"}
            </p>
            <p className="text-xs text-gray-400">Personal space</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-xl w-full"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </>
  );

  const bunny = (
    <div className="rounded-3xl bg-gradient-to-br from-[#fff0f4] to-[#f4eaff] border border-[#e8c5d4] p-5 flex items-center gap-5">
      <div className="relative shrink-0">
        <div className="text-6xl animate-bounce">🐰</div>
        <span className="absolute -top-1 -right-2 text-xl">💗</span>
      </div>
      <div className="flex-1">
        <p className="text-xs font-bold uppercase tracking-wider text-[#a3295c]">Your Femmely buddy</p>
        <p className="text-sm text-[#3b1d3a] mt-1 leading-6">{bunnyMessages[bunnyMessageIndex]}</p>
        <button
          onClick={() => setBunnyMessageIndex((current) => (current + 1) % bunnyMessages.length)}
          className="mt-3 text-xs font-bold text-[#a3295c] flex items-center gap-1"
        >
          Talk to BunBun <RefreshCw size={13} />
        </button>
      </div>
    </div>
  );

  // ---- Screens that replace the dashboard (all hooks are above this line) ----

  // Doctor accounts go straight to the doctor dashboard (no patient questions)
  if (user?.role === "doctor") {
    return <DoctorDashboard onLogout={handleLogout} />;
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-[#fff9f8] flex items-center justify-center text-sm text-[#a3295c]">
        Loading your space...
      </div>
    );
  }

  if (editProfile || !onboardedThisSession) {
    return (
      <Onboarding
        user={user}
        initial={editProfile ? profile : null}
        onCancel={editProfile ? () => setEditProfile(false) : null}
        onComplete={async (answers) => {
          await saveProfile(answers);
          sessionStorage.setItem(sessionKey, "1");
          setOnboardedThisSession(true);
          setEditProfile(false);
        }}
      />
    );
  }

  if (showChat) {
    return (
            <ChatAssistant
        onBack={() => setShowChat(false)}
        conversationId={selectedConversationId}
        medicalContext={
          profile?.medicalHistoryShareWithAI !== false && profile?.medicalHistory?.length
            ? { items: profile.medicalHistory, other: profile.medicalHistoryOther || "" }
            : null
        }
      />
    );
  }

  if (showHistory) {
    return (
      <ChatHistory
        onBack={() => setShowHistory(false)}
        onSelectConversation={(id) => {
          setSelectedConversationId(id);
          setShowHistory(false);
          setShowChat(true);
        }}
      />
    );
  }

  if (showDoctors) {
    return <FindDoctors onBack={() => setShowDoctors(false)} />;
  }

  if (showAppointments) {
    return <MyAppointments onBack={() => setShowAppointments(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#fff9f8] text-[#3b1d3a] flex">
      <aside className="hidden md:flex w-64 shrink-0 bg-white border-r border-[#d9a0b0]/50 p-6 flex-col">
        {sidebarContent}
      </aside>

      {mobileMenu && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="w-72 bg-white p-6 flex flex-col shadow-2xl">
            {sidebarContent}
          </div>
          <button className="flex-1 bg-black/30" onClick={() => setMobileMenu(false)} />
        </div>
      )}

      <main className="flex-1 min-w-0 p-5 md:p-9 lg:p-11">
        <header className="flex justify-between items-center mb-9">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-xl bg-white border border-[#d9a0b0]/50"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <p className="text-xs uppercase tracking-widest text-rose-500 font-semibold">
                Your personal wellness space
              </p>
              <h2 className="text-2xl md:text-3xl font-bold mt-1">{pageTitle}</h2>
            </div>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-full bg-rose-100 items-center justify-center text-[#a3295c]">
            <Heart size={22} />
          </div>
        </header>

        {activeView === "dashboard" && (
          <>
            <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3b1d3a] via-[#7b3157] to-[#a3295c] p-7 md:p-10 text-white mb-7">
              <div className="relative z-10 max-w-xl">
                <div className="inline-flex items-center gap-2 bg-white/20 rounded-full px-4 py-2 text-xs mb-5">
                  <Sparkles size={15} /> A space that understands you
                </div>
                <h3 className="text-3xl md:text-4xl font-bold leading-tight">
                  Your body. Your rhythm. Your journey.
                </h3>
                <p className="text-white/90 mt-4 leading-7 max-w-md">
                  Understand your cycle, check in with yourself and make space for your wellbeing.
                </p>
                <button
                  onClick={() => setActiveView("cycle")}
                  className="mt-6 bg-white text-[#a3295c] rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2 hover:bg-rose-50"
                >
                  Explore your cycle <ArrowRight size={17} />
                </button>
              </div>
              <div className="absolute -right-10 -bottom-24 w-72 h-72 rounded-full border-[35px] border-white/10" />
              <div className="absolute right-16 top-8 w-24 h-24 rounded-full bg-white/10 blur-xl" />
            </section>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-7">
              <Card>
                <div className="w-11 h-11 bg-rose-50 text-[#a3295c] rounded-2xl flex items-center justify-center mb-5">
                  <CalendarDays size={22} />
                </div>
                <p className="text-sm text-gray-400">Cycle tracking</p>
                <h3 className="text-xl font-bold mt-1">Know your rhythm</h3>
                <p className="text-sm text-gray-500 mt-2 leading-6">
                  {nextPeriod ? `Estimated next period: ${formatDate(nextPeriod)}` : "Track your period dates and understand your cycle."}
                </p>
                <button onClick={() => setActiveView("cycle")} className="mt-5 text-sm font-semibold text-[#a3295c] flex items-center gap-2">
                  Open tracker <ChevronRight size={17} />
                </button>
              </Card>

              <Card>
                <div className="w-11 h-11 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-5">
                  <Smile size={22} />
                </div>
                <p className="text-sm text-gray-400">Daily wellness</p>
                <h3 className="text-xl font-bold mt-1">How are you feeling?</h3>
                <p className="text-sm text-gray-500 mt-2 leading-6">
                  Record your mood, energy and symptoms.
                </p>
                <button onClick={() => setActiveView("wellness")} className="mt-5 text-sm font-semibold text-[#a3295c] flex items-center gap-2">
                  Check in <ChevronRight size={17} />
                </button>
              </Card>

              <Card>
                <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-5">
                  <Sparkles size={22} />
                </div>
                <p className="text-sm text-gray-400">Health insights</p>
                <h3 className="text-xl font-bold mt-1">Learn about yourself</h3>
                <p className="text-sm text-gray-500 mt-2 leading-6">
                  Explore your cycle phase and wellness history.
                </p>
                <button onClick={() => setActiveView("insights")} className="mt-5 text-sm font-semibold text-[#a3295c] flex items-center gap-2">
                  Explore insights <ChevronRight size={17} />
                </button>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-5 mb-7">
              <Card>
                <p className="text-sm text-gray-400">Your current cycle phase</p>
                <div className="flex items-center gap-4 mt-4">
                  <div className="text-4xl">{phase.emoji}</div>
                  <div>
                    <h3 className="text-xl font-bold">{phase.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {cycleDay ? `Cycle day ${cycleDay}` : "Add your period date to begin"}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-4 leading-6">{phase.description}</p>
              </Card>
              {bunny}
            </div>

            <Card className="mb-7">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold">Guidance for you</h3>
                <button
                  onClick={() => setEditProfile(true)}
                  className="text-xs font-semibold text-[#a3295c]"
                >
                  Update my answers
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {(profile?.concerns || []).map((c) => (
                  <span key={c} className="text-[11px] bg-rose-50 text-[#a3295c] rounded-full px-3 py-1">{c}</span>
                ))}
              </div>
              {/* // new */}

                  {/* {(profile?.concernsOther || profile?.reasonsOther) && (
                <div className="mb-4 rounded-2xl bg-[#fff7f8] border border-[#d9a0b0]/40 p-4 text-xs text-gray-600 space-y-1 leading-5">
                  {profile?.concernsOther && (
                    <p><span className="font-semibold">Your note about how you feel:</span> {profile.concernsOther}</p>
                  )}
                  {profile?.reasonsOther && (
                    <p><span className="font-semibold">Your note about possible causes:</span> {profile.reasonsOther}</p>
                  )}
                </div>
              )} */}

                 {profile?.concernsOther && (
                <div className="mb-4 rounded-2xl bg-[#fff7f8] border border-[#d9a0b0]/40 p-4 text-xs text-gray-600 leading-5">
                  <p><span className="font-semibold">Your note about how you feel:</span> {profile.concernsOther}</p>
                </div>
              )}

              {getGuidance(profile).length === 0 ? (
                <p className="text-sm text-gray-500">Keep tracking to get more personal insights.</p>
              ) : (
                <div className="space-y-3">
                  {getGuidance(profile).map(({ concern, tip }) => (
                    <div key={concern} className="rounded-2xl bg-[#fff7f8] border border-[#d9a0b0]/40 p-4">
                      <p className="text-sm font-semibold">{concern}</p>
                      <p className="text-xs text-gray-500 mt-1 leading-5">{tip}</p>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-gray-400 mt-4">
                General wellness information, not a diagnosis. See a doctor for severe or persistent symptoms.
              </p>
            </Card>

            {/* //new */}

               <MedicalHistory profile={profile} onSave={saveMedicalHistory} />

            <Card>
              <div className="flex items-center gap-3 mb-3">
                <ShieldCheck className="text-emerald-600" size={22} />
                <h3 className="font-bold">Your safe space</h3>
              </div>
              <p className="text-sm text-gray-500 leading-6">
                Your wellbeing deserves attention without judgement. Use Femmely to record what you experience and learn at your own pace.
              </p>
              <div className="flex flex-wrap gap-3 mt-5">
                <button onClick={() => setShowChat(true)} className="bg-[#a3295c] text-white rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2 hover:bg-[#84204a]">
                  Talk to Femmely AI <ArrowRight size={16} />
                </button>
                <button onClick={() => setShowDoctors(true)} className="bg-white border border-[#a3295c] text-[#a3295c] rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2 hover:bg-rose-50">
                  <Stethoscope size={16} /> Consult a doctor
                </button>
              </div>
            </Card>
          </>
        )}

        {activeView === "cycle" && (
          <div className="space-y-6">
            <div className="grid xl:grid-cols-3 gap-5">
              <Card className="xl:col-span-2">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold">Your period calendar</h3>
                    <p className="text-xs text-gray-400 mt-1">Track your cycle day by day</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                      className="p-2 rounded-xl border border-rose-100 hover:bg-rose-50"
                      aria-label="Previous month"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                      className="p-2 rounded-xl border border-rose-100 hover:bg-rose-50"
                      aria-label="Next month"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <h4 className="text-center font-bold text-[#a3295c] mb-5">
                  {calendarMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                </h4>

                <div className="grid grid-cols-7 gap-2 text-center">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div key={day} className="text-xs text-gray-400 font-semibold py-2">{day}</div>
                  ))}
                  {calendarDays.map((date, index) => {
                    if (!date) return <div key={`empty-${index}`} />;
                    const isToday = dateKey(date) === dateKey(today);
                    const isPeriod = getPeriodForDate(date);
                    const isPredicted = !isPeriod && getPredictedPeriodForDate(date);
                    const isOvulation = ovulationDate && dateKey(date) === dateKey(ovulationDate);

                    return (
                      <div
                        key={dateKey(date)}
                        title={isPeriod ? "Logged period day" : isPredicted ? "Estimated period day" : isOvulation ? "Estimated ovulation date" : ""}
                        className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm relative ${
                          isPeriod ? "bg-[#a3295c] text-white font-bold" :
                            isPredicted ? "bg-rose-100 text-[#a3295c] border border-dashed border-rose-400" :
                              isToday ? "border-2 border-[#a3295c] font-bold" :
                                "hover:bg-rose-50 text-gray-700"
                        }`}
                      >
                        {date.getDate()}
                        {isOvulation && <span className="text-[9px] leading-none">✦</span>}
                        {isToday && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-current" />}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-4 mt-6 text-xs text-gray-500">
                  <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#a3295c]" /> Logged period</span>
                  <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-rose-100 border border-dashed border-rose-400" /> Estimated period</span>
                  <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full border-2 border-[#a3295c]" /> Today</span>
                  <span>✦ Estimated ovulation</span>
                </div>
              </Card>

              <Card>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-11 h-11 bg-rose-50 rounded-2xl flex items-center justify-center text-[#a3295c]">
                    <Droplets size={22} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">Log your period</h3>
                    <p className="text-xs text-gray-400">Keep your dates updated</p>
                  </div>
                </div>

                <label className="block text-sm font-medium mb-2">First day of your last period</label>
                <input
                  type="date"
                  value={toInputDate(lastPeriod)}
                  min="1990-01-01"
                  max={dateKey(today)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      /* browser without showPicker: the calendar icon still works */
                    }
                  }}
                  onChange={(e) => {
                    setLastPeriod(fromInputDate(e.target.value));
                    setPeriodNotice("");
                  }}
                  className="w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0] cursor-pointer"
                />
                <p className="text-xs text-gray-400 mt-2">Tap the box and pick the first day of your last period.</p>

                                <p className="block text-sm font-medium mt-5 mb-2">Average cycle length</p>
                <p className="text-xs text-gray-400 mb-3">Do your periods come on the same day every month?</p>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "fixed", label: "Fixed" },
                    { value: "variable", label: "Variable" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => { setCycleType(option.value); setPeriodNotice(""); }}
                      className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                        cycleType === option.value
                          ? "border-[#a3295c] bg-[#fff0f4] text-[#a3295c]"
                          : "border-rose-200 text-gray-600 hover:bg-rose-50"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {cycleType === "fixed" ? (
                  <>
                    <label className="block text-sm font-medium mt-4 mb-2">My period comes every (days)</label>
                    <input
                      type="number"
                      min="15"
                      max="60"
                      value={cycleLength}
                      onChange={(e) => setCycleLength(e.target.value)}
                      placeholder="e.g. 28"
                      className="w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0]"
                    />
                  </>
                ) : (
                  <>
                    <label className="block text-sm font-medium mt-4 mb-2">My usual cycle length (days)</label>
                    <input
                      type="number"
                      min="15"
                      max="60"
                      value={cycleLength}
                      onChange={(e) => setCycleLength(e.target.value)}
                      placeholder="e.g. 28"
                      className="w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0]"
                    />

                    <p className="text-sm font-medium mt-4 mb-2">My period usually comes</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { value: "early", label: "Early" },
                        { value: "late", label: "Late" },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => { setVariationDirection(option.value); setPeriodNotice(""); }}
                          className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                            variationDirection === option.value
                              ? "border-[#a3295c] bg-[#fff0f4] text-[#a3295c]"
                              : "border-rose-200 text-gray-600 hover:bg-rose-50"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>

                    <label className="block text-sm font-medium mt-4 mb-2">
                      By how many days does it come {variationDirection}?
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="15"
                      value={variationDays === 0 ? "" : variationDays}
                      onChange={(e) => setVariationDays(e.target.value)}
                      placeholder="e.g. 3"
                      className="w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0]"
                    />
                    <p className="text-xs text-gray-400 mt-2">
                      We will move your predicted dates {variationDirection === "early" ? "earlier" : "later"} by this many days.
                    </p>
                  </>
                )}

                <label className="block text-sm font-medium mt-5 mb-2">Period duration (days)</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={periodDuration}
                  onChange={(e) => setPeriodDuration(e.target.value)}
                  className="w-full border border-rose-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#d9a0b0]"
                />

                <button
                  onClick={savePeriod}
                  className="mt-5 w-full bg-[#a3295c] text-white rounded-xl px-5 py-3 text-sm font-semibold hover:bg-[#84204a] flex justify-center items-center gap-2"
                >
                  <Plus size={17} /> Save period details
                </button>

                {periodNotice && (
                  <p role="status" className="text-xs mt-3 text-[#a3295c]">{periodNotice}</p>
                )}
              </Card>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Card>
                <p className="text-xs text-gray-400">Current cycle day</p>
                <h3 className="text-2xl font-bold mt-2">{cycleDay || "—"}</h3>
                <p className="text-xs text-gray-400 mt-1">Based on your last period date</p>
              </Card>
              <Card>
                <p className="text-xs text-gray-400">Cycle phase</p>
                <h3 className="text-xl font-bold mt-2">{phase.emoji} {phase.name}</h3>
                <p className="text-xs text-gray-400 mt-1">Estimated phase</p>
              </Card>
              <Card>
                <p className="text-xs text-gray-400">Next estimated period</p>
                <h3 className="text-lg font-bold mt-2">{nextPeriod ? formatDate(nextPeriod) : "—"}</h3>
                <p className="text-xs text-gray-400 mt-1">
                  {cycleType === "variable" && usualNextPeriod
                    ? `Usually ${formatDate(usualNextPeriod)}, shifted ${variationDays || 0} day(s) ${variationDirection}`
                    : "Based on your cycle length"}
                </p>
              </Card>
              <Card>
                <p className="text-xs text-gray-400">Average cycle length</p>
                <h3 className="text-2xl font-bold mt-2">{cycleLength || "—"} days</h3>
                <p className="text-xs text-gray-400 mt-1">
                  {cycleType === "variable"
                    ? `Variable: ${variationDays || 0} day(s) ${variationDirection}`
                    : "Fixed cycle"}
                </p>
              </Card>
            </div>

            <Card>
              <h3 className="font-bold text-lg mb-4">The four cycle phases</h3>
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { name: "Menstrual", emoji: "🌸", text: "The days when menstrual bleeding occurs.", color: "bg-rose-50" },
                  { name: "Follicular", emoji: "🌱", text: "The phase leading up to ovulation.", color: "bg-green-50" },
                  { name: "Ovulation", emoji: "✨", text: "An egg may be released around this time.", color: "bg-amber-50" },
                  { name: "Luteal", emoji: "🌙", text: "The phase after ovulation.", color: "bg-purple-50" },
                ].map((item) => (
                  <div key={item.name} className={`${item.color} rounded-2xl p-4`}>
                    <div className="text-3xl">{item.emoji}</div>
                    <h4 className="font-bold mt-3">{item.name}</h4>
                    <p className="text-xs text-gray-500 mt-2 leading-5">{item.text}</p>
                  </div>
                ))}
              </div>
            </Card>

            {bunny}
            <p className="text-xs text-gray-400 leading-5">
              Cycle phases, period dates and ovulation dates are estimates based on the information entered. They are not medical predictions and should not be used to prevent pregnancy.
            </p>
          </div>
        )}

        {activeView === "wellness" && (
          <div className="grid xl:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-[22px] bg-[#fff0f4] border border-[#d9a0b0]/60 flex items-center justify-center text-4xl shadow-sm">
                  {moods.find((item) => item.label === mood)?.emoji || "🐰"}
                </div>
                <div>
                  <h3 className="text-xl font-bold">Your little check-in 🌷</h3>
                  <p className="text-sm text-gray-500 mt-1">A gentle space to tell us how you feel.</p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-[#fff7f8] border border-[#d9a0b0]/50 p-4">
                <p className="text-sm font-semibold">
                  {mood ? `You're feeling ${mood.toLowerCase()} today. Sending you love!` : "Hi bestie! Pick the face that feels most like you today."}
                </p>
                <p className="text-xs text-gray-500 mt-1">No judgement here. Every feeling is welcome. 💗</p>
              </div>

              <p className="text-sm text-gray-500 mt-6">How are you feeling today?</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                {moods.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => { setMood(item.label); setCheckInDone(false); }}
                    className={`rounded-2xl border p-4 text-sm font-medium transition-all hover:-translate-y-0.5 ${
                      mood === item.label
                        ? "border-[#a3295c] bg-[#fff0f4] text-[#a3295c] shadow-md"
                        : "border-[#d9a0b0]/50 hover:bg-[#fff7f8]"
                    }`}
                  >
                    <span className="text-2xl block mb-1">{item.emoji}</span>
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 mt-8 mb-3">
                <Activity size={19} className="text-[#a3295c]" />
                <h4 className="font-semibold">Energy level</h4>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={energy}
                onChange={(e) => { setEnergy(Number(e.target.value)); setCheckInDone(false); }}
                className="w-full accent-rose-600"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>Very low</span><span>Very high</span>
              </div>
              <p className="text-sm text-[#a3295c] mt-2 font-medium">Energy: {energy}/5</p>

              <h4 className="font-semibold mt-8 mb-3">Any symptoms today?</h4>
              <div className="flex flex-wrap gap-2">
                {symptomOptions.map((item) => (
                  <button
                    key={item}
                    onClick={() => toggleSymptom(item)}
                    className={`rounded-full border px-4 py-2 text-sm ${
                      symptoms.includes(item)
                        ? "bg-rose-100 border-rose-400 text-[#a3295c]"
                        : "border-[#d9a0b0]/50 text-gray-600 hover:bg-rose-50"
                    }`}
                  >
                    {symptoms.includes(item) && <Check size={13} className="inline mr-1" />}
                    {item}
                  </button>
                ))}
              </div>

              <button
                onClick={saveCheckIn}
                disabled={!mood}
                className="mt-7 bg-[#a3295c] text-white rounded-xl px-6 py-3 font-semibold text-sm hover:bg-[#84204a] disabled:opacity-40"
              >
                Save my check-in 💗
              </button>

              {checkInDone && (
                <div role="status" className="mt-4 rounded-2xl border border-[#d9a0b0]/60 bg-[#fff4f6] p-4 text-sm">
                  🐰 Your check-in has been saved. You deserve a soft moment today. 💕
                </div>
              )}
              <p className="text-xs text-gray-400 mt-4">
                Your entries are saved on this device and synced to your account when you are online.
              </p>
            </Card>

            <div className="space-y-5">
              {bunny}
              <Card>
                <h3 className="font-bold text-lg mb-4">Your recent check-ins</h3>
                {wellnessHistory.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-3">🌷</div>
                    <p className="text-sm text-gray-500">Your mood and symptom history will appear here.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[520px] overflow-y-auto">
                    {wellnessHistory.map((entry) => (
                      <div key={entry.id} className="rounded-2xl border border-rose-100 p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-sm">
                              {moods.find((item) => item.label === entry.mood)?.emoji || "🌷"} {entry.mood}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">{formatDate(new Date(`${entry.date}T12:00:00`))}</p>
                          </div>
                          <button
                            onClick={() => removeCheckIn(entry.id)}
                            className="text-gray-400 hover:text-red-500"
                            aria-label="Delete check-in"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">Energy: {entry.energy}/5</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {(entry.symptoms || []).map((symptom) => (
                            <span key={symptom} className="text-[11px] bg-rose-50 text-[#a3295c] rounded-full px-2 py-1">
                              {symptom}
                            </span>
                          ))}
                          {(!entry.symptoms || entry.symptoms.length === 0) && (
                            <span className="text-xs text-gray-400">No symptoms selected</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}

        {activeView === "insights" && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <Card>
                <CalendarDays className="text-[#a3295c] mb-4" size={25} />
                <p className="text-xs text-gray-400">Current cycle day</p>
                <h3 className="text-2xl font-bold mt-1">{cycleDay || "—"}</h3>
              </Card>
              <Card>
                <Heart className="text-rose-500 mb-4" size={25} />
                <p className="text-xs text-gray-400">Cycle phase</p>
                <h3 className="text-lg font-bold mt-1">{phase.emoji} {phase.name}</h3>
              </Card>
              <Card>
                <Smile className="text-purple-500 mb-4" size={25} />
                <p className="text-xs text-gray-400">Wellness check-ins</p>
                <h3 className="text-2xl font-bold mt-1">{wellnessHistory.length}</h3>
              </Card>
              <Card>
                <Droplets className="text-rose-500 mb-4" size={25} />
                <p className="text-xs text-gray-400">Period records</p>
                <h3 className="text-2xl font-bold mt-1">{periodStarts.length}</h3>
              </Card>
            </div>

            <Card>
              <h3 className="font-bold text-lg mb-3">Your cycle snapshot</h3>
              {validLastPeriod ? (
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="rounded-2xl bg-rose-50 p-5">
                    <p className="text-xs text-gray-500">Last period started</p>
                    <p className="font-bold text-lg mt-1">{formatDate(validLastPeriod)}</p>
                  </div>
                  <div className="rounded-2xl bg-purple-50 p-5">
                    <p className="text-xs text-gray-500">Next estimated period</p>
                    <p className="font-bold text-lg mt-1">{formatDate(nextPeriod)}</p>
                  </div>
                  <div className="rounded-2xl bg-amber-50 p-5">
                    <p className="text-xs text-gray-500">Estimated ovulation</p>
                    <p className="font-bold text-lg mt-1">{formatDate(ovulationDate)}</p>
                  </div>
                  <div className="rounded-2xl bg-green-50 p-5">
                    <p className="text-xs text-gray-500">Average cycle length</p>
                    <p className="font-bold text-lg mt-1">{cycleLength} days</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Add your last period date in Cycle Tracker to see your cycle snapshot.
                </p>
              )}
            </Card>

            <div className="grid md:grid-cols-2 gap-5">
              <Card>
                <Sun className="text-amber-500 mb-4" size={27} />
                <h3 className="font-bold text-lg">Understanding your cycle</h3>
                <p className="text-sm text-gray-500 leading-6 mt-3">
                  Menstrual cycles involve hormonal changes throughout the month. Cycle length and symptoms can differ from person to person.
                </p>
              </Card>
              <Card>
                <Moon className="text-purple-500 mb-4" size={27} />
                <h3 className="font-bold text-lg">Sleep and wellbeing</h3>
                <p className="text-sm text-gray-500 leading-6 mt-3">
                  Sleep, stress and daily routines can influence how you feel. Recording patterns may help you discuss concerns with a healthcare professional.
                </p>
              </Card>
              <Card>
                <Coffee className="text-amber-700 mb-4" size={27} />
                <h3 className="font-bold text-lg">Your mood patterns</h3>
                <p className="text-sm text-gray-500 leading-6 mt-3">
                  {wellnessHistory.length
                    ? `You have recorded ${wellnessHistory.length} wellness check-in${wellnessHistory.length === 1 ? "" : "s"}. Keep checking in to notice patterns over time.`
                    : "Start recording your mood and energy to build your personal wellness history."}
                </p>
              </Card>
              <Card>
                <Sparkles className="text-indigo-500 mb-4" size={27} />
                <h3 className="font-bold text-lg">Personalised insights</h3>
                <p className="text-sm text-gray-500 leading-6 mt-3">
                  As you record more cycles and check-ins, you can start noticing patterns. These estimates are educational and are not a diagnosis.
                </p>
              </Card>
            </div>

            {bunny}
            <p className="text-xs text-gray-400 leading-5">
              Femmely is a wellness tracking tool, not a medical service. Cycle and ovulation estimates can be inaccurate, especially when cycles vary. Do not use them as contraception. Contact a healthcare professional about severe, persistent or worrying symptoms.
            </p>
          </div>
        )}

        {activeView === "settings" && (
          <SettingsPage
            onUserUpdate={onUserUpdate}
            onEditHealth={() => { setActiveView("dashboard"); setEditProfile(true); }}
            onLogout={handleLogout}
          />
        )}

        <footer className="text-center text-xs text-gray-400 mt-10">
          Made with care for every woman's journey · Femmely 💗
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;