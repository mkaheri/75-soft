/* ============================================================
   75 Soft — Exercise Database (59), Vector Diagrams & 10 Routines
   ============================================================ */

const PINNED_WORKOUT_TAGS = ["Walk", "Run", "Lift"];
const OTHER_WORKOUT_SUGGESTIONS = ["Pilates", "Basketball", "Cycle", "Yoga", "Tennis", "Pickleball", "Rowing"];
const EXERCISE_GROUPS = [
  "All",
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quads",
  "Hamstrings & Glutes",
  "Calves",
  "Core",
  "Running & Cardio",
];

const GROUP_ACCENTS = {
  Chest: "#ff3b30",
  Back: "#007aff",
  Shoulders: "#ff9500",
  Biceps: "#5856d6",
  Triceps: "#af52de",
  Quads: "#28cd41",
  "Hamstrings & Glutes": "#ff2d55",
  Calves: "#00a3a3",
  Core: "#f97316",
  "Running & Cardio": "#16a34a",
};

const EXERCISE_SVGS = {
  bench: `<path d="M4 17h16M7 17v4M17 17v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><path d="M7 14h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M6 8h12M6 5.5v5M18 5.5v5M10 14l-1-6M14 14l1-6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  incline: `<path d="M4 19h16M6 19l8-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><path d="M11 10l4-3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7 7.5l2-2M14 4.5l2 2M10 11L8 7M13 9l2-3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  fly: `<path d="M12 16v4M8 20h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/><circle cx="12" cy="8" r="2" fill="currentColor"/><path d="M12 10v6M12 12c-3-1-5.5-2.5-7-5M12 12c3-1 5.5-2.5 7-5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="4.5" cy="6.5" r="1.4" fill="currentColor"/><circle cx="19.5" cy="6.5" r="1.4" fill="currentColor"/>`,
  dip: `<path d="M5 9v11M19 9v11M3 10h4M17 10h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><circle cx="12" cy="6.2" r="2" fill="currentColor"/><path d="M12 8.2v6M12 9.5L7 10M12 9.5l5 .5M12 14.2l-1.5 4.2M12 14.2l1.5 4.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  pullup: `<path d="M4 5h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".6"/><circle cx="12" cy="9.5" r="2" fill="currentColor"/><path d="M8.5 5v3l3.5 3 3.5-3V5M12 11.5v5.5M12 17l-1.8 4M12 17l1.8 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  row: `<circle cx="16.5" cy="7.5" r="1.9" fill="currentColor"/><path d="M7.5 14l7.5-5M7.5 14l-2 6M7.5 14l3.5 6M13 10.5l-1 5.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 17h7M9 15.6v2.8M15 15.6v2.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" opacity=".75"/>`,
  pulldown: `<path d="M12 3v3M5 7h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/><circle cx="12" cy="11.5" r="2" fill="currentColor"/><path d="M7 7l3 5.5M17 7l-3 5.5M12 13.5v4.5M9 18h6l1.5 3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  deadlift: `<circle cx="13.5" cy="6.8" r="2" fill="currentColor"/><path d="M8.5 13l4-4.2M8.5 13L7 19.5M8.5 13l3 6.5M12.2 10.2l.3 6.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 17.5h15M5.5 15v5M18.5 15v5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".75"/>`,
  ohp: `<circle cx="12" cy="10.2" r="2" fill="currentColor"/><path d="M12 12.2v5.5M12 17.7l-2.2 3.3M12 17.7l2.2 3.3M9.5 12.5L8 6.2M14.5 12.5L16 6.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 5.5h16M4.8 3.5v4M19.2 3.5v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".75"/>`,
  latraise: `<circle cx="12" cy="7.2" r="2" fill="currentColor"/><path d="M12 9.2v7.2M12 16.4l-2 4.6M12 16.4l2 4.6M12 11L4.8 9.2M12 11l7.2-1.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4.2" cy="9.2" r="1.4" fill="currentColor"/><circle cx="19.8" cy="9.2" r="1.4" fill="currentColor"/>`,
  curl: `<circle cx="11" cy="6.2" r="2" fill="currentColor"/><path d="M11 8.2v7.5M11 15.7l-1.6 5M11 15.7l2 5M11 10.2l3.8 1.4 2.2-3.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><rect x="15.7" y="6.8" width="2.8" height="2.8" rx=".8" fill="currentColor"/>`,
  tricep: `<path d="M16 4v16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".45"/><circle cx="9.5" cy="6.2" r="2" fill="currentColor"/><path d="M9.5 8.2v7.5M9.5 15.7l-1.5 5M9.5 15.7l2 5M9.5 10.2l3 2.5 2 3.5M16 8l-1.5 8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  squat: `<circle cx="11.5" cy="6.5" r="2" fill="currentColor"/><path d="M6.5 9.2h10" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity=".75"/><path d="M11.5 8.5l-1 5 4 2.2-.8 5M10.5 13.5l-2.5 3.5 1 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  legmachine: `<path d="M5 17h6l4-7M11 17v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".55"/><circle cx="9.5" cy="9" r="1.8" fill="currentColor"/><path d="M9.5 11l2.5 3.8 4.8-2.4M16.5 8l3 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  calf: `<path d="M5 19.5h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/><circle cx="12" cy="5.8" r="2" fill="currentColor"/><path d="M12 7.8v6.2M12 14l-2 4.5 2.5-.4M12 14l2 4.5 2.5-.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 16l-1.5-2.5M6 16l1.5-2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>`,
  core: `<path d="M4 18h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".45"/><circle cx="7" cy="11.8" r="1.9" fill="currentColor"/><path d="M8.8 12.6l5 1.8 4.8-1M8.8 12.6l-1.2 4.8M18.6 13.4l-1 4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  run: `<circle cx="14.5" cy="5.6" r="2" fill="currentColor"/><path d="M13.2 8.2l-2.6 4.4 3.2 2.2-1.8 5.2M10.6 12.6l-3.4 1.6-2 4.4M12.2 9.4l3.8 1.4 2.2-2.2M10.2 10.6l-3-1.4-2 2" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
  treadmill: `<path d="M4 18.5h15l2-9.5M18 9h2.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><circle cx="12" cy="5.6" r="1.9" fill="currentColor"/><path d="M11 8l-2 4 3 1.8-1.5 4M9 12l-2.5 2M10.5 9.2l3.8 1" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>`,
  sprint: `<path d="M3 10h4M2 14h5M4 18h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/><circle cx="16" cy="5.5" r="1.9" fill="currentColor"/><path d="M14.8 8l-3.2 4 3.8 2-2.2 5.4M11.6 12l-3.2 2.2M13.4 9l4.2 1.2 2.4-2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  bike: `<circle cx="6.5" cy="17" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8" opacity=".65"/><circle cx="17.5" cy="17" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8" opacity=".65"/><path d="M6.5 17l4.5-6h4.5l2 6M11 11l1.5 6M14.5 8h2.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12.5" cy="5.4" r="1.6" fill="currentColor"/>`,
  rower: `<path d="M4 18h16M7 18v-2.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" opacity=".5"/><circle cx="11" cy="7.5" r="1.9" fill="currentColor"/><path d="M10.5 9.5l-1.5 5 5.5 1 2.2 2.2M9.5 12l6-1.5M16 9l2 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
};

function renderExerciseThumb(ill, group, size = "md") {
  const accent = GROUP_ACCENTS[group] || "#007aff";
  const svgBody = EXERCISE_SVGS[ill] || EXERCISE_SVGS.bench;
  return `<span class="ex-thumb is-${size}" style="--ex-accent:${accent};" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">${svgBody}</svg></span>`;
}

const EXERCISE_DATABASE = [
  // Chest (7)
  { id: "barbell-bench", name: "Barbell Bench Press", group: "Chest", equipment: "Barbell", kind: "strength", ill: "bench", prev: "155 lb × 8", defaultA: 155, defaultB: 8 },
  { id: "incline-db-press", name: "Incline Dumbbell Press", group: "Chest", equipment: "Dumbbell", kind: "strength", ill: "incline", prev: "55 lb × 10", defaultA: 55, defaultB: 10 },
  { id: "flat-db-press", name: "Flat Dumbbell Bench Press", group: "Chest", equipment: "Dumbbell", kind: "strength", ill: "bench", prev: "60 lb × 10", defaultA: 60, defaultB: 10 },
  { id: "cable-crossover", name: "Cable Chest Crossover", group: "Chest", equipment: "Cable", kind: "strength", ill: "fly", prev: "30 lb × 12", defaultA: 30, defaultB: 12 },
  { id: "db-flyes", name: "Dumbbell Flyes", group: "Chest", equipment: "Dumbbell", kind: "strength", ill: "fly", prev: "30 lb × 12", defaultA: 30, defaultB: 12 },
  { id: "weighted-dips", name: "Weighted Dips", group: "Chest", equipment: "Bodyweight", kind: "strength", ill: "dip", prev: "25 lb × 10", defaultA: 25, defaultB: 10 },
  { id: "push-ups", name: "Push-Ups", group: "Chest", equipment: "Bodyweight", kind: "strength", ill: "bench", prev: "0 lb × 20", defaultA: 0, defaultB: 20 },
  // Back (7)
  { id: "pull-ups", name: "Pull-Ups", group: "Back", equipment: "Bodyweight", kind: "strength", ill: "pullup", prev: "0 lb × 8", defaultA: 0, defaultB: 8 },
  { id: "barbell-row", name: "Barbell Bent-Over Row", group: "Back", equipment: "Barbell", kind: "strength", ill: "row", prev: "135 lb × 8", defaultA: 135, defaultB: 8 },
  { id: "lat-pulldown", name: "Lat Pulldown", group: "Back", equipment: "Cable", kind: "strength", ill: "pulldown", prev: "120 lb × 10", defaultA: 120, defaultB: 10 },
  { id: "seated-cable-row", name: "Seated Cable Row", group: "Back", equipment: "Cable", kind: "strength", ill: "row", prev: "110 lb × 12", defaultA: 110, defaultB: 12 },
  { id: "single-arm-db-row", name: "Single-Arm Dumbbell Row", group: "Back", equipment: "Dumbbell", kind: "strength", ill: "row", prev: "50 lb × 10", defaultA: 50, defaultB: 10 },
  { id: "face-pulls", name: "Face Pulls", group: "Back", equipment: "Cable", kind: "strength", ill: "pulldown", prev: "40 lb × 15", defaultA: 40, defaultB: 15 },
  { id: "conventional-deadlift", name: "Conventional Deadlift", group: "Back", equipment: "Barbell", kind: "strength", ill: "deadlift", prev: "225 lb × 5", defaultA: 225, defaultB: 5 },
  // Shoulders (6)
  { id: "ohp-barbell", name: "Overhead Barbell Press", group: "Shoulders", equipment: "Barbell", kind: "strength", ill: "ohp", prev: "95 lb × 8", defaultA: 95, defaultB: 8 },
  { id: "seated-db-shoulder", name: "Seated Dumbbell Shoulder Press", group: "Shoulders", equipment: "Dumbbell", kind: "strength", ill: "ohp", prev: "40 lb × 10", defaultA: 40, defaultB: 10 },
  { id: "db-lateral-raise", name: "Dumbbell Lateral Raise", group: "Shoulders", equipment: "Dumbbell", kind: "strength", ill: "latraise", prev: "20 lb × 15", defaultA: 20, defaultB: 15 },
  { id: "cable-lateral-raise", name: "Cable Lateral Raise", group: "Shoulders", equipment: "Cable", kind: "strength", ill: "latraise", prev: "15 lb × 15", defaultA: 15, defaultB: 15 },
  { id: "rear-delt-fly", name: "Rear Delt Reverse Fly", group: "Shoulders", equipment: "Dumbbell", kind: "strength", ill: "fly", prev: "20 lb × 15", defaultA: 20, defaultB: 15 },
  { id: "arnold-press", name: "Arnold Press", group: "Shoulders", equipment: "Dumbbell", kind: "strength", ill: "ohp", prev: "35 lb × 10", defaultA: 35, defaultB: 10 },
  // Biceps (5)
  { id: "barbell-curl", name: "Barbell Curl", group: "Biceps", equipment: "Barbell", kind: "strength", ill: "curl", prev: "65 lb × 10", defaultA: 65, defaultB: 10 },
  { id: "incline-db-curl", name: "Incline Dumbbell Curl", group: "Biceps", equipment: "Dumbbell", kind: "strength", ill: "curl", prev: "25 lb × 12", defaultA: 25, defaultB: 12 },
  { id: "hammer-curl", name: "Hammer Curl", group: "Biceps", equipment: "Dumbbell", kind: "strength", ill: "curl", prev: "30 lb × 12", defaultA: 30, defaultB: 12 },
  { id: "preacher-curl", name: "EZ-Bar Preacher Curl", group: "Biceps", equipment: "EZ-Bar", kind: "strength", ill: "curl", prev: "65 lb × 10", defaultA: 65, defaultB: 10 },
  { id: "cable-rope-curl", name: "Cable Rope Curl", group: "Biceps", equipment: "Cable", kind: "strength", ill: "curl", prev: "40 lb × 12", defaultA: 40, defaultB: 12 },
  // Triceps (5)
  { id: "tricep-pushdown", name: "Tricep Rope Pushdown", group: "Triceps", equipment: "Cable", kind: "strength", ill: "tricep", prev: "45 lb × 12", defaultA: 45, defaultB: 12 },
  { id: "oh-cable-ext", name: "Overhead Cable Extension", group: "Triceps", equipment: "Cable", kind: "strength", ill: "tricep", prev: "40 lb × 12", defaultA: 40, defaultB: 12 },
  { id: "skull-crushers", name: "EZ-Bar Skull Crushers", group: "Triceps", equipment: "EZ-Bar", kind: "strength", ill: "bench", prev: "65 lb × 10", defaultA: 65, defaultB: 10 },
  { id: "close-grip-bench", name: "Close-Grip Bench Press", group: "Triceps", equipment: "Barbell", kind: "strength", ill: "bench", prev: "135 lb × 8", defaultA: 135, defaultB: 8 },
  { id: "bench-dips", name: "Bench Dips", group: "Triceps", equipment: "Bodyweight", kind: "strength", ill: "dip", prev: "0 lb × 15", defaultA: 0, defaultB: 15 },
  // Quads (6)
  { id: "back-squat", name: "Barbell Back Squat", group: "Quads", equipment: "Barbell", kind: "strength", ill: "squat", prev: "185 lb × 8", defaultA: 185, defaultB: 8 },
  { id: "leg-press", name: "Leg Press", group: "Quads", equipment: "Machine", kind: "strength", ill: "legmachine", prev: "270 lb × 12", defaultA: 270, defaultB: 12 },
  { id: "bulgarian-split-squat", name: "Bulgarian Split Squat", group: "Quads", equipment: "Dumbbell", kind: "strength", ill: "squat", prev: "35 lb × 10", defaultA: 35, defaultB: 10 },
  { id: "goblet-squat", name: "Goblet Squat", group: "Quads", equipment: "Dumbbell", kind: "strength", ill: "squat", prev: "50 lb × 12", defaultA: 50, defaultB: 12 },
  { id: "leg-extension", name: "Leg Extension", group: "Quads", equipment: "Machine", kind: "strength", ill: "legmachine", prev: "110 lb × 12", defaultA: 110, defaultB: 12 },
  { id: "walking-lunges", name: "Walking Lunges", group: "Quads", equipment: "Dumbbell", kind: "strength", ill: "squat", prev: "30 lb × 12", defaultA: 30, defaultB: 12 },
  // Hamstrings & Glutes (5)
  { id: "rdl", name: "Romanian Deadlift", group: "Hamstrings & Glutes", equipment: "Barbell", kind: "strength", ill: "deadlift", prev: "135 lb × 10", defaultA: 135, defaultB: 10 },
  { id: "hip-thrust", name: "Barbell Hip Thrust", group: "Hamstrings & Glutes", equipment: "Barbell", kind: "strength", ill: "legmachine", prev: "185 lb × 10", defaultA: 185, defaultB: 10 },
  { id: "lying-leg-curl", name: "Lying Leg Curl", group: "Hamstrings & Glutes", equipment: "Machine", kind: "strength", ill: "legmachine", prev: "85 lb × 12", defaultA: 85, defaultB: 12 },
  { id: "seated-leg-curl", name: "Seated Leg Curl", group: "Hamstrings & Glutes", equipment: "Machine", kind: "strength", ill: "legmachine", prev: "95 lb × 12", defaultA: 95, defaultB: 12 },
  { id: "glute-kickback", name: "Cable Glute Kickback", group: "Hamstrings & Glutes", equipment: "Cable", kind: "strength", ill: "legmachine", prev: "25 lb × 15", defaultA: 25, defaultB: 15 },
  // Calves (2)
  { id: "standing-calf", name: "Standing Calf Raise", group: "Calves", equipment: "Machine", kind: "strength", ill: "calf", prev: "135 lb × 15", defaultA: 135, defaultB: 15 },
  { id: "seated-calf", name: "Seated Calf Raise", group: "Calves", equipment: "Machine", kind: "strength", ill: "calf", prev: "90 lb × 15", defaultA: 90, defaultB: 15 },
  // Core (5)
  { id: "hanging-leg-raise", name: "Hanging Leg Raise", group: "Core", equipment: "Bodyweight", kind: "strength", ill: "pullup", prev: "0 lb × 12", defaultA: 0, defaultB: 12 },
  { id: "cable-crunch", name: "Cable Crunch", group: "Core", equipment: "Cable", kind: "strength", ill: "core", prev: "70 lb × 15", defaultA: 70, defaultB: 15 },
  { id: "weighted-plank", name: "Weighted Plank (sec)", group: "Core", equipment: "Bodyweight", kind: "strength", ill: "core", prev: "25 lb × 60", defaultA: 25, defaultB: 60 },
  { id: "ab-wheel", name: "Ab Wheel Rollout", group: "Core", equipment: "Wheel", kind: "strength", ill: "core", prev: "0 lb × 12", defaultA: 0, defaultB: 12 },
  { id: "russian-twist", name: "Russian Twist", group: "Core", equipment: "Plate", kind: "strength", ill: "core", prev: "25 lb × 20", defaultA: 25, defaultB: 20 },
  // Running & Cardio (11)
  { id: "outdoor-run", name: "Outdoor Run", group: "Running & Cardio", equipment: "GPS", kind: "running", ill: "run", prev: "1.0 mi · 9:40", defaultA: 1.0, defaultB: 9.5 },
  { id: "treadmill-run", name: "Treadmill Run", group: "Running & Cardio", equipment: "Treadmill", kind: "running", ill: "treadmill", prev: "1.0 mi · 9:30", defaultA: 1.0, defaultB: 9.5 },
  { id: "zone2-run", name: "Zone 2 Easy Run", group: "Running & Cardio", equipment: "GPS", kind: "running", ill: "run", prev: "1.0 mi · 10:30", defaultA: 1.0, defaultB: 10.5 },
  { id: "tempo-run", name: "Tempo Run", group: "Running & Cardio", equipment: "GPS", kind: "running", ill: "sprint", prev: "1.0 mi · 8:20", defaultA: 1.0, defaultB: 8.3 },
  { id: "interval-sprints", name: "Interval Sprints", group: "Running & Cardio", equipment: "Track", kind: "running", ill: "sprint", prev: "0.25 mi · 1:45", defaultA: 0.25, defaultB: 1.75 },
  { id: "hill-repeats", name: "Hill Repeats", group: "Running & Cardio", equipment: "Outdoor", kind: "running", ill: "sprint", prev: "0.20 mi · 1:40", defaultA: 0.2, defaultB: 1.6 },
  { id: "warmup-jog", name: "Warm-Up / Cooldown Jog", group: "Running & Cardio", equipment: "Outdoor", kind: "running", ill: "run", prev: "1.0 mi · 11:00", defaultA: 1.0, defaultB: 11.0 },
  { id: "outdoor-walk", name: "Outdoor Walk", group: "Running & Cardio", equipment: "Outdoor", kind: "running", ill: "run", prev: "0.5 mi · 8:30", defaultA: 0.5, defaultB: 8.5 },
  { id: "incline-walk", name: "Incline Treadmill Walk", group: "Running & Cardio", equipment: "Treadmill", kind: "running", ill: "treadmill", prev: "1.0 mi · 17:00", defaultA: 1.0, defaultB: 17.0 },
  { id: "cycling-spin", name: "Cycling / Spin", group: "Running & Cardio", equipment: "Bike", kind: "running", ill: "bike", prev: "5.0 mi · 18:00", defaultA: 5.0, defaultB: 18.0 },
  { id: "rowing-machine", name: "Rowing Machine", group: "Running & Cardio", equipment: "Rower", kind: "running", ill: "rower", prev: "1.2 mi · 10:00", defaultA: 1.2, defaultB: 10.0 },
];

const findDbExercise = (id) => EXERCISE_DATABASE.find((e) => e.id === id) || EXERCISE_DATABASE[0];

const PRESET_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "legs", label: "Legs" },
  { id: "running", label: "Running" },
  { id: "full", label: "Full Body" },
];

const PRESET_WORKOUTS = [
  {
    id: "preset-push",
    title: "45-Min Push Day",
    catKey: "push",
    tag: "Push",
    subtitle: "Chest · Shoulders · Triceps · 5 exercises",
    accent: "#ff3b30",
    icon: "dumbbell",
    exercises: [
      { id: "barbell-bench", sets: [{ weight: 155, reps: 8 }, { weight: 165, reps: 6 }, { weight: 165, reps: 6 }] },
      { id: "incline-db-press", sets: [{ weight: 55, reps: 10 }, { weight: 55, reps: 10 }, { weight: 60, reps: 8 }] },
      { id: "seated-db-shoulder", sets: [{ weight: 40, reps: 10 }, { weight: 40, reps: 9 }, { weight: 40, reps: 8 }] },
      { id: "db-lateral-raise", sets: [{ weight: 20, reps: 15 }, { weight: 20, reps: 14 }] },
      { id: "tricep-pushdown", sets: [{ weight: 45, reps: 12 }, { weight: 50, reps: 10 }] },
    ],
  },
  {
    id: "preset-pull",
    title: "45-Min Pull Day",
    catKey: "pull",
    tag: "Pull",
    subtitle: "Back · Rear Delts · Biceps · 5 exercises",
    accent: "#007aff",
    icon: "dumbbell",
    exercises: [
      { id: "pull-ups", sets: [{ weight: 0, reps: 8 }, { weight: 0, reps: 8 }, { weight: 0, reps: 7 }] },
      { id: "barbell-row", sets: [{ weight: 135, reps: 8 }, { weight: 145, reps: 8 }, { weight: 145, reps: 7 }] },
      { id: "lat-pulldown", sets: [{ weight: 120, reps: 10 }, { weight: 130, reps: 9 }] },
      { id: "face-pulls", sets: [{ weight: 40, reps: 15 }, { weight: 45, reps: 15 }] },
      { id: "incline-db-curl", sets: [{ weight: 25, reps: 12 }, { weight: 25, reps: 10 }] },
    ],
  },
  {
    id: "preset-legs",
    title: "45-Min Leg Day",
    catKey: "legs",
    tag: "Legs",
    subtitle: "Quads · Hamstrings · Calves · 5 exercises",
    accent: "#28cd41",
    icon: "dumbbell",
    exercises: [
      { id: "back-squat", sets: [{ weight: 185, reps: 8 }, { weight: 205, reps: 6 }, { weight: 205, reps: 6 }] },
      { id: "rdl", sets: [{ weight: 135, reps: 10 }, { weight: 155, reps: 8 }, { weight: 155, reps: 8 }] },
      { id: "bulgarian-split-squat", sets: [{ weight: 35, reps: 10 }, { weight: 35, reps: 10 }] },
      { id: "lying-leg-curl", sets: [{ weight: 85, reps: 12 }, { weight: 90, reps: 10 }] },
      { id: "standing-calf", sets: [{ weight: 135, reps: 15 }, { weight: 145, reps: 15 }] },
    ],
  },
  {
    id: "preset-upper",
    title: "45-Min Upper Body",
    catKey: "full",
    tag: "Upper",
    subtitle: "Chest · Back · Arms · 5 exercises",
    accent: "#5856d6",
    icon: "dumbbell",
    exercises: [
      { id: "barbell-bench", sets: [{ weight: 155, reps: 8 }, { weight: 155, reps: 8 }] },
      { id: "seated-cable-row", sets: [{ weight: 110, reps: 12 }, { weight: 120, reps: 10 }] },
      { id: "seated-db-shoulder", sets: [{ weight: 40, reps: 10 }, { weight: 40, reps: 10 }] },
      { id: "hammer-curl", sets: [{ weight: 30, reps: 12 }, { weight: 30, reps: 10 }] },
      { id: "oh-cable-ext", sets: [{ weight: 40, reps: 12 }, { weight: 45, reps: 10 }] },
    ],
  },
  {
    id: "preset-lower-core",
    title: "45-Min Lower + Core",
    catKey: "legs",
    tag: "Legs",
    subtitle: "Glutes · Quads · Abs · 5 exercises",
    accent: "#ff2d55",
    icon: "flame",
    exercises: [
      { id: "leg-press", sets: [{ weight: 270, reps: 12 }, { weight: 320, reps: 10 }] },
      { id: "hip-thrust", sets: [{ weight: 185, reps: 10 }, { weight: 205, reps: 10 }] },
      { id: "walking-lunges", sets: [{ weight: 30, reps: 12 }, { weight: 30, reps: 12 }] },
      { id: "leg-extension", sets: [{ weight: 110, reps: 12 }, { weight: 120, reps: 12 }] },
      { id: "hanging-leg-raise", sets: [{ weight: 0, reps: 12 }, { weight: 0, reps: 12 }] },
    ],
  },
  {
    id: "preset-full",
    title: "45-Min Full Body",
    catKey: "full",
    tag: "Full Body",
    subtitle: "Compound Strength · 5 exercises",
    accent: "#ff9500",
    icon: "flame",
    exercises: [
      { id: "goblet-squat", sets: [{ weight: 50, reps: 12 }, { weight: 55, reps: 10 }] },
      { id: "flat-db-press", sets: [{ weight: 55, reps: 10 }, { weight: 60, reps: 8 }] },
      { id: "single-arm-db-row", sets: [{ weight: 50, reps: 10 }, { weight: 50, reps: 10 }] },
      { id: "rdl", sets: [{ weight: 135, reps: 10 }, { weight: 135, reps: 10 }] },
      { id: "weighted-plank", sets: [{ weight: 25, reps: 60 }, { weight: 25, reps: 60 }] },
    ],
  },
  {
    id: "preset-zone2",
    title: "45-Min Zone 2 Easy Run",
    catKey: "running",
    tag: "Running",
    subtitle: "Running · 4.5 mi · Aerobic Base",
    accent: "#16a34a",
    icon: "route",
    exercises: [
      { id: "zone2-run", sets: [{ dist: 1.0, timeMin: 10.5 }, { dist: 1.0, timeMin: 10.5 }, { dist: 1.0, timeMin: 10.5 }, { dist: 1.0, timeMin: 10.5 }] },
      { id: "outdoor-walk", sets: [{ dist: 0.5, timeMin: 8.5 }] },
    ],
  },
  {
    id: "preset-tempo",
    title: "45-Min Tempo Run",
    catKey: "running",
    tag: "Running",
    subtitle: "Running · 4.5 mi · Threshold Splits",
    accent: "#00a3a3",
    icon: "route",
    exercises: [
      { id: "warmup-jog", sets: [{ dist: 1.0, timeMin: 11.0 }] },
      { id: "tempo-run", sets: [{ dist: 1.0, timeMin: 8.3 }, { dist: 1.0, timeMin: 8.3 }, { dist: 1.0, timeMin: 8.3 }] },
      { id: "outdoor-walk", sets: [{ dist: 0.5, timeMin: 8.5 }] },
    ],
  },
  {
    id: "preset-intervals",
    title: "45-Min Speed Intervals",
    catKey: "running",
    tag: "Running",
    subtitle: "Running · 6 × 0.25 mi Repeats",
    accent: "#ff3b30",
    icon: "route",
    exercises: [
      { id: "warmup-jog", sets: [{ dist: 1.0, timeMin: 11.0 }] },
      {
        id: "interval-sprints",
        sets: [
          { dist: 0.25, timeMin: 1.75 },
          { dist: 0.25, timeMin: 1.75 },
          { dist: 0.25, timeMin: 1.75 },
          { dist: 0.25, timeMin: 1.75 },
          { dist: 0.25, timeMin: 1.75 },
          { dist: 0.25, timeMin: 1.75 },
        ],
      },
      { id: "outdoor-walk", sets: [{ dist: 0.5, timeMin: 8.5 }] },
    ],
  },
  {
    id: "preset-walk-run",
    title: "45-Min Walk / Run Mix",
    catKey: "running",
    tag: "Running",
    subtitle: "Running · 4.0 mi · Run + Incline Walk",
    accent: "#28cd41",
    icon: "route",
    exercises: [
      { id: "outdoor-run", sets: [{ dist: 1.0, timeMin: 9.5 }, { dist: 1.0, timeMin: 9.5 }, { dist: 1.0, timeMin: 9.5 }] },
      { id: "incline-walk", sets: [{ dist: 1.0, timeMin: 17.0 }] },
    ],
  },
];

export {
  PINNED_WORKOUT_TAGS,
  OTHER_WORKOUT_SUGGESTIONS,
  EXERCISE_GROUPS,
  GROUP_ACCENTS,
  EXERCISE_SVGS,
  renderExerciseThumb,
  EXERCISE_DATABASE,
  findDbExercise,
  PRESET_CATEGORIES,
  PRESET_WORKOUTS,
};
