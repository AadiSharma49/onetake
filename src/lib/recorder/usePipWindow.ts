"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Document Picture-in-Picture (Chrome/Edge): an actual separate top-level
// window that stays visible above every other tab and app, not just a
// fixed-position div in this page. That's the only way a face+script
// overlay can stay visible while the user is presenting a *different* tab
// or window - this page's own fixed overlay is invisible the moment focus
// (and the share) moves elsewhere.
//
// Must be opened from a direct user gesture (a click), not from an effect
// reacting to recording starting - by the time recording actually starts,
// transient activation from the "Start recording" click is long gone
// (camera/mic prompts + the 3s countdown burn through it). So this exposes
// openPip() for a button's onClick, not an auto-open-on-record effect.
export function usePipWindow() {
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const isSupported =
    typeof window !== "undefined" && "documentPictureInPicture" in window;

  const closePip = useCallback(() => {
    pipWindow?.close();
    setPipWindow(null);
  }, [pipWindow]);

  const openPip = useCallback(async () => {
    if (!isSupported) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dpip = (window as any).documentPictureInPicture;
    const win: Window = await dpip.requestWindow({ width: 280, height: 420 });

    // Copy the page's stylesheets in so Tailwind classes render the same
    // way inside the PiP window's own separate document.
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        const css = Array.from(sheet.cssRules)
          .map((rule) => rule.cssText)
          .join("");
        const style = win.document.createElement("style");
        style.textContent = css;
        win.document.head.appendChild(style);
      } catch {
        if (sheet.href) {
          const link = win.document.createElement("link");
          link.rel = "stylesheet";
          link.href = sheet.href;
          win.document.head.appendChild(link);
        }
      }
    }
    win.document.body.style.margin = "0";
    win.document.documentElement.className = "dark";

    win.addEventListener("pagehide", () => setPipWindow(null), { once: true });
    setPipWindow(win);
  }, [isSupported]);

  const pipWindowRef = useRef(pipWindow);
  useEffect(() => {
    pipWindowRef.current = pipWindow;
  }, [pipWindow]);

  // Close it if the component that owns this hook unmounts (recording page
  // navigated away from) - never leave an orphaned floating window.
  useEffect(() => {
    return () => pipWindowRef.current?.close();
  }, []);

  return { pipWindow, isSupported, openPip, closePip };
}
