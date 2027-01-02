"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Mac") && navigator.maxTouchPoints > 1)
  );
}

export default function InstallApp() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(
    null,
  );
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    const standalone = isStandalone();
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const frame = requestAnimationFrame(() => {
      setInstalled(standalone);
      setIos(isIos());
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!promptEvent && !ios)) {
    return null;
  }

  const install = async () => {
    if (promptEvent) {
      await promptEvent.prompt();
      await promptEvent.userChoice.catch(() => undefined);
      setPromptEvent(null);
    } else {
      setShowSteps((open) => !open);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={install}
        aria-expanded={promptEvent ? undefined : showSteps}
        className="inline-flex items-center rounded-full border border-line bg-surface px-[18px] py-2 text-[15px] font-medium text-ink transition hover:-translate-y-0.5 hover:border-sage hover:bg-sage hover:text-sage-ink"
      >
        Install app
      </button>
      {showSteps && !promptEvent && (
        <p
          role="status"
          className="absolute right-0 top-full z-20 mt-2 w-64 rounded-2xl border border-line bg-surface p-4 text-[14px] text-muted shadow-[0_20px_40px_-28px_rgba(70,50,20,0.5)]"
        >
          In Safari, tap the Share button, then choose Add to Home Screen.
        </p>
      )}
    </div>
  );
}
