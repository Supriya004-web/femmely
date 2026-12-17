// import { useCallback, useEffect, useState } from "react";

// const API_URL = "http://localhost:5000/api/profile";

// export default function useProfile(storageKey) {
//   const cacheKey = `${storageKey}_profile`;
//   const [profile, setProfile] = useState(null);
//   const [loading, setLoading] = useState(true);

//   const readCache = useCallback(() => {
//     try {
//       const saved = localStorage.getItem(cacheKey);
//       return saved ? JSON.parse(saved) : null;
//     } catch {
//       return null;
//     }
//   }, [cacheKey]);

//   const writeCache = useCallback(
//     (data) => {
//       try {
//         localStorage.setItem(cacheKey, JSON.stringify(data));
//       } catch (error) {
//         console.error("Could not cache profile:", error);
//       }
//     },
//     [cacheKey]
//   );

//   // Load profile when the page opens
//   useEffect(() => {
//     let cancelled = false;

//     async function load() {
//       setLoading(true);
//       const cached = readCache();
//       const token = localStorage.getItem("femmelyToken");

//       if (!token) {
//         if (!cancelled) {
//           setProfile(cached);
//           setLoading(false);
//         }
//         return;
//       }

//       try {
//         const res = await fetch(API_URL, {
//           headers: { Authorization: `Bearer ${token}` },
//         });
//         if (!res.ok) throw new Error("Could not load profile");
//         const result = await res.json();
//         const remote = result.data || {};

//         if (!remote.onboardingCompleted && cached?.onboardingCompleted) {
//           // Saved offline earlier: push it to the server.
//           fetch(API_URL, {
//             method: "PUT",
//             headers: {
//               "Content-Type": "application/json",
//               Authorization: `Bearer ${token}`,
//             },
//             body: JSON.stringify(cached),
//           }).catch(() => {});
//           if (!cancelled) setProfile(cached);
//         } else {
//           writeCache(remote);
//           if (!cancelled) setProfile(remote);
//         }
//       } catch (error) {
//         console.error("Femmely profile error:", error);
//         if (!cancelled) setProfile(cached);
//       }
//       if (!cancelled) setLoading(false);
//     }

//     load();
//     return () => {
//       cancelled = true;
//     };
//   }, [storageKey, readCache, writeCache]);

//   // Save profile (used by the onboarding screen)
//   const saveProfile = useCallback(
//     async (answers) => {
//       const data = { ...answers, onboardingCompleted: true };
//       const token = localStorage.getItem("femmelyToken");

//       if (token) {
//         try {
//           const res = await fetch(API_URL, {
//             method: "PUT",
//             headers: {
//               "Content-Type": "application/json",
//               Authorization: `Bearer ${token}`,
//             },
//             body: JSON.stringify(data),
//           });
//           if (!res.ok) {
//             const err = await res.json().catch(() => ({}));
//             throw new Error(err.message || "Could not save your answers.");
//           }
//         } catch (error) {
//           if (error instanceof TypeError) {
//             console.error("Profile saved locally only:", error);
//           } else {
//             throw error;
//           }
//         }
//       }
//       writeCache(data);
//       setProfile(data);
//     },
//     [writeCache]
//   );

//   // THIS LINE WAS MISSING
//   return { profile, loading, saveProfile };
// }



import { useCallback, useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/profile";

export default function useProfile(storageKey) {
  const cacheKey = `${storageKey}_profile`;
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const readCache = useCallback(() => {
    try {
      const saved = localStorage.getItem(cacheKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }, [cacheKey]);

  const writeCache = useCallback(
    (data) => {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } catch (error) {
        console.error("Could not cache profile:", error);
      }
    },
    [cacheKey]
  );

  // Load profile when the page opens
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const cached = readCache();
      const token = localStorage.getItem("femmelyToken");

      if (!token) {
        if (!cancelled) {
          setProfile(cached);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(API_URL, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Could not load profile");
        const result = await res.json();
        const remote = result.data || {};

        if (!remote.onboardingCompleted && cached?.onboardingCompleted) {
          // Saved offline earlier: push it to the server.
          fetch(API_URL, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(cached),
          }).catch(() => {});
          if (!cancelled) setProfile(cached);
        } else {
          writeCache(remote);
          if (!cancelled) setProfile(remote);
        }
      } catch (error) {
        console.error("Femmely profile error:", error);
        if (!cancelled) setProfile(cached);
      }
      if (!cancelled) setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [storageKey, readCache, writeCache]);

  // Save the five onboarding answers
  const saveProfile = useCallback(
    async (answers) => {
      const data = { ...answers, onboardingCompleted: true };
      const token = localStorage.getItem("femmelyToken");

      if (token) {
        try {
          const res = await fetch(API_URL, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || "Could not save your answers.");
          }
        } catch (error) {
          if (error instanceof TypeError) {
            console.error("Profile saved locally only:", error);
          } else {
            throw error;
          }
        }
      }
      writeCache(data);
      setProfile(data);
    },
    [writeCache]
  );

  // Save only the medical history (Dashboard card)
  const saveMedicalHistory = useCallback(
    async (values) => {
      const token = localStorage.getItem("femmelyToken");
      if (!token) throw new Error("Please login again.");

      let res;
      try {
        res = await fetch(`${API_URL}/medical-history`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(values),
        });
      } catch {
        throw new Error("Could not reach the server. Please try again.");
      }

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.message || "Could not save your medical history.");
      }

      writeCache(result.data);
      setProfile(result.data);
    },
    [writeCache]
  );

  return { profile, loading, saveProfile, saveMedicalHistory };
}