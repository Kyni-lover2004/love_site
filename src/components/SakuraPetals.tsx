"use client";

interface PetalSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  variant: 1 | 2;
}

const PETALS: PetalSpec[] = [
  { left: "4%", size: 13, duration: "13s", delay: "-3s", sway: "38px", variant: 1 },
  { left: "11%", size: 10, duration: "16s", delay: "-11s", sway: "-30px", variant: 2 },
  { left: "19%", size: 15, duration: "14s", delay: "-6s", sway: "44px", variant: 1 },
  { left: "27%", size: 11, duration: "18s", delay: "-14s", sway: "-42px", variant: 2 },
  { left: "35%", size: 14, duration: "15s", delay: "-2s", sway: "32px", variant: 1 },
  { left: "43%", size: 9, duration: "17s", delay: "-9s", sway: "-26px", variant: 2 },
  { left: "52%", size: 14, duration: "12.5s", delay: "-5s", sway: "46px", variant: 1 },
  { left: "60%", size: 11, duration: "19s", delay: "-15s", sway: "-36px", variant: 2 },
  { left: "68%", size: 13, duration: "14.5s", delay: "-7s", sway: "34px", variant: 1 },
  { left: "76%", size: 10, duration: "16.5s", delay: "-12s", sway: "-40px", variant: 2 },
  { left: "84%", size: 15, duration: "13.5s", delay: "-4s", sway: "28px", variant: 1 },
  { left: "92%", size: 11, duration: "17.5s", delay: "-10s", sway: "-32px", variant: 2 },
];

export function SakuraPetals() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {PETALS.map((p, idx) => (
        <span
          key={idx}
          className={`sakura-petal ${
            p.variant === 1 ? "sakura-petal-1" : "sakura-petal-2"
          }`}
          style={
            {
              left: p.left,
              width: `${p.size}px`,
              height: `${Math.round(p.size * 0.72)}px`,
              animationDuration: p.duration,
              animationDelay: p.delay,
              "--sway": p.sway,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
