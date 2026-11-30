"use client";

import { Moon, Sun } from "lucide-react";

const KEY = "theme";

/**
 * Switches between light and dark. Without a stored choice the page follows the
 * system setting (see THEME_SCRIPT); a click stores the choice in localStorage.
 * Both icons are rendered and CSS shows the right one, so server and client
 * markup always match.
 */
export function ThemeToggle({ label }: { label: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode or blocked storage: the switch still works for this page view.
    }
  }
  return (
    <button type="button" onClick={toggle} className="btn btn-ghost rounded-lg px-2.5 py-2 shadow-sm" aria-label={label} title={label}>
      <Moon className="theme-icon-light size-4" aria-hidden />
      <Sun className="theme-icon-dark size-4" aria-hidden />
    </button>
  );
}

/**
 * Runs in <head> before paint: applies the stored choice, otherwise the system
 * setting, and keeps following the system while nothing is stored.
 */
export const THEME_SCRIPT = `(function(){var r=document.documentElement,m=window.matchMedia("(prefers-color-scheme: dark)");function s(){var t=null;try{t=localStorage.getItem("${KEY}")}catch(e){}r.dataset.theme=t==="light"||t==="dark"?t:m.matches?"dark":"light"}s();m.addEventListener&&m.addEventListener("change",s)})();`;
