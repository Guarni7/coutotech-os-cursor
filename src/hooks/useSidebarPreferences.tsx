import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type SidebarSpacing = "compact" | "normal" | "spaced";

export interface SidebarPreferences {
  categoryOrder: string[];
  spacing: SidebarSpacing;
}

const STORAGE_KEY = "sidebar-preferences";
const DB_PREF_KEY = "sidebar_layout";

export const DEFAULT_CATEGORY_ORDER = ["principal", "cadastros", "operacoes", "financeiro", "gestao", "sistema"];

const DEFAULT_PREFERENCES: SidebarPreferences = {
  categoryOrder: DEFAULT_CATEGORY_ORDER,
  spacing: "normal",
};

/** Sanitize preferences: remove unknown categories, add missing ones */
function sanitize(raw: Partial<SidebarPreferences> | null): SidebarPreferences {
  if (!raw) return DEFAULT_PREFERENCES;
  const order = Array.isArray(raw.categoryOrder) ? raw.categoryOrder : DEFAULT_CATEGORY_ORDER;
  const valid = order.filter((c: string) => DEFAULT_CATEGORY_ORDER.includes(c));
  const missing = DEFAULT_CATEGORY_ORDER.filter(c => !valid.includes(c));
  return {
    categoryOrder: [...valid, ...missing],
    spacing: (["compact", "normal", "spaced"] as const).includes(raw.spacing as any)
      ? (raw.spacing as SidebarSpacing)
      : "normal",
  };
}

function loadFromLocalStorage(): SidebarPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return sanitize(JSON.parse(raw));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function saveToLocalStorage(prefs: SidebarPreferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch { /* ignore */ }
}

// ── Context ──

interface SidebarPreferencesContextValue {
  preferences: SidebarPreferences;
  setCategoryOrder: (order: string[]) => void;
  setSpacing: (spacing: SidebarSpacing) => void;
  resetToDefault: () => void;
  DEFAULT_CATEGORY_ORDER: string[];
}

const SidebarPreferencesContext = createContext<SidebarPreferencesContextValue>({
  preferences: DEFAULT_PREFERENCES,
  setCategoryOrder: () => {},
  setSpacing: () => {},
  resetToDefault: () => {},
  DEFAULT_CATEGORY_ORDER,
});

export function SidebarPreferencesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<SidebarPreferences>(loadFromLocalStorage);
  const savingRef = useRef(false);
  const dbLoadedRef = useRef(false);

  // Load from DB when user is available
  useEffect(() => {
    if (!user?.id) {
      dbLoadedRef.current = false;
      return;
    }

    let cancelled = false;

    const loadFromDb = async () => {
      try {
        const { data, error } = await (supabase as any)
          .from("user_preferences")
          .select("value")
          .eq("user_id", user.id)
          .eq("key", DB_PREF_KEY)
          .maybeSingle();

        if (cancelled) return;

        if (!error && data?.value) {
          const dbPrefs = sanitize(data.value as any);
          setPreferences(dbPrefs);
          saveToLocalStorage(dbPrefs);
        } else {
          // No DB record yet — push localStorage prefs to DB
          const localPrefs = loadFromLocalStorage();
          setPreferences(localPrefs);
          await (supabase as any)
            .from("user_preferences")
            .upsert({
              user_id: user.id,
              key: DB_PREF_KEY,
              value: localPrefs,
              updated_at: new Date().toISOString(),
            }, { onConflict: "user_id,key" });
        }

        dbLoadedRef.current = true;
      } catch {
        dbLoadedRef.current = true;
      }
    };

    loadFromDb();
    return () => { cancelled = true; };
  }, [user?.id]);

  const persistPreferences = useCallback(async (newPrefs: SidebarPreferences) => {
    saveToLocalStorage(newPrefs);

    if (!user?.id || savingRef.current) return;
    savingRef.current = true;

    try {
      await (supabase as any)
        .from("user_preferences")
        .upsert({
          user_id: user.id,
          key: DB_PREF_KEY,
          value: newPrefs,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,key" });
    } catch {
      // Silent fail
    } finally {
      savingRef.current = false;
    }
  }, [user?.id]);

  const setCategoryOrder = useCallback((order: string[]) => {
    const newPrefs = sanitize({ categoryOrder: order, spacing: preferences.spacing });
    setPreferences(newPrefs);
    persistPreferences(newPrefs);
  }, [preferences.spacing, persistPreferences]);

  const setSpacing = useCallback((spacing: SidebarSpacing) => {
    const newPrefs = { ...preferences, spacing };
    setPreferences(newPrefs);
    persistPreferences(newPrefs);
  }, [preferences, persistPreferences]);

  const resetToDefault = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    persistPreferences(DEFAULT_PREFERENCES);
  }, [persistPreferences]);

  return (
    <SidebarPreferencesContext.Provider value={{ preferences, setCategoryOrder, setSpacing, resetToDefault, DEFAULT_CATEGORY_ORDER }}>
      {children}
    </SidebarPreferencesContext.Provider>
  );
}

export function useSidebarPreferences() {
  return useContext(SidebarPreferencesContext);
}
