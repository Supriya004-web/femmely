export const AGE_RANGES = [
  { value: "under-15", label: "Under 15" },
  { value: "15-17", label: "15 – 17" },
  { value: "18-24", label: "18 – 24" },
  { value: "25-34", label: "25 – 34" },
  { value: "35-44", label: "35 – 44" },
  { value: "45-54", label: "45 – 54" },
  { value: "55-plus", label: "55 and above" },
];

export const GENDERS = [
  { value: "female", label: "Female" },
  { value: "non-binary", label: "Non-binary" },
  { value: "transgender", label: "Transgender" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
];

export const LIFE_STAGES = [
  { value: "periods", label: "I get periods (regular or irregular)" },
  { value: "trying", label: "Trying to conceive" },
  { value: "pregnant", label: "I'm pregnant" },
  { value: "postpartum", label: "Recently gave birth" },
  { value: "menopause", label: "Perimenopause / menopause" },
  { value: "exploring", label: "Just want to understand my body" },
];

export const NONE_CONCERN = "None of these";
export const NOT_SURE = "Not sure";
export const OTHER = "Other";
export const NO_CONDITIONS = "No known medical conditions";

export const MEDICAL_OPTIONS = [
  "Diabetes",
  "Thyroid",
  "PCOS",
  "PCOD",
  "Anemia",
  "Blood Pressure",
  "Endometriosis",
  OTHER,
  NO_CONDITIONS,
];

const COMMON_CONCERNS = [
  "Painful periods", "Irregular periods", "Heavy bleeding", "Missed periods",
  "PMS / mood swings", "Fatigue", "Acne or excess hair growth", "Hair fall",
  "Weight changes", "Pelvic pain", "Vaginal itching or discharge", NONE_CONCERN,
];

const CONCERNS_BY_STAGE = {
  trying: [
    "Irregular periods", "Not conceiving yet", "Painful periods", "Tracking ovulation",
    "Acne or excess hair growth", "Weight changes", "Stress or anxiety", NONE_CONCERN,
  ],
  pregnant: [
    "Nausea / vomiting", "Back pain", "Swelling", "Fatigue", "Sleep problems",
    "Anxiety or mood changes", "Food and diet guidance", "Cramping or spotting", NONE_CONCERN,
  ],
  postpartum: [
    "Heavy or prolonged bleeding", "Pain or discomfort", "Mood changes", "Extreme tiredness",
    "Hair fall", "Breastfeeding concerns", "Periods not returned", NONE_CONCERN,
  ],
  menopause: [
    "Hot flashes", "Irregular periods", "Sleep problems", "Mood changes",
    "Vaginal dryness", "Joint or body pain", "Weight changes", NONE_CONCERN,
  ],
};

// "Other" is always the last option
export const getConcernOptions = (stage) => [
  ...(CONCERNS_BY_STAGE[stage] || COMMON_CONCERNS),
  OTHER,
];

const REASONS = {
  periods: {
    title: "What do you think may be causing this?",
    options: [
      "Diagnosed PCOS / PCOD", "Thyroid issue", "Recent weight change", "High stress",
      "Changed diet or lifestyle", "Started or stopped birth control", "Periods just started recently", NOT_SURE,
    ],
  },
  trying: {
    title: "Tell us more about your journey",
    options: [
      "Trying for less than 6 months", "Trying for 6–12 months", "Trying for over a year",
      "Diagnosed PCOS / PCOD", "Irregular ovulation", "Past pregnancy loss", NOT_SURE,
    ],
  },
  pregnant: {
    title: "Tell us more about your pregnancy",
    options: [
      "First trimester", "Second trimester", "Third trimester", "First pregnancy",
      "Doctor said high-risk", "Gestational diabetes", "Thyroid issue", NOT_SURE,
    ],
  },
  postpartum: {
    title: "Tell us more about your recovery",
    options: [
      "Normal delivery", "C-section", "Breastfeeding", "Less than 6 weeks ago",
      "More than 6 weeks ago", "Poor sleep", NOT_SURE,
    ],
  },
  menopause: {
    title: "What is happening around this time?",
    options: [
      "Periods becoming irregular", "Periods stopped for over a year", "After surgery",
      "Family history of early menopause", "High stress", NOT_SURE,
    ],
  },
  exploring: {
    title: "What brings you here?",
    options: [
      "Curious about my cycle", "Want to track my periods", "Stress or lifestyle changes",
      "Family history of PCOS or thyroid", "Want health guidance", NOT_SURE,
    ],
  },
};

export const getReasonConfig = (stage) => {
  const config = REASONS[stage] || REASONS.exploring;
  return { ...config, options: [...config.options, OTHER] };
};

// Simple educational tips shown on the dashboard.
const TIPS = {
  "Painful periods": "Warmth, light movement and rest can ease cramps. Pain that stops you from daily life deserves a doctor's check.",
  "Irregular periods": "Keep logging your period start dates. A few months of data helps a doctor spot patterns.",
  "Heavy bleeding": "Soaking a pad every hour for several hours, or large clots, needs prompt medical attention.",
  "Missed periods": "Stress, weight change and thyroid or PCOS issues can all play a role. Consider a pregnancy test and a doctor visit if it continues.",
  "PMS / mood swings": "Regular sleep, balanced meals and gentle exercise often help. Log your mood daily to see your pattern.",
  "Fatigue": "Check your sleep, hydration and iron-rich foods. Persistent tiredness is worth a blood test.",
  "Acne or excess hair growth": "This can be linked to hormones such as PCOS. A doctor can guide you on testing.",
  "Nausea / vomiting": "Small frequent meals and staying hydrated help. Severe vomiting where you can't keep fluids down needs a doctor.",
  "Cramping or spotting": "Spotting or cramps in pregnancy should be checked by your doctor, especially if heavy or painful.",
  "Hot flashes": "Layered clothing, cooler rooms and avoiding triggers like spicy food or caffeine can help.",
  "Mood changes": "Your feelings are valid. If low mood lasts more than two weeks, please speak to a professional.",
  "Not conceiving yet": "Tracking your cycle helps. If you've been trying for 12 months (6 months if over 35), see a doctor.",
};

export const getGuidance = (profile) =>
  (profile?.concerns || []).filter((c) => TIPS[c]).slice(0, 4).map((c) => ({ concern: c, tip: TIPS[c] }));