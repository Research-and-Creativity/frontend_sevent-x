"use client";

import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";
import Script from "next/script";

/**
 * Widget Cloudflare Turnstile untuk form autentikasi.
 *
 * Script dimuat lewat next/script bawaan Next.js (tanpa dependency baru) dan
 * widget dirender explicit supaya satu komponen bisa dipakai di beberapa halaman.
 * Token sekali pakai — pantang dipakai ulang — jadi parent WAJIB memanggil
 * `ref.current?.reset()` di `finally` setelah setiap submit.
 *
 * Kalau NEXT_PUBLIC_TURNSTILE_SITE_KEY tidak ada (dev/test), komponen ini
 * mengembalikan null dan backend juga melewati verifikasi.
 */
export const isTurnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
);

type TurnstileOptions = {
  sitekey: string;
  theme: "light" | "dark" | "auto";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

type TurnstileInstance = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileInstance;
  }
}

export type TurnstileWidgetHandle = {
  reset: () => void;
};

type TurnstileWidgetProps = {
  onTokenChange: (token: string | null) => void;
};

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_ID = "cf-turnstile-api";
const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ onTokenChange }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onTokenChangeRef = useRef(onTokenChange);
    onTokenChangeRef.current = onTokenChange;

    const renderWidget = useCallback(() => {
      const container = containerRef.current;
      const turnstile = window.turnstile;
      if (!container || !turnstile || widgetIdRef.current) return;

      try {
        widgetIdRef.current = turnstile.render(container, {
          sitekey: SITE_KEY,
          theme: "dark",
          callback: (token) => onTokenChangeRef.current(token),
          "expired-callback": () => onTokenChangeRef.current(null),
          "error-callback": () => onTokenChangeRef.current(null),
        });
      } catch (error) {
        console.error("[Turnstile] Gagal merender widget:", error);
        onTokenChangeRef.current(null);
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        reset: () => {
          if (widgetIdRef.current && window.turnstile) {
            window.turnstile.reset(widgetIdRef.current);
          }
          onTokenChangeRef.current(null);
        },
      }),
      []
    );

    if (!isTurnstileEnabled) return null;

    return (
      <div className="flex justify-center pt-1">
        <div ref={containerRef} className="min-h-[65px]" />
        <Script
          id={SCRIPT_ID}
          src={SCRIPT_SRC}
          strategy="afterInteractive"
          onReady={renderWidget}
          onError={() => onTokenChangeRef.current(null)}
        />
      </div>
    );
  }
);

export default TurnstileWidget;
