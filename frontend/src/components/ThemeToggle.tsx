import { useState } from "react";
import { HiMoon, HiSun } from "react-icons/hi";
import { applyTheme, saveTheme } from "../utils/theme";

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  const toggle = () => {
    const next = !dark;
    setDark(next);
    applyTheme(next);
    saveTheme(next);
  };

  return (
    <button onClick={toggle} className="btn-secondary px-3 py-2" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      {dark ? <HiSun size={18} /> : <HiMoon size={18} />}
    </button>
  );
}