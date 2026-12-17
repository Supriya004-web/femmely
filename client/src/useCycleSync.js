 import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/cycle";

const hasSavedData = (data) =>
  Boolean(
    data &&
      (data.lastPeriod ||
        (Array.isArray(data.periods) && data.periods.length) ||
        (Array.isArray(data.wellnessHistory) && data.wellnessHistory.length))
  );

// The exact shape sent to the server
const toPayload = (d) => ({
  lastPeriod: d.lastPeriod || "",
  cycleLength: d.cycleLength || 28,
  periodDuration: d.periodDuration || 5,
  cycleType: d.cycleType === "variable" ? "variable" : "fixed",
  variationDirection: d.variationDirection === "early" ? "early" : "late",
  variationDays: Number(d.variationDays) || 0,
  periods: Array.isArray(d.periods) ? d.periods : [],
  wellnessHistory: Array.isArray(d.wellnessHistory) ? d.wellnessHistory : [],
});

export default function useCycleSync({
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
}) {
  const [ready, setReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState("loading");

  // Load account data first, preserving existing browser data if needed.
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setReady(false);
      setSyncStatus("loading");

      let localData = null;

      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) localData = JSON.parse(saved);
      } catch (error) {
        console.error("Could not read local wellness data:", error);
      }

      const applyData = (data) => {
        if (cancelled || !data) return;

        setLastPeriod(data.lastPeriod || "");
        setCycleLength(data.cycleLength || 28);
        setPeriodDuration(data.periodDuration || 5);
        setCycleType(data.cycleType === "variable" ? "variable" : "fixed");
        setVariationDirection(data.variationDirection === "early" ? "early" : "late");
        setVariationDays(data.variationDays ?? 0);
        setPeriods(Array.isArray(data.periods) ? data.periods : []);
        setWellnessHistory(Array.isArray(data.wellnessHistory) ? data.wellnessHistory : []);
      };

      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        applyData(localData || {});
        if (!cancelled) {
          setReady(true);
          setSyncStatus("local");
        }
        return;
      }

      try {
        const response = await fetch(API_URL, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) throw new Error("Could not load account data");

        const result = await response.json();
        const remoteData = result.data || {};

        if (!hasSavedData(remoteData) && hasSavedData(localData)) {
          // First-time migration: copy existing browser data to MongoDB.
          const migration = await fetch(API_URL, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(toPayload(localData)),
          });

          if (!migration.ok) throw new Error("Could not migrate local data");

          applyData(localData);
        } else {
          applyData(remoteData);
        }

        if (!cancelled) setSyncStatus("synced");
      } catch (error) {
        console.error("Femmely sync error:", error);
        applyData(localData || {});
        if (!cancelled) setSyncStatus("offline");
      }

      if (!cancelled) setReady(true);
    }

    loadData();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Save changes locally and sync them to MongoDB.
  useEffect(() => {
    if (!ready) return;

    const data = {
      lastPeriod,
      cycleLength,
      periodDuration,
      cycleType,
      variationDirection,
      variationDays,
      periods,
      wellnessHistory,
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (error) {
      console.error("Could not save local wellness data:", error);
    }

    const token = localStorage.getItem("femmelyToken");

    if (!token) {
      setSyncStatus("local");
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setSyncStatus("saving");

        const response = await fetch(API_URL, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(toPayload(data)),
        });

        if (!response.ok) throw new Error("Save failed");

        setSyncStatus("synced");
      } catch (error) {
        console.error("Femmely save error:", error);
        setSyncStatus("offline");
      }
    }, 700);

    return () => clearTimeout(timeout);
  }, [
    ready,
    storageKey,
    lastPeriod,
    cycleLength,
    periodDuration,
    cycleType,
    variationDirection,
    variationDays,
    periods,
    wellnessHistory,
  ]);

  return { ready, syncStatus };
}