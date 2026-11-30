"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, Copy, Download, MoreVertical, Share, X } from "lucide-react";
import { trackEvent } from "@/lib/events";

declare global {
  interface WindowEventMap {
    beforeinstallprompt: Event;
    appinstalled: Event;
  }

  interface Window {
    __stockmonkInstallPrompt?: Event;
  }
}

type Platform = "ios" | "android" | "other";
type Browser =
  "safari" | "chrome" | "firefox" | "edge" | "samsung" | "in-app" | "other";

type Device = {
  platform: Platform;
  browser: Browser;
  isPhone: boolean;
};

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISSED_KEY = "stockmonk:pwa-install-dismissed:v2";
const INSTALLED_KEY = "stockmonk:pwa-installed:v1";
const REMINDER_INTERVAL_MS = 60_000;

function detectDevice(): Device {
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp =
    /FBAN|FBAV|Instagram|Line\/|Twitter|TikTok|LinkedIn|Snapchat|Pinterest|MicroMessenger/i.test(
      ua,
    );
  const platform: Platform = iOS ? "ios" : android ? "android" : "other";
  const browser: Browser = inApp
    ? "in-app"
    : iOS
      ? /CriOS/.test(ua)
        ? "chrome"
        : /FxiOS/.test(ua)
          ? "firefox"
          : /EdgiOS/.test(ua)
            ? "edge"
            : "safari"
      : android
        ? /SamsungBrowser/.test(ua)
          ? "samsung"
          : /EdgA/.test(ua)
            ? "edge"
            : /Firefox/.test(ua)
              ? "firefox"
              : /Chrome/.test(ua)
                ? "chrome"
                : "other"
        : "other";
  const isPhone =
    /iPhone|iPod/.test(ua) ||
    (/Android/.test(ua) && window.innerWidth <= 820) ||
    /Windows Phone|IEMobile/.test(ua);
  return { platform, browser, isPhone };
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function PhoneMock() {
  return (
    <div className="relative mx-auto flex h-[194px] w-[250px] items-center justify-center">
      <span
        aria-hidden="true"
        className="absolute size-[164px] rounded-full border border-hairline"
      />
      <span
        aria-hidden="true"
        className="absolute size-[218px] rounded-full border border-hairline/70"
      />
      <div className="relative h-[174px] w-[96px] rounded-[22px] border-[5px] border-graphite bg-surface p-1.5 shadow-float">
        <div className="mx-auto h-1.5 w-8 rounded-full bg-graphite/80" />
        <div className="mt-2 flex items-center gap-1">
          <img
            src="/brand/logo-mark.webp"
            alt=""
            width={12}
            height={12}
            loading="eager"
            className="size-3 rounded-[3px]"
          />
          <span className="text-[6.5px] font-semibold text-graphite">
            Stockmonk
          </span>
        </div>
        <div className="mt-2 rounded-[4px] bg-paper-deep p-1.5">
          <div className="h-1 w-8 rounded bg-steel/30" />
          <svg
            viewBox="0 0 60 20"
            className="mt-1 h-5 w-full"
            aria-hidden="true"
          >
            <path
              d="M0 15 L8 12 L15 14 L22 8 L30 10 L38 5 L46 7 L54 2 L60 4"
              fill="none"
              stroke="#355c7d"
              strokeWidth="1.2"
            />
          </svg>
        </div>
        <div className="mt-2 space-y-1.5">
          {[0, 1, 2].map((index) => (
            <div key={index} className="flex items-center gap-1">
              <span className="size-2 rounded-[2px] bg-paper-deep" />
              <span className="h-1 flex-1 rounded bg-steel/20" />
              <span className="h-1 w-3 rounded bg-positive/50" />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between border-t border-hairline pt-1">
          <span className="h-1 w-3 rounded bg-graphite/30" />
          <span className="h-1 w-3 rounded bg-graphite/30" />
          <span className="h-1 w-3 rounded bg-graphite/30" />
        </div>
      </div>
    </div>
  );
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="tabular flex size-5 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-[9px] font-semibold text-graphite">
        {number}
      </span>
      <span className="pt-0.5 leading-relaxed">{children}</span>
    </li>
  );
}

function InstallSteps({
  device,
  copied,
  onCopy,
}: {
  device: Device;
  copied: boolean;
  onCopy: () => void;
}) {
  if (device.browser === "in-app") {
    return (
      <div className="mt-3 rounded-lg border border-hairline bg-paper px-3 py-3 text-[11px] text-steel">
        <ol className="space-y-2">
          <Step number={1}>
            Open this page in your default browser.
            {device.platform === "ios"
              ? " On iPhone, tap the ••• menu and choose Open in Safari."
              : " On Android, open the browser menu and choose Open in browser."}
          </Step>
          <Step number={2}>
            Then follow the install steps for{" "}
            {device.platform === "ios" ? "Safari" : "Chrome"}.
          </Step>
        </ol>
        <CopyButton copied={copied} onCopy={onCopy} />
      </div>
    );
  }

  if (device.platform === "ios" && device.browser !== "safari") {
    return (
      <div className="mt-3 rounded-lg border border-hairline bg-paper px-3 py-3 text-[11px] text-steel">
        <p className="mb-2 text-graphite">
          Stockmonk must be installed from Safari on iPhone.
        </p>
        <ol className="space-y-2">
          <Step number={1}>Copy this link and open it in Safari.</Step>
          <Step number={2}>
            Tap the <Share aria-hidden="true" className="inline size-3" /> Share
            button.
          </Step>
          <Step number={3}>
            Choose{" "}
            <strong className="font-semibold text-graphite">
              Add to Home Screen
            </strong>
            .
          </Step>
        </ol>
        <CopyButton copied={copied} onCopy={onCopy} />
      </div>
    );
  }

  if (device.platform === "ios") {
    return (
      <div className="mt-3 rounded-lg border border-hairline bg-paper px-3 py-3 text-[11px] text-steel">
        <ol className="space-y-2">
          <Step number={1}>
            Tap the <Share aria-hidden="true" className="inline size-3" /> Share
            button in Safari.
          </Step>
          <Step number={2}>
            Scroll and choose{" "}
            <strong className="font-semibold text-graphite">
              Add to Home Screen
            </strong>
            .
          </Step>
          <Step number={3}>
            Tap <strong className="font-semibold text-graphite">Add</strong>.
          </Step>
        </ol>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-hairline bg-paper px-3 py-3 text-[11px] text-steel">
      <ol className="space-y-2">
        <Step number={1}>
          Tap the browser menu{" "}
          <MoreVertical aria-hidden="true" className="inline size-3" />.
        </Step>
        <Step number={2}>
          Choose{" "}
          <strong className="font-semibold text-graphite">Install app</strong>{" "}
          or{" "}
          <strong className="font-semibold text-graphite">
            Add to Home screen
          </strong>
          .
        </Step>
        <Step number={3}>Confirm the installation.</Step>
      </ol>
    </div>
  );
}

function CopyButton({
  copied,
  onCopy,
}: {
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onCopy}
      className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-1.5 text-[10.5px] font-medium text-graphite hover:border-line-strong"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-3.5 text-positive" />
      ) : (
        <Copy aria-hidden="true" className="size-3.5" />
      )}
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

export function MobileInstallPrompt() {
  const [mounted, setMounted] = useState(false);
  const [device, setDevice] = useState<Device | null>(null);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [permanentlyDismissed, setPermanentlyDismissed] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<InstallEvent | null>(
    null,
  );
  const [showSteps, setShowSteps] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const install = useCallback(() => {
    setInstalled(true);
    setOpen(false);
    setDeferredPrompt(null);
    try {
      window.localStorage.setItem(INSTALLED_KEY, "1");
    } catch {
      // Private modes can reject storage.
    }
    trackEvent("pwa_installed", { surface: "mobile_prompt" });
  }, []);

  useEffect(() => {
    setMounted(true);
    const detected = detectDevice();
    setDevice(detected);

    let storedInstalled = false;
    let storedDismissed = false;
    try {
      storedInstalled =
        window.localStorage.getItem(INSTALLED_KEY) === "1" || isStandalone();
      storedDismissed = window.localStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      storedInstalled = isStandalone();
    }
    setInstalled(storedInstalled);
    setPermanentlyDismissed(storedDismissed);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallEvent);
    };
    const onInstalled = () => install();
    const earlyPrompt = window.__stockmonkInstallPrompt;
    if (earlyPrompt) setDeferredPrompt(earlyPrompt as InstallEvent);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [install]);

  useEffect(() => {
    if (!device?.isPhone || installed || permanentlyDismissed) return;
    const show = () => {
      if (openRef.current || document.visibilityState !== "visible") return;
      setOpen(true);
      trackEvent("pwa_install_prompt_shown", {
        platform: device.platform,
        browser: device.browser,
        surface: "mobile_prompt",
      });
    };
    const first = window.setTimeout(show, 1500);
    const reminder = window.setInterval(show, REMINDER_INTERVAL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(reminder);
    };
  }, [device, installed, permanentlyDismissed]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      panelRef.current
        ?.querySelector<HTMLButtonElement>("[data-autofocus]")
        ?.focus();
    }, 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setShowSteps(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [
        ...panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((element) => element.tabIndex !== -1);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setShowSteps(false);
    setCopied(false);
  };

  const dismissForever = () => {
    setPermanentlyDismissed(true);
    close();
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Ignore storage failures.
    }
  };

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt && device?.platform === "android") {
      const prompt = deferredPrompt;
      setDeferredPrompt(null);
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") {
        install();
      } else {
        setShowSteps(true);
      }
      return;
    }
    setShowSteps(true);
  };

  if (
    !mounted ||
    !device?.isPhone ||
    installed ||
    permanentlyDismissed ||
    !open
  ) {
    return null;
  }

  const primaryLabel =
    device.platform === "android" && deferredPrompt
      ? "Install app"
      : device.platform === "ios"
        ? "Add to Home Screen"
        : "How to install";

  return (
    <>
      <div
        aria-hidden="true"
        className="pwa-backdrop fixed inset-0 z-[90] bg-graphite/55"
        onMouseDown={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="pwa-sheet fixed inset-x-0 bottom-0 z-[91] mx-auto max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-2xl border border-hairline bg-surface pb-[env(safe-area-inset-bottom)] sm:bottom-4 sm:rounded-2xl"
      >
        <div className="relative bg-paper-deep px-5 pb-1 pt-2">
          <button
            type="button"
            data-autofocus
            onClick={close}
            aria-label="Close install prompt"
            className="absolute right-3 top-3 z-10 rounded-full border border-hairline bg-surface p-1.5 text-steel hover:text-graphite focus-visible:outline-1 focus-visible:outline-offset-1"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
          <PhoneMock />
        </div>

        <div className="px-5 pb-4 pt-4">
          <h2
            id="pwa-install-title"
            className="text-[20px] font-semibold tracking-[-0.025em] text-graphite"
          >
            Install Stockmonk
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-steel">
            Add the app to your home screen for faster access and offline
            reading.
          </p>

          <button
            type="button"
            onClick={handleInstall}
            className="home-button home-button-primary mt-4 w-full"
          >
            <Download aria-hidden="true" className="size-4" />
            {primaryLabel}
          </button>

          {showSteps && (
            <InstallSteps device={device} copied={copied} onCopy={copyLink} />
          )}

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-hairline pt-3">
            <button
              type="button"
              onClick={close}
              className="text-[10.5px] font-medium text-steel hover:text-graphite"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={dismissForever}
              className="text-[10.5px] font-medium text-steel hover:text-graphite"
            >
              Don&apos;t show again
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
