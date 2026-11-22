const KEY = "wp_theme";
export const applyTheme = (dark: boolean) =>
  document.documentElement.classList.toggle("dark", dark);

// Saved choice first, otherwise follow the device setting
export const initTheme = () => {
  const saved = localStorage.getItem(KEY);
  applyTheme(
    saved
      ? saved === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
};

export const saveTheme = (dark: boolean) =>
  localStorage.setItem(KEY, dark ? "dark" : "light");
