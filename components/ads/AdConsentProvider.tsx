"use client";

import Script from "next/script";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type AdConsentChoice = "accepted" | "rejected" | null;

type AdConsentContextValue = {
  choice: AdConsentChoice;
  scriptReady: boolean;
  scriptError: string | null;
  storageMessage: string | null;
  openPreferences: () => void;
};

const CONSENT_STORAGE_KEY = "subh-tools-ad-consent";
const CONSENT_CHANGE_EVENT = "subh-tools-ad-consent-change";
const AdConsentContext = createContext<AdConsentContextValue | null>(null);
let memoryChoice: AdConsentChoice = null;
let hasMemoryChoice = false;

function getAdsClient(): string {
  return process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() ?? "";
}

function subscribeConsent(listener: () => void): () => void {
  const handleStorage = () => {
    hasMemoryChoice = false;
    listener();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(CONSENT_CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CONSENT_CHANGE_EVENT, listener);
  };
}

function getConsentSnapshot(): AdConsentChoice {
  if (hasMemoryChoice) {
    return memoryChoice;
  }
  try {
    const savedChoice = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return savedChoice === "accepted" || savedChoice === "rejected"
      ? savedChoice
      : null;
  } catch {
    return null;
  }
}

function getStorageAvailableSnapshot(): boolean {
  try {
    window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function getServerConsentSnapshot(): null {
  return null;
}

function getServerStorageSnapshot(): boolean {
  return true;
}

function getClientSnapshot(): boolean {
  return true;
}

function getServerClientSnapshot(): boolean {
  return false;
}

function subscribeClient(): () => void {
  return () => {};
}

function saveConsentChoice(
  nextChoice: Exclude<AdConsentChoice, null>,
): boolean {
  memoryChoice = nextChoice;
  hasMemoryChoice = true;
  let saved = true;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, nextChoice);
  } catch {
    saved = false;
  }
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
  return saved;
}

export function useAdConsent(): AdConsentContextValue {
  const context = useContext(AdConsentContext);
  if (!context) {
    throw new Error("AdConsentProvider is missing from the app layout.");
  }
  return context;
}

export default function AdConsentProvider({
  children,
}: {
  children: ReactNode;
}) {
  const choice = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  const storageAvailable = useSyncExternalStore(
    subscribeConsent,
    getStorageAvailableSnapshot,
    getServerStorageSnapshot,
  );
  const isClient = useSyncExternalStore(
    subscribeClient,
    getClientSnapshot,
    getServerClientSnapshot,
  );
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [writeStorageError, setWriteStorageError] = useState(false);
  const adsClient = getAdsClient();

  const saveChoice = useCallback((nextChoice: Exclude<AdConsentChoice, null>) => {
    setWriteStorageError(!saveConsentChoice(nextChoice));
    setPreferencesOpen(false);
  }, []);

  const openPreferences = useCallback(() => {
    if (adsClient) {
      setPreferencesOpen(true);
    }
  }, [adsClient]);

  const storageMessage = writeStorageError
    ? "Your browser could not save this choice. It applies until this page is closed."
    : !storageAvailable
      ? "Your browser could not read saved ad preferences. Your choice will last only until this page is closed."
      : null;
  const contextValue = useMemo(
    () => ({
      choice,
      scriptReady,
      scriptError,
      storageMessage,
      openPreferences,
    }),
    [choice, openPreferences, scriptError, scriptReady, storageMessage],
  );

  const shouldLoadAds = Boolean(adsClient && isClient && choice === "accepted");

  return (
    <AdConsentContext.Provider value={contextValue}>
      {children}
      {shouldLoadAds && (
        <Script
          id="google-adsense"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsClient)}`}
          strategy="afterInteractive"
          crossOrigin="anonymous"
          onReady={() => {
            setScriptReady(true);
            setScriptError(null);
          }}
          onError={() => {
            setScriptReady(false);
            setScriptError("The advertising script could not be loaded.");
          }}
        />
      )}
      {adsClient && isClient && (preferencesOpen || choice === null) && (
        <aside
          role="dialog"
          aria-labelledby="ad-consent-title"
          className="fixed inset-x-0 bottom-0 z-50 rounded-t-[24px] border-t border-line bg-surface p-5 text-ink shadow-[0_-12px_30px_-18px_rgba(60,40,10,0.4)]"
        >
          <div className="mx-auto flex max-w-[1080px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <h2
                id="ad-consent-title"
                className="font-heading tracking-tight text-lg font-medium"
              >
                Ad preferences
              </h2>
              <p className="mt-1 text-sm text-muted">
                Google AdSense may use cookies for advertising if you accept.
                No ads load before your choice. We do not use analytics.
              </p>
              {storageMessage && (
                <p role="status" className="mt-1 text-sm text-warn">
                  {storageMessage}
                </p>
              )}
              {scriptError && (
                <p role="alert" className="mt-1 text-sm text-error">
                  {scriptError}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => saveChoice("rejected")}
                className="rounded-xl border border-line bg-surface px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Reject ads
              </button>
              <button
                type="button"
                onClick={() => saveChoice("accepted")}
                className="rounded-full border border-accent bg-accent px-5 py-2 text-sm font-medium text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
              >
                Accept ads
              </button>
            </div>
          </div>
        </aside>
      )}
    </AdConsentContext.Provider>
  );
}

export function AdConsentSettingsButton() {
  const { openPreferences } = useAdConsent();
  if (!getAdsClient()) {
    return null;
  }
  return (
    <button
      type="button"
      onClick={openPreferences}
      className="text-sm text-muted underline underline-offset-2 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
    >
      Ad choices
    </button>
  );
}
