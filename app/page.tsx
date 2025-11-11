"use client";

import React, { useEffect, useMemo, useState } from "react";

type Habit = {
  id: string;
  name: string;
  co2SavedPerAction: number;
};

type DayLog = {
  date: string;
  habitId: string;
  count: number;
};

type Stats = {
  totalActions: number;
  totalCo2Saved: number;
  currentStreak: number;
  bestStreak: number;
};

const DEFAULT_HABITS: Habit[] = [
  { id: "reusable-bottle", name: "Used reusable bottle", co2SavedPerAction: 0.05 },
  { id: "bike-to-work", name: "Biked / Walked instead of driving", co2SavedPerAction: 2 },
  { id: "no-meat-meal", name: "Ate a meat-free meal", co2SavedPerAction: 1.5 },
  { id: "recycled", name: "Sorted & recycled waste", co2SavedPerAction: 0.2 },
  { id: "public-transit", name: "Took public transit instead of driving", co2SavedPerAction: 1.8 },
  { id: "shorter-shower", name: "Took a 5-minute shower", co2SavedPerAction: 0.5 },
  { id: "cold-laundry", name: "Washed clothes on cold cycle", co2SavedPerAction: 0.6 },
  { id: "air-dry-laundry", name: "Air-dried laundry instead of using dryer", co2SavedPerAction: 1.1 },
  { id: "unplug-devices", name: "Unplugged electronics & chargers", co2SavedPerAction: 0.3 },
  { id: "plant-based-breakfast", name: "Ate a plant-based breakfast", co2SavedPerAction: 1 },
  { id: "carpool", name: "Carpooled or rode with someone else", co2SavedPerAction: 1.4 },
  { id: "reusable-coffee-cup", name: "Used a reusable coffee cup", co2SavedPerAction: 0.08 },
  { id: "composted-scraps", name: "Composted food scraps", co2SavedPerAction: 0.7 },
  { id: "local-shopping", name: "Bought from a local vendor", co2SavedPerAction: 0.9 },
  { id: "bulk-shopping", name: "Bought goods in bulk to reduce packaging", co2SavedPerAction: 0.4 },
  { id: "reused-bag", name: "Brought reusable bags when shopping", co2SavedPerAction: 0.05 },
  { id: "digital-receipts", name: "Chose a digital receipt instead of paper", co2SavedPerAction: 0.02 },
  { id: "leftovers-meal", name: "Ate leftovers to avoid food waste", co2SavedPerAction: 0.6 },
  { id: "planted-tree", name: "Planted a tree or native plant", co2SavedPerAction: 2.5 },
  { id: "smart-thermostat", name: "Adjusted thermostat by 2°F to save energy", co2SavedPerAction: 1.2 },
  { id: "solar-charging", name: "Charged devices with solar power bank", co2SavedPerAction: 0.3 },
  { id: "led-lighting", name: "Swapped to LED or turned off unused lights", co2SavedPerAction: 0.2 },
];

const PLANT_STAGES = [
  { min: 0, label: "Seed in the soil" },
  { min: 0.5, label: "Tiny sprout" },
  { min: 1, label: "First leaf" },
  { min: 2, label: "Two leaves" },
  { min: 3, label: "Baby stem" },
  { min: 5, label: "Stronger stem" },
  { min: 7, label: "More leaves" },
  { min: 10, label: "Small plant" },
  { min: 15, label: "Bushy plant" },
  { min: 20, label: "Young tree" },
  { min: 30, label: "Taller tree" },
  { min: 40, label: "Thicker trunk" },
  { min: 50, label: "Mature tree" },
  { min: 65, label: "Dense foliage" },
  { min: 80, label: "Strong canopy" },
  { min: 100, label: "Big healthy tree" },
  { min: 130, label: "Habitat tree" },
  { min: 160, label: "Forest leader" },
  { min: 200, label: "Ancient tree" },
  { min: 250, label: "Legendary tree" },
];

const STORAGE_KEY_HABITS = "eco_tracker_habits_v1";
const STORAGE_KEY_LOGS = "eco_tracker_logs_v1";

function getToday(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function getPlantStageIndex(totalCo2: number): number {
  let stage = 0;
  for (let i = 0; i < PLANT_STAGES.length; i += 1) {
    if (totalCo2 >= PLANT_STAGES[i].min) {
      stage = i;
    }
  }
  return stage;
}

function mergeWithDefaultHabits(savedHabits: Habit[]): Habit[] {
  const merged = [...savedHabits];
  const seenIds = new Set(merged.map((habit) => habit.id));
  DEFAULT_HABITS.forEach((defaultHabit) => {
    if (!seenIds.has(defaultHabit.id)) {
      merged.push(defaultHabit);
    }
  });
  return merged.length > 0 ? merged : DEFAULT_HABITS;
}

function dateDiffInDays(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00`);
  const db = new Date(`${b}T00:00:00`);
  const diff = db.getTime() - da.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

function computeStats(logs: DayLog[], habits: Habit[]): Stats {
  if (logs.length === 0) {
    return { totalActions: 0, totalCo2Saved: 0, currentStreak: 0, bestStreak: 0 };
  }

  const habitMap: Record<string, Habit> = {};
  habits.forEach((h) => {
    habitMap[h.id] = h;
  });

  let totalActions = 0;
  let totalCo2Saved = 0;
  const uniqueDatesSet = new Set<string>();

  logs.forEach((log) => {
    totalActions += log.count;
    const habit = habitMap[log.habitId];
    if (habit) {
      totalCo2Saved += log.count * habit.co2SavedPerAction;
    }
    if (log.count > 0) uniqueDatesSet.add(log.date);
  });

  const uniqueDates = Array.from(uniqueDatesSet).sort();
  const today = getToday();

  // current streak: count back from today
  let currentStreak = 0;
  if (uniqueDatesSet.has(today)) {
    currentStreak = 1;
    let cursor = today;
    while (true) {
      const prev = new Date(`${cursor}T00:00:00`);
      prev.setDate(prev.getDate() - 1);
      const prevStr = prev.toISOString().slice(0, 10);
      if (uniqueDatesSet.has(prevStr)) {
        currentStreak += 1;
        cursor = prevStr;
      } else {
        break;
      }
    }
  }

  // best streak over all days
  let bestStreak = uniqueDates.length > 0 ? 1 : 0;
  let streak = bestStreak;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = uniqueDates[i - 1];
    const curr = uniqueDates[i];
    if (dateDiffInDays(prev, curr) === 1) {
      streak += 1;
    } else {
      if (streak > bestStreak) bestStreak = streak;
      streak = 1;
    }
  }
  if (streak > bestStreak) bestStreak = streak;

  return {
    totalActions,
    totalCo2Saved: parseFloat(totalCo2Saved.toFixed(2)),
    currentStreak,
    bestStreak,
  };
}

// --- Main page ---

export default function EcoTrackerPage() {
  const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
  const [logs, setLogs] = useState<DayLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getToday());
  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitCo2, setNewHabitCo2] = useState<string>("0.1");
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true);
    try {
      if (typeof window === "undefined") return;

      const savedHabits = window.localStorage.getItem(STORAGE_KEY_HABITS);
      const savedLogs = window.localStorage.getItem(STORAGE_KEY_LOGS);

      if (savedHabits) {
        const parsed = JSON.parse(savedHabits) as Habit[];
        if (Array.isArray(parsed)) {
          setHabits(mergeWithDefaultHabits(parsed));
        }
      }

      if (savedLogs) {
        const parsedLogs = JSON.parse(savedLogs) as DayLog[];
        if (Array.isArray(parsedLogs)) setLogs(parsedLogs);
      }

    } catch (e) {
      console.error("Failed to load Eco Tracker data:", e);
    }
  }, []);

  // Save to localStorage when data changes
  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY_HABITS, JSON.stringify(habits));
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
    } catch (e) {
      console.error("Failed to save Eco Tracker data:", e);
    }
  }, [habits, logs, mounted]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const stats = computeStats(logs, habits);
  const today = getToday();
  const plantStageIndex = getPlantStageIndex(stats.totalCo2Saved);
  const plantStage = PLANT_STAGES[plantStageIndex];
  const nextStage = PLANT_STAGES[plantStageIndex + 1];
  const co2ToNext = nextStage ? Math.max(0, nextStage.min - stats.totalCo2Saved) : 0;
  const stageProgress = (() => {
    if (!nextStage) return 1;
    const prevMin = plantStage.min;
    const range = nextStage.min - prevMin || 1;
    return Math.min(1, Math.max(0, (stats.totalCo2Saved - prevMin) / range));
  })();
  const plantProgress = Math.round(stageProgress * 100);
  const savedDates = useMemo(() => {
    return Array.from(new Set(logs.map((log) => log.date))).sort((a, b) => (a < b ? 1 : -1));
  }, [logs]);
  const yesterday = useMemo(() => {
    const base = new Date(`${today}T00:00:00`);
    base.setDate(base.getDate() - 1);
    return base.toISOString().slice(0, 10);
  }, [today]);

  const co2ForDate = useMemo(() => {
    if (!selectedDate) return 0;
    const habitMap: Record<string, Habit> = {};
    habits.forEach((habit) => {
      habitMap[habit.id] = habit;
    });
    let total = 0;
    logs.forEach((log) => {
      if (log.date === selectedDate) {
        const habit = habitMap[log.habitId];
        if (habit) {
          total += log.count * habit.co2SavedPerAction;
        }
      }
    });
    return parseFloat(total.toFixed(2));
  }, [habits, logs, selectedDate]);

  const last7Days = (() => {
    const days: { date: string; co2: number }[] = [];
    const habitMap: Record<string, Habit> = {};
    habits.forEach((h) => {
      habitMap[h.id] = h;
    });

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      let co2 = 0;
      logs.forEach((log) => {
        if (log.date === ds) {
          const habit = habitMap[log.habitId];
          if (habit) {
            co2 += log.count * habit.co2SavedPerAction;
          }
        }
      });
      days.push({ date: ds, co2: parseFloat(co2.toFixed(2)) });
    }
    return days;
  })();

  const habitTotals = useMemo(() => {
    const entryMap = new Map<string, { id: string; name: string; actions: number; co2: number }>();
    const habitLookup = new Map(habits.map((habit) => [habit.id, habit]));
    habits.forEach((habit) => {
      entryMap.set(habit.id, { id: habit.id, name: habit.name, actions: 0, co2: 0 });
    });
    logs.forEach((log) => {
      const entry = entryMap.get(log.habitId);
      const habit = habitLookup.get(log.habitId);
      if (entry && habit) {
        entry.actions += log.count;
        entry.co2 += log.count * habit.co2SavedPerAction;
      }
    });
    return Array.from(entryMap.values())
      .map((entry) => ({
        ...entry,
        co2: parseFloat(entry.co2.toFixed(2)),
      }))
      .filter((entry) => entry.actions > 0)
      .sort((a, b) => b.co2 - a.co2);
  }, [habits, logs]);

  const daySummaries = useMemo(() => {
    const habitMap = new Map(habits.map((habit) => [habit.id, habit]));
    return savedDates.map((date) => {
      let actions = 0;
      let totalCo2 = 0;
      logs.forEach((log) => {
        if (log.date === date) {
          actions += log.count;
          const habit = habitMap.get(log.habitId);
          if (habit) {
            totalCo2 += log.count * habit.co2SavedPerAction;
          }
        }
      });
      return {
        date,
        actions,
        co2: parseFloat(totalCo2.toFixed(2)),
      };
    });
  }, [savedDates, logs, habits]);

  const reportGeneratedAt = useMemo(() => new Date().toLocaleString(), [logs, habits]);

  const reportText = useMemo(() => {
    const lines: string[] = [];
    lines.push("Eco Tracker Report");
    lines.push(`Generated: ${reportGeneratedAt}`);
    lines.push("");
    lines.push(`Totals`);
    lines.push(`- Total actions logged: ${stats.totalActions}`);
    lines.push(`- Total CO₂ saved: ${stats.totalCo2Saved} kg`);
    lines.push(`- Current streak: ${stats.currentStreak} day(s)`);
    lines.push(`- Best streak: ${stats.bestStreak} day(s)`);
    lines.push(
      `- Plant growth stage: ${plantStageIndex + 1}/${PLANT_STAGES.length} (${plantStage.label})`
    );
    const weeklyTotal = last7Days.reduce((sum, day) => sum + day.co2, 0);
    lines.push(`- Last 7 days estimated CO₂ saved: ${weeklyTotal.toFixed(2)} kg`);

    if (habitTotals.length > 0) {
      lines.push("");
      lines.push("Habit breakdown (actions · kg CO₂):");
      habitTotals.forEach((entry, index) => {
        lines.push(
          `  ${index + 1}. ${entry.name}: ${entry.actions} action(s) · ${entry.co2} kg CO₂`
        );
      });
    }

    if (daySummaries.length > 0) {
      lines.push("");
      lines.push("Daily summary:");
      daySummaries.forEach((day) => {
        lines.push(
          `  ${day.date}: ${day.actions} action(s) · ${day.co2} kg CO₂ saved`
        );
      });
    }

    if (stats.totalActions === 0) {
      lines.push("");
      lines.push("No eco-actions logged yet. Start tracking to see your impact grow!");
    }

    return lines.join("\n");
  }, [
    reportGeneratedAt,
    stats.totalActions,
    stats.totalCo2Saved,
    stats.currentStreak,
    stats.bestStreak,
    plantStageIndex,
    plantStage.label,
    last7Days,
    habitTotals,
    daySummaries,
  ]);

  const hasLogs = logs.length > 0;

  useEffect(() => {
    if (!hasLogs) {
      setReportOpen(false);
    }
  }, [hasLogs]);

  function downloadReport() {
    if (!hasLogs || typeof window === "undefined") return;
    try {
      const blob = new Blob([reportText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `eco-tracker-report-${selectedDate || today}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download report:", error);
    }
  }

  // Helpers for logs
  function getLog(habitId: string, date: string): DayLog | undefined {
    return logs.find((l) => l.habitId === habitId && l.date === date);
  }

  function setLogCount(habitId: string, date: string, count: number) {
    setLogs((prev) => {
      const next = [...prev];
      const idx = next.findIndex((l) => l.habitId === habitId && l.date === date);
      if (count <= 0) {
        if (idx !== -1) next.splice(idx, 1);
      } else if (idx !== -1) {
        next[idx] = { ...next[idx], count };
      } else {
        next.push({ habitId, date, count });
      }
      return next;
    });
  }

  function incrementHabit(habitId: string) {
    const current = getLog(habitId, selectedDate);
    const nextCount = (current?.count || 0) + 1;
    setLogCount(habitId, selectedDate, nextCount);
  }

  function decrementHabit(habitId: string) {
    const current = getLog(habitId, selectedDate);
    const nextCount = (current?.count || 0) - 1;
    if (nextCount < 0) return;
    setLogCount(habitId, selectedDate, nextCount);
  }

  function handleAddHabit(e: React.FormEvent) {
    e.preventDefault();
    const name = newHabitName.trim();
    if (!name) return;
    const co2 = parseFloat(newHabitCo2);
    const co2Value = Number.isNaN(co2) || co2 <= 0 ? 0.1 : co2;

    const newHabit: Habit = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      co2SavedPerAction: co2Value,
    };
    setHabits((prev) => [...prev, newHabit]);
    setNewHabitName("");
    setNewHabitCo2("0.1");
  }

  function handleDeleteHabit(id: string) {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setLogs((prev) => prev.filter((l) => l.habitId !== id));
  }

  function moveHabit(habitId: string, direction: "up" | "down") {
    setHabits((prev) => {
      const idx = prev.findIndex((habit) => habit.id === habitId);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: isMobile ? "24px 12px" : "32px 16px",
        display: "flex",
        justifyContent: "center",
        backgroundImage: "url('/background.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: isMobile ? "scroll" : "fixed",
        backgroundRepeat: "no-repeat",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        color: "#065f46",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1200,
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "2fr 1.7fr",
          gap: isMobile ? 16 : 24,
          alignItems: "flex-start",
        }}
      >
        {/* LEFT: Main tracker */}
        <div>
          <header
            style={{
              marginBottom: 24,
              display: "flex",
              justifyContent: "space-between",
              alignItems: isMobile ? "flex-start" : "center",
              flexDirection: isMobile ? "column" : "row",
              gap: isMobile ? 12 : 16,
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: isMobile ? 26 : 32,
                  fontWeight: 700,
                  color: "#111827",
                  margin: 0,
                }}
              >
                Eco Tracker
          </h1>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 14,
                  color: "#1f2937",
                }}
              >
                Log your daily eco-actions & see your impact in CO₂ saved.
              </p>
            </div>
          </header>

          {/* Date selector */}
          <div
            style={{
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <label
              style={{
                fontSize: 13,
                color: "#047857",
                fontWeight: 500,
                minWidth: 80,
              }}
            >
              Select day:
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                padding: "8px 10px",
                borderRadius: 10,
                border: "1px solid #bbf7d0",
                fontSize: 13,
                outline: "none",
                color: "#065f46",
                background: "#ecfdf5",
              }}
            />
            {selectedDate === today && (
              <span style={{ fontSize: 11, color: "#111827" }}>Today ✅</span>
            )}
            <span
              style={{
                fontSize: 11,
                color: "#1f2937",
                fontWeight: 600,
              }}
            >
              {co2ForDate} kg CO₂ saved
            </span>
          </div>

          {savedDates.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 16,
              }}
            >
              {savedDates.map((date) => {
                const isSelected = date === selectedDate;
                const label =
                  date === today ? "Today" : date === yesterday ? "Yesterday" : date;
                return (
                  <button
                    key={date}
                    type="button"
                    onClick={() => setSelectedDate(date)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 999,
                      border: isSelected ? "1px solid #065f46" : "1px solid rgba(15,118,110,0.3)",
                      background: isSelected ? "#bbf7d0" : "rgba(236,253,245,0.85)",
                      color: "#065f46",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                    title={date}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: reportOpen ? 12 : 16,
            }}
          >
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              style={{
                padding: "6px 12px",
                borderRadius: 999,
                border: "1px solid rgba(15,118,110,0.35)",
                background: reportOpen ? "#bbf7d0" : "#ecfdf5",
                color: "#065f46",
                fontSize: 11,
                fontWeight: 600,
                cursor: hasLogs ? "pointer" : "not-allowed",
                opacity: hasLogs ? 1 : 0.5,
              }}
              disabled={!hasLogs}
            >
              {reportOpen ? "Hide report preview" : "Preview impact report"}
            </button>
            <button
              type="button"
              onClick={downloadReport}
              style={{
                padding: "6px 12px",
                borderRadius: 999,
                border: "1px solid rgba(15,118,110,0.35)",
                background: "#f0fdf4",
                color: "#047857",
                fontSize: 11,
                fontWeight: 600,
                cursor: hasLogs ? "pointer" : "not-allowed",
                opacity: hasLogs ? 1 : 0.5,
              }}
              disabled={!hasLogs}
            >
              Download report (.txt)
            </button>
          </div>

          {reportOpen && (
            <div
              style={{
                marginBottom: 16,
                padding: 14,
                borderRadius: 16,
                background: "rgba(236,253,245,0.95)",
                border: "1px solid #bbf7d0",
                maxHeight: 240,
                overflowY: "auto",
              }}
            >
              <pre
                style={{
                  margin: 0,
                  whiteSpace: "pre-wrap",
                  fontSize: 11,
                  color: "#064e3b",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
                }}
              >
                {reportText}
              </pre>
            </div>
          )}

          {/* Habits list */}
          <div
            style={{
              padding: 16,
              borderRadius: 20,
              background: "rgba(255,255,255,0.94)",
              boxShadow: "0 14px 40px rgba(15,118,110,0.10)",
              border: "1px solid #bbf7d0",
            }}
          >
            {habits.length === 0 ? (
              <p
                style={{
                  fontSize: 13,
                  color: "#6b7280",
                  margin: 0,
                }}
              >
                No habits yet. Add one below to start tracking your impact.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {habits.map((habit) => {
                  const log = getLog(habit.id, selectedDate);
                  const count = log?.count || 0;
                  const co2 = parseFloat(
                    (count * habit.co2SavedPerAction).toFixed(2)
                  );
                  const rowStyle: React.CSSProperties = isMobile
                    ? {
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        padding: "10px 12px",
                        borderRadius: 14,
                        background: "#ecfdf5",
                        border: "1px solid #bbf7d0",
                      }
                    : {
                        display: "grid",
                        gridTemplateColumns:
                          "minmax(0,1.8fr) auto minmax(0,1fr) minmax(0,1fr)",
                        gap: 10,
                        alignItems: "center",
                        padding: "8px 10px",
                        borderRadius: 14,
                        background: "#ecfdf5",
                        border: "1px solid #bbf7d0",
                      };
                  const controlsStyle: React.CSSProperties = isMobile
                    ? {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-start",
                        gap: 10,
                      }
                    : {
                        display: "grid",
                        gridTemplateColumns: "auto auto auto",
                        alignItems: "center",
                        gap: 8,
                        justifyContent: "center",
                      };
                  return (
                    <div
                      key={habit.id}
                      style={rowStyle}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "#065f46",
                            whiteSpace: "nowrap",
                            textOverflow: "ellipsis",
                            overflow: "hidden",
                          }}
                        >
                          {habit.name}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            color: "#6b7280",
                          }}
                        >
                          ~{habit.co2SavedPerAction} kg CO₂ / action
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          justifyContent: isMobile ? "flex-start" : "center",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => moveHabit(habit.id, "up")}
                          style={{
                            border: "1px solid rgba(15,118,110,0.35)",
                            background: "#f0fdf4",
                            color: "#047857",
                            borderRadius: 999,
                            padding: "2px 8px",
                            fontSize: 10,
                            cursor: "pointer",
                          }}
                          disabled={habits[0]?.id === habit.id}
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHabit(habit.id, "down")}
                          style={{
                            border: "1px solid rgba(15,118,110,0.35)",
                            background: "#f0fdf4",
                            color: "#047857",
                            borderRadius: 999,
                            padding: "2px 8px",
                            fontSize: 10,
                            cursor: "pointer",
                          }}
                          disabled={habits[habits.length - 1]?.id === habit.id}
                        >
                          ▼
                        </button>
                      </div>
                      <div style={controlsStyle}>
                        <button
                          onClick={() => decrementHabit(habit.id)}
                          style={iconBtn}
                          type="button"
                        >
                          −
                        </button>
                        <div
                          style={{
                            minWidth: 32,
                            textAlign: "center",
                            fontSize: 15,
                            fontWeight: 600,
                            color: "#065f46",
                          }}
                        >
                          {count}
                        </div>
                        <button
                          onClick={() => incrementHabit(habit.id)}
                          style={primaryBtn}
                          type="button"
                        >
                          +
                        </button>
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          color: "#15803d",
                          textAlign: isMobile ? "left" : "right",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: isMobile ? "space-between" : "flex-end",
                          gap: 4,
                        }}
                      >
                        {co2} kg CO₂
                        <button
                          onClick={() => handleDeleteHabit(habit.id)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#9ca3af",
                            cursor: "pointer",
                            fontSize: 11,
                          }}
                          title="Delete habit"
                          type="button"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add habit */}
          <form
            onSubmit={handleAddHabit}
            style={{
              marginTop: 16,
              padding: 14,
              borderRadius: 18,
              background: "rgba(236,253,245,0.98)",
              border: "1px dashed #86efac",
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "#16a34a",
              }}
            >
              Add custom habit:
            </span>
            <input
              type="text"
              placeholder="e.g. Turned off lights when leaving room"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              style={inputStyle}
            />
            <input
              type="number"
              step="0.01"
              min="0"
              value={newHabitCo2}
              onChange={(e) => setNewHabitCo2(e.target.value)}
              style={{
                ...inputStyle,
                maxWidth: 90,
              }}
              placeholder="kg CO₂"
            />
            <button type="submit" style={secondaryBtn}>
              Save
            </button>
          </form>
        </div>

        {/* RIGHT: Stats + Mock AI Assistant */}
        <aside
          style={{
            padding: 18,
            borderRadius: 24,
            background:
              "linear-gradient(to bottom right, #22c55e, #16a34a, #065f46)",
            color: "#ecfdf5",
            boxShadow: "0 22px 60px rgba(22,163,74,0.45)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            marginTop: isMobile ? 16 : 0,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            Your Impact
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 10,
            }}
          >
            <StatCard
              label="Total actions"
              value={stats.totalActions.toString()}
              sub="Eco-friendly choices logged"
            />
            <StatCard
              label="Total CO₂ saved"
              value={`${stats.totalCo2Saved} kg`}
              sub="Approximate impact"
            />
            <StatCard
              label="Current streak"
              value={`${stats.currentStreak}d`}
              sub="Consecutive active days"
            />
            <StatCard
              label="Best streak"
              value={`${stats.bestStreak}d`}
              sub="Your record so far"
            />
          </div>

          {/* 7-day mini chart */}
          <div
            style={{
              marginTop: 6,
              padding: 10,
              borderRadius: 16,
              background: "rgba(6,95,70,0.96)",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#bbf7d0",
                }}
              >
                Last 7 days CO₂ saved
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: "#a7f3d0",
                }}
              >
                Each bar = kg CO₂
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 4,
                height: 80,
              }}
            >
              {last7Days.map((d) => {
                const max = Math.max(0.4, ...last7Days.map((x) => x.co2 || 0.1));
                const ratio = d.co2 / max;
                const h = Math.max(4, Math.round(ratio * 72));
                return (
                  <div
                    key={d.date}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 2,
                    }}
                  >
                    <div
                      style={{
                        width: "70%",
                        height: h,
                        borderRadius: 999,
                        background:
                          d.date === today
                            ? "#22c55e"
                            : "rgba(74,222,128,0.85)",
                        boxShadow:
                          d.date === today
                            ? "0 0 10px rgba(34,197,94,0.9)"
                            : "none",
                        transition: "all 0.2s ease",
                      }}
                      title={`${d.date}: ${d.co2} kg`}
                    />
                    <span
                      style={{
                        fontSize: 7,
                        color: "#bbf7d0",
                      }}
                    >
                      {d.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plant growth visual */}
          <div
            style={{
              marginTop: 6,
              padding: 10,
              borderRadius: 18,
              background: "rgba(6,78,59,0.98)",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              border: "1px solid rgba(22,163,74,0.7)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "#bbf7d0",
                  }}
                >
                  Your Living Forest
                </div>
                <div
                  style={{
                    fontSize: 9,
                    color: "#6ee7b7",
                  }}
                >
                  Stage {plantStageIndex + 1} / {PLANT_STAGES.length} · {plantStage.label}
                </div>
              </div>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "999px",
                  background: "rgba(22,163,74,1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 16,
                }}
              >
                🌱
              </div>
            </div>

            <div
              style={{
                marginTop: 4,
                width: "100%",
                height: 6,
                borderRadius: 999,
                background: "rgba(15,118,110,1)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${plantProgress}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: "#22c55e",
                  transition: "width 0.3s ease",
                }}
              />
            </div>

            {nextStage ? (
              <span
                style={{
                  fontSize: 9,
                  color: "#bbf7d0",
                }}
              >
                Only {co2ToNext.toFixed(1)} kg CO₂ more until your plant becomes a{" "}
                <strong>{nextStage.label}</strong>.
              </span>
            ) : (
              <span
                style={{
                  fontSize: 9,
                  color: "#bbf7d0",
                }}
              >
                You’ve reached the Legendary tree! Every extra kilogram keeps the forest thriving.
              </span>
            )}

            <span
              style={{
                fontSize: 8,
                color: "#a7f3d0",
                marginTop: 2,
              }}
            >
              Each kg of CO₂ you save helps this plant evolve. Use this story in your portfolio to show
              long-term engagement and progression design. Total saved: {stats.totalCo2Saved.toFixed(1)} kg.
            </span>
          </div>
        </aside>
        </div>
    </div>
  );
}

// --- Reusable components & styles ---

const StatCard = ({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) => (
  <div
    style={{
      padding: "8px 10px",
      borderRadius: 14,
      background: "rgba(6,95,70,0.96)",
      display: "flex",
      flexDirection: "column",
      gap: 2,
      border: "1px solid rgba(22,163,74,0.6)",
    }}
  >
    <span
      style={{
        fontSize: 9,
        color: "#a7f3d0",
      }}
    >
      {label}
    </span>
    <span
      style={{
        fontSize: 16,
        fontWeight: 700,
        color: "#bbf7d0",
      }}
    >
      {value}
    </span>
    <span
      style={{
        fontSize: 8,
        color: "#6ee7b7",
      }}
    >
      {sub}
    </span>
  </div>
);

const primaryBtn: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 999,
  border: "none",
  background: "#22c55e",
  color: "#064e3b",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 4px 10px rgba(22,163,74,0.35)",
};

const secondaryBtn: React.CSSProperties = {
  padding: "6px 12px",
  borderRadius: 999,
  border: "1px solid #16a34a",
  background: "#22c55e",
  color: "#064e3b",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const iconBtn: React.CSSProperties = {
  padding: "4px 9px",
  borderRadius: 999,
  border: "none",
  background: "#bbf7d0",
  color: "#065f46",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
};

const inputStyle: React.CSSProperties = {
  padding: "6px 8px",
  borderRadius: 10,
  border: "1px solid #bbf7d0",
  background: "#ffffff",
  fontSize: 11,
  outline: "none",
  color: "#065f46",
  flex: 1,
  minWidth: 0,
};


