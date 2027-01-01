"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createSampleImage } from "@/lib/image";

const words = ["photo", "signature", "PDF", "passport photo"];
const START_KB = 3200;
const END_KB = 48;
const LIMIT_KB = 50;

function formatKB(kb: number) {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(kb)} KB`;
}

export default function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [swapKey, setSwapKey] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef<HTMLParagraphElement>(null);
  const pixelsRef = useRef<HTMLParagraphElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const barWrapRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setWordIndex((current) => (current + 1) % words.length);
      setSwapKey((current) => current + 1);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    createSampleImage()
      .then((image) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!cancelled && canvas && context) {
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const hold1 = 900;
    const move = 2400;
    const hold2 = 2800;
    const total = hold1 + move + hold2;
    const start = performance.now();
    let frame = 0;

    const paint = (eased: number) => {
      const kb = START_KB * Math.pow(END_KB / START_KB, eased);
      const fits = kb <= LIMIT_KB;
      if (sizeRef.current) sizeRef.current.textContent = formatKB(kb);
      if (pixelsRef.current) {
        pixelsRef.current.textContent = `${Math.round(600 + (200 - 600) * eased)} × ${Math.round(720 + (230 - 720) * eased)}`;
      }
      if (barRef.current) {
        barRef.current.style.width = `${Math.max(2, (1 - eased) * 100)}%`;
        barRef.current.style.backgroundColor = fits
          ? "var(--sage-ink)"
          : "var(--error)";
      }
      if (tagRef.current) {
        tagRef.current.textContent = fits ? `Fits ${LIMIT_KB} KB` : "Too large";
        tagRef.current.style.backgroundColor = fits
          ? "var(--ok-bg)"
          : "var(--error-bg)";
        tagRef.current.style.color = fits ? "var(--ok)" : "var(--error)";
      }
      if (barWrapRef.current) {
        barWrapRef.current.setAttribute("data-fits", String(fits));
      }
    };

    const loop = (now: number) => {
      const phase = (now - start) % total;
      let eased = 1;
      if (phase < hold1) {
        eased = 0;
      } else if (phase < hold1 + move) {
        const k = (phase - hold1) / move;
        eased = 1 - Math.pow(1 - k, 3);
      }
      paint(eased);
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section
      aria-labelledby="home-title"
      className="grid items-center gap-10 pb-16 pt-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-14 md:pb-24 md:pt-10"
    >
      <div>
        <h1
          id="home-title"
          className="font-heading text-[clamp(46px,7.4vw,88px)] font-medium leading-[0.98] tracking-[-0.025em]"
        >
          Make your{" "}
          <span
            key={swapKey}
            className={`inline-block ${swapKey > 0 ? "anim-swap" : ""}`}
          >
            <em
              className="px-[0.06em] italic text-sage-ink"
              style={{
                background:
                  "linear-gradient(transparent 64%, var(--sage) 64%)",
              }}
            >
              {words[wordIndex]}
            </em>
          </span>{" "}
          fit the form.
        </h1>
        <p className="mt-6 max-w-[42ch] text-lg text-muted">
          Resize photos and signatures, merge PDFs and make passport photos for
          exam and job forms. It all runs on your device, so nothing is
          uploaded.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link
            href="#try"
            className="inline-flex min-h-12 items-center rounded-full bg-accent px-7 text-base font-medium text-background transition hover:-translate-y-0.5"
          >
            Try it now
          </Link>
          <span className="text-[15px] text-muted">Free. No sign-up.</span>
        </div>
      </div>

      <div
        className="anim-rise rounded-[28px] border border-line bg-surface p-6 shadow-[0_30px_60px_-38px_rgba(70,50,20,0.45)]"
        role="img"
        aria-label="Example: a photo shrinks from 3.2 megabytes to 48 kilobytes to fit a 50 kilobyte form limit."
      >
        <div className="mb-5 flex items-center gap-4">
          <canvas
            ref={canvasRef}
            width={240}
            height={288}
            aria-hidden="true"
            className="h-auto w-24 shrink-0 rounded-[14px] bg-band"
          />
          <div>
            <p className="text-sm text-muted">Pixels</p>
            <p
              ref={pixelsRef}
              className="text-[19px] font-semibold tabular-nums"
            >
              200 × 230
            </p>
          </div>
        </div>
        <p
          ref={sizeRef}
          className="font-heading text-[clamp(48px,7vw,68px)] font-medium leading-none tracking-tight tabular-nums"
        >
          48 KB
        </p>
        <div
          ref={barWrapRef}
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-band"
        >
          <span
            ref={barRef}
            className="block h-full rounded-full"
            style={{ width: "2%", backgroundColor: "var(--sage-ink)" }}
          />
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-[15px] text-muted">
          <span>Form limit {LIMIT_KB} KB</span>
          <span
            ref={tagRef}
            className="rounded-full px-3 py-1 text-[13px] font-semibold"
            style={{
              backgroundColor: "var(--ok-bg)",
              color: "var(--ok)",
            }}
          >
            Fits {LIMIT_KB} KB
          </span>
        </div>
      </div>
    </section>
  );
}
