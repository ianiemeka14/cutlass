/// Light or dark. Stored on this machine; dark (Steel) unless chosen.
export type Theme = "dark" | "light";

const KEY = "cutlass-theme";

export function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* private mode / storage off: the choice lasts this session */
  }
}
