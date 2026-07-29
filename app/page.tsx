"use client";

import { useCallback, useRef, useState } from "react";

type VibratorNavigator = Navigator & { vibrate?: (pattern: number | number[]) => boolean };

export default function Home() {
  const audio = useRef<AudioContext | null>(null);
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [mode, setMode] = useState<"滑动" | "敲一下" | "按住">("滑动");
  const [touching, setTouching] = useState(false);
  const lastX = useRef(0);

  const context = () => {
    if (!audio.current) audio.current = new AudioContext();
    if (audio.current.state === "suspended") void audio.current.resume();
    return audio.current;
  };

  const tone = useCallback((frequency: number, duration: number, volume = 0.035, type: OscillatorType = "sine") => {
    const ctx = context();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration + 0.02);
  }, []);

  const vibrate = (pattern: number | number[]) => (navigator as VibratorNavigator).vibrate?.(pattern);

  const tap = () => {
    setMode("敲一下");
    tone(178, 0.09, 0.065, "triangle");
    vibrate(18);
  };

  const slide = (x: number) => {
    const distance = Math.abs(x - lastX.current);
    lastX.current = x;
    if (distance < 12) return;
    setMode("滑动");
    tone(160 + Math.min(distance * 2, 100), 0.045, 0.018, "sine");
    vibrate(8);
  };

  const startHold = () => {
    setTouching(true);
    setMode("按住");
    tone(92, 0.4, 0.032, "sine");
    vibrate(45);
    holdTimer.current = setInterval(() => {
      tone(92, 0.25, 0.016, "sine");
      vibrate(35);
    }, 320);
  };

  const stopHold = () => {
    setTouching(false);
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
    (navigator as VibratorNavigator).vibrate?.(0);
  };

  return (
    <main>
      <section className="intro">
        <p className="eyebrow">不看屏幕，也能摸到一点回应</p>
        <h1>留在手里</h1>
        <p className="hint">请先轻触一次开启声音。然后随便滑、敲或按住。</p>
      </section>

      <button
        className={`surface ${touching ? "holding" : ""}`}
        aria-label="触摸交互区：轻敲、滑动或长按"
        onClick={tap}
        onPointerDown={(event) => {
          lastX.current = event.clientX;
          window.setTimeout(() => {
            if ((event.currentTarget as HTMLButtonElement).matches(":active")) startHold();
          }, 260);
        }}
        onPointerMove={(event) => slide(event.clientX)}
        onPointerUp={stopHold}
        onPointerCancel={stopHold}
        onPointerLeave={stopHold}
      >
        <span className="grain" />
        <span className="orb" />
        <span className="instruction">{mode}</span>
      </button>

      <p className="note">滑：擦拭感的轻声　·　敲：短促回弹　·　按住：稳定、持续的回应</p>
    </main>
  );
}
