"use client";

interface CutoutKissStickerProps {
  variant?: "rose" | "plum";
  className?: string;
}

export function CutoutKissSticker({
  variant = "rose",
  className = "",
}: CutoutKissStickerProps) {
  const src =
    variant === "rose" ? "/images/kiss-rose.jpg" : "/images/kiss-plum.jpg";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)] ${className}`}
    >
      <div className="cutout-paper h-full w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="h-full w-full scale-[1.18] object-cover"
        />
      </div>
    </div>
  );
}

interface WashiTapeProps {
  tone?: "pink" | "lavender" | "cream";
  className?: string;
}

export function WashiTape({
  tone = "pink",
  className = "",
}: WashiTapeProps) {
  const styles = {
    pink: "bg-[#E7B5C4]/70 border-white/25",
    lavender: "bg-[#D3C1E6]/70 border-white/25",
    cream: "bg-[#EAE0CE]/75 border-white/25",
  }[tone];

  return (
    <div
      aria-hidden="true"
      className={`washi-tape pointer-events-none h-4 w-18 border-y shadow-[0_2px_6px_rgba(0,0,0,0.28)] backdrop-blur-[1px] ${styles} ${className}`}
    />
  );
}
