"use client";

interface WashiTapeProps {
  tone?: "pink" | "lavender" | "cream";
  className?: string;
}

export function WashiTape({
  tone = "pink",
  className = "",
}: WashiTapeProps) {
  const styles = {
    pink: "bg-[#E7A8BC]/70 border-white/25",
    lavender: "bg-[#C9B3E3]/70 border-white/25",
    cream: "bg-[#EAE0CE]/75 border-white/25",
  }[tone];

  return (
    <div
      aria-hidden="true"
      className={`washi-tape pointer-events-none h-4 w-18 border-y shadow-[0_2px_6px_rgba(0,0,0,0.22)] backdrop-blur-[1px] ${styles} ${className}`}
    />
  );
}
