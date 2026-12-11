"use client";

import { useState, useCallback } from "react";

export function useThemeToggle() {
  const [darkMode, setDarkMode] = useState(false);

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev);
    document.documentElement.classList.toggle("dark");
  }, []);

  return { darkMode, toggleTheme };
}