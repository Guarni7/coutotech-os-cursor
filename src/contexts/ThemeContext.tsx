import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type Theme = "light" | "dark";
type TableTheme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
  tableTheme: TableTheme;
  setTableTheme: (t: TableTheme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  setTheme: () => {},
  tableTheme: "dark",
  setTableTheme: () => {},
});

const DB_KEY_THEME = "app_theme";
const DB_KEY_TABLE_THEME = "app_table_theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const prevUserIdRef = useRef<string | null>(null);

  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem("app-theme");
    return saved === "dark" ? "dark" : "light";
  });

  const [tableTheme, setTableThemeState] = useState<TableTheme>(() => {
    const saved = localStorage.getItem("app-table-theme");
    if (saved === "light" || saved === "dark") return saved as TableTheme;
    return "dark";
  });

  // When user changes (login/logout/switch), load their preferences from DB
  useEffect(() => {
    const userId = user?.id ?? null;
    if (userId === prevUserIdRef.current) return;
    prevUserIdRef.current = userId;

    if (!userId) {
      // Logged out — reset to defaults
      setThemeState("light");
      setTableThemeState("dark");
      localStorage.setItem("app-theme", "light");
      localStorage.setItem("app-table-theme", "dark");
      return;
    }

    // Load user's saved theme preferences from DB
    (async () => {
      const { data } = await supabase
        .from("user_preferences")
        .select("key, value")
        .eq("user_id", userId)
        .in("key", [DB_KEY_THEME, DB_KEY_TABLE_THEME]);

      let userTheme: Theme = "light";
      let userTableTheme: TableTheme = "dark";

      if (data) {
        for (const row of data) {
          if (row.key === DB_KEY_THEME && (row.value === "light" || row.value === "dark")) {
            userTheme = row.value as Theme;
          }
          if (row.key === DB_KEY_TABLE_THEME && (row.value === "light" || row.value === "dark")) {
            userTableTheme = row.value as TableTheme;
          }
        }
      }

      setThemeState(userTheme);
      setTableThemeState(userTableTheme);
      localStorage.setItem("app-theme", userTheme);
      localStorage.setItem("app-table-theme", userTableTheme);
    })();
  }, [user?.id]);

  // Apply system theme class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("app-theme", theme);
  }, [theme]);

  // Apply table/sidebar theme attribute
  useEffect(() => {
    document.documentElement.setAttribute("data-table-theme", tableTheme);
    localStorage.setItem("app-table-theme", tableTheme);
  }, [tableTheme]);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    // Persist to DB
    if (user?.id) {
      supabase.from("user_preferences").upsert(
        { user_id: user.id, key: DB_KEY_THEME, value: t as any },
        { onConflict: "user_id,key" }
      ).then();
    }
  };

  const setTableTheme = (t: TableTheme) => {
    setTableThemeState(t);
    // Persist to DB
    if (user?.id) {
      supabase.from("user_preferences").upsert(
        { user_id: user.id, key: DB_KEY_TABLE_THEME, value: t as any },
        { onConflict: "user_id,key" }
      ).then();
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, tableTheme, setTableTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
