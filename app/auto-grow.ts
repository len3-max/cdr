import { useEffect } from "react";

// Textareas grow with their content. Browsers that support CSS
// `field-sizing: content` do this on their own (see globals.css); others get
// the height set from scrollHeight here.
const supportsFieldSizing = () => typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content");

function fit(el: HTMLTextAreaElement) {
  // A textarea inside a closed <details> has no layout yet; fit it when shown.
  if (!el.offsetParent) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
}

export function fitAllTextareas() {
  if (typeof document === "undefined" || supportsFieldSizing()) return;
  requestAnimationFrame(() => document.querySelectorAll("textarea").forEach(fit));
}

export function useAutoGrowTextareas() {
  useEffect(() => {
    if (supportsFieldSizing()) return;
    const onInput = (event: Event) => { if (event.target instanceof HTMLTextAreaElement) fit(event.target); };
    const onToggle = (event: Event) => {
      if (event.target instanceof HTMLDetailsElement && event.target.open) event.target.querySelectorAll("textarea").forEach(fit);
    };
    document.addEventListener("input", onInput);
    document.addEventListener("focusin", onInput);
    document.addEventListener("toggle", onToggle, true);
    // Values restored from the saved draft arrive after the first render.
    const timer = window.setTimeout(() => document.querySelectorAll("textarea").forEach(fit), 50);
    return () => {
      document.removeEventListener("input", onInput);
      document.removeEventListener("focusin", onInput);
      document.removeEventListener("toggle", onToggle, true);
      window.clearTimeout(timer);
    };
  }, []);
}
