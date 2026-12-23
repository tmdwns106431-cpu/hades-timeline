"use client";

import { useEffect, useRef, useState } from "react";

// 한국 시간(KST) 기준 시즌 효과: 12/24~25 크리스마스, 12/26~31 연말.
// 미리보기: 주소 끝에 ?fx=xmas / ?fx=newyear / ?fx=off 를 붙이면 날짜와 상관없이 확인할 수 있어요.
type Mode = "xmas" | "newyear" | "off";

function kstMode(): Mode {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (month === 12 && (day === 24 || day === 25)) return "xmas";
  if (month === 12 && day >= 26 && day <= 31) return "newyear";
  return "off";
}

function currentMode(): Mode {
  const forced = new URLSearchParams(window.location.search).get("fx");
  if (forced === "xmas" || forced === "newyear" || forced === "off") return forced;
  return kstMode();
}

const CONFETTI = ["#ead7a4", "#ffd978", "#ff9ec4", "#cbbcff", "#8fd8ff", "#ffffff"];
const SPARK = ["#ffe9a8", "#ffb3d1", "#cbbcff", "#9fe3ff", "#ffffff"];

export function SeasonalFx() {
  const [mode, setMode] = useState<Mode>("off");
  const [enabled, setEnabled] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const apply = () => setMode(currentMode());
    const first = window.setTimeout(() => {
      apply();
      try { setEnabled(localStorage.getItem("hades-fx") !== "off"); } catch { /* 저장소를 못 써도 괜찮아요 */ }
    }, 0);
    const timer = window.setInterval(apply, 60000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === "off") delete root.dataset.season; else root.dataset.season = mode;
    return () => { delete root.dataset.season; };
  }, [mode]);

  useEffect(() => {
    if (mode === "off" || !enabled) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = 1;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const small = w < 700;

    type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number };
    type Piece = { x: number; y: number; pw: number; ph: number; rot: number; vr: number; vy: number; vx: number; color: string };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; r: number };

    const flakes: Flake[] = [];
    const pieces: Piece[] = [];
    let sparks: Spark[] = [];
    let nextBurst = 0.8;

    if (mode === "xmas") {
      const count = small ? 18 : 40;
      for (let i = 0; i < count; i++) flakes.push({ x: rand(0, w), y: rand(0, h), r: rand(1.4, 4.4), vy: rand(24, 62), sway: rand(10, 30), phase: rand(0, 6.28), a: rand(0.45, 0.95) });
    } else {
      const count = small ? 14 : 30;
      for (let i = 0; i < count; i++) pieces.push({ x: rand(0, w), y: rand(-h, h), pw: rand(5, 9), ph: rand(8, 14), rot: rand(0, 6.28), vr: rand(-3, 3), vy: rand(36, 80), vx: rand(-14, 14), color: CONFETTI[Math.floor(rand(0, CONFETTI.length))] });
    }

    const burst = () => {
      const cx = rand(w * 0.15, w * 0.85);
      const cy = rand(h * 0.12, h * 0.45);
      const n = small ? 18 : 26;
      const speed = small ? 120 : 170;
      const color = SPARK[Math.floor(rand(0, SPARK.length))];
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * 6.283 + rand(-0.1, 0.1);
        const sp = rand(speed * 0.45, speed);
        sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rand(1.1, 1.7), color, r: rand(1.3, 2.4) });
      }
    };

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const frame = (now: number) => {
      // 초당 약 30번만 그려서 부담을 줄여요
      if (!reduced && now - last < 32) { raf = requestAnimationFrame(frame); return; }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);

      if (mode === "xmas") {
        for (const f of flakes) {
          f.y += f.vy * dt;
          f.x += Math.sin(t * 0.9 + f.phase) * f.sway * dt;
          if (f.y > h + 6) { f.y = -6; f.x = rand(0, w); }
          if (f.x > w + 6) f.x = -6;
          if (f.x < -6) f.x = w + 6;
          ctx.globalAlpha = f.a;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, 6.283);
          ctx.fill();
        }
      } else {
        for (const p of pieces) {
          p.y += p.vy * dt;
          p.x += p.vx * dt;
          p.rot += p.vr * dt;
          if (p.y > h + 14) { p.y = -14; p.x = rand(0, w); }
          ctx.globalAlpha = 0.85;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.pw / 2, -p.ph / 2, p.pw, p.ph);
          ctx.restore();
        }
        nextBurst -= dt;
        if (nextBurst <= 0) { burst(); nextBurst = rand(1.8, 3.4); }
        sparks = sparks.filter((s) => s.life < s.max);
        for (const s of sparks) {
          s.life += dt;
          s.vy += 90 * dt;
          s.vx *= 0.985;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          ctx.globalAlpha = Math.max(0, 1 - s.life / s.max);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, 6.283);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    if (reduced) frame(performance.now()); else raf = requestAnimationFrame(frame);

    // 다른 창을 보고 있을 때는 멈춰요
    const pause = () => cancelAnimationFrame(raf);
    const resume = () => { if (reduced) return; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
    window.addEventListener("blur", pause);
    window.addEventListener("focus", resume);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", pause);
      window.removeEventListener("focus", resume);
    };
  }, [mode, enabled]);

  if (mode === "off") return null;

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    try { localStorage.setItem("hades-fx", next ? "on" : "off"); } catch { /* 저장소를 못 써도 괜찮아요 */ }
  };

  return (
    <>
      {enabled && <canvas ref={canvasRef} className="fx-canvas" aria-hidden="true" />}
      {enabled && mode === "xmas" && <div className="fx-lights" aria-hidden="true" />}
      <div className="fx-pill" role="status">
        <span>{mode === "xmas" ? "🎄 Merry Christmas" : "🎆 Happy New Year"}</span>
        <button type="button" onClick={toggle} aria-pressed={enabled}>{enabled ? "효과 끄기" : "효과 켜기"}</button>
      </div>
    </>
  );
}
