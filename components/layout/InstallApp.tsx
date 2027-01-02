"use client";

import { useEffect, useRef, useState } from "react";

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

function getInstallInstructions(): string {
  const userAgent = navigator.userAgent;
  const isIosSafari =
    isIos() &&
    /Safari/i.test(userAgent) &&
    !/(CriOS|FxiOS|EdgiOS|OPiOS)/i.test(userAgent);

  if (isIosSafari) {
    return "Tap the Share button, then Add to Home Screen.";
  }

  if (/Android|Chrome|Chromium|Edg|OPR|SamsungBrowser|CriOS/i.test(userAgent)) {
    return "Open the browser menu (three dots), then tap Install app or Add to Home screen.";
  }

  return "Open your browser menu and look for Install or Add to Home Screen.";
}

export default function InstallApp() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(true);
  const [showSteps, setShowSteps] = useState(false);
  const [popoverMaxWidth, setPopoverMaxWidth] = useState(256);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const updatePopoverMaxWidth = () => {
    const buttonLeft = buttonRef.current?.getBoundingClientRect().left ?? 0;
    setPopoverMaxWidth(Math.max(0, window.innerWidth - buttonLeft - 16));
  };

  useEffect(() => {
    const standalone = isStandalone();
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
      setShowSteps(false);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const frame = requestAnimationFrame(() => {
      setInstalled(standalone);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showSteps) {
      return;
    }

    const onResize = () => {
      updatePopoverMaxWidth();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setShowSteps(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowSteps(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [showSteps]);

  if (installed) {
    return null;
  }

  const install = async () => {
    if (promptEvent) {
      setShowSteps(false);
      await promptEvent.prompt();
      await promptEvent.userChoice.catch(() => undefined);
      setPromptEvent(null);
    } else {
      if (showSteps) {
        setShowSteps(false);
      } else {
        updatePopoverMaxWidth();
        setShowSteps(true);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={install}
        aria-expanded={showSteps}
        aria-controls={showSteps ? "install-app-instructions" : undefined}
        className="inline-flex items-center justify-center rounded-full border border-line bg-transparent px-[26px] py-[14px] text-[16px] font-medium text-ink transition hover:-translate-y-0.5 hover:bg-sage hover:text-sage-ink"
      >
        Install app
      </button>
      {showSteps && !promptEvent && (
        <p
          id="install-app-instructions"
          role="status"
          style={{ maxWidth: popoverMaxWidth }}
          className="absolute left-0 top-full z-20 mt-2 w-64 rounded-2xl border border-line bg-surface p-4 text-[14px] text-muted shadow-[0_20px_40px_-28px_rgba(70,50,20,0.5)]"
        >
          {getInstallInstructions()}
        </p>
      )}
    </div>
  );
}
