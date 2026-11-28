"use client";

import Image from "next/image";
import { CAMPUS_ZONES } from "@/lib/constants";

const ASSETS = {
  emblemVertical: "/images/campus/emblem-elite-vertical.png",
  buildingLine: "/images/campus/building-no4-line.png",
  hunauSeal: "/images/campus/hunau-seal.png",
  eliteCircle: "/images/campus/emblem-elite-circle.png",
  logoEliteFull: "/images/campus/logo-elite-full.png",
} as const;

function RiceStalk() {
  return (
    <svg
      className="home-deco-rice"
      viewBox="0 0 56 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M28 88V22"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="square"
      />
      <path
        d="M28 38C18 32 10 24 6 14M28 48C38 42 46 32 50 20M28 58C16 54 8 46 4 36"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="10" cy="12" rx="4" ry="7" fill="currentColor" />
      <ellipse cx="18" cy="8" rx="3.5" ry="6" fill="currentColor" />
      <ellipse cx="46" cy="16" rx="4" ry="7" fill="currentColor" />
      <ellipse cx="38" cy="10" rx="3.5" ry="6" fill="currentColor" />
      <ellipse cx="6" cy="34" rx="3" ry="5.5" fill="currentColor" />
      <ellipse cx="48" cy="30" rx="3" ry="5.5" fill="currentColor" />
    </svg>
  );
}

function RedGate() {
  return (
    <svg
      className="home-deco-gate"
      viewBox="0 0 120 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M8 64V28C8 16 20 8 36 8H84C100 8 112 16 112 28V64"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path d="M4 64H116" stroke="currentColor" strokeWidth="5" strokeLinecap="square" />
      <rect x="46" y="34" width="28" height="30" fill="currentColor" opacity="0.15" />
      <path d="M60 8V64" stroke="currentColor" strokeWidth="3" />
      <text
        x="60"
        y="52"
        textAnchor="middle"
        fill="currentColor"
        fontSize="11"
        fontWeight="900"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        农大
      </text>
    </svg>
  );
}

function FieldPlot() {
  return (
    <div className="home-deco-field" aria-hidden>
      <span className="home-deco-field-label">试验田</span>
      <div className="home-deco-field-rows" />
    </div>
  );
}

function DecoImage({
  src,
  width,
  height,
  className,
  blend = "normal",
}: {
  src: string;
  width: number;
  height: number;
  className?: string;
  blend?: "screen" | "normal";
}) {
  return (
    <div className={`home-deco-img-wrap${blend === "screen" ? " home-deco-img-wrap--screen" : ""}`}>
      <Image
        src={src}
        alt=""
        width={width}
        height={height}
        className={className ?? "home-deco-img"}
        aria-hidden
      />
    </div>
  );
}

export function HomeCampusDeco() {
  return (
    <div className="home-campus-deco" aria-hidden>
      <div className="home-deco-piece home-deco-piece--watermark">
        <DecoImage src={ASSETS.logoEliteFull} width={480} height={200} blend="screen" />
      </div>

      <div className="home-deco-piece home-deco-piece--emblem">
        <DecoImage src={ASSETS.emblemVertical} width={200} height={320} blend="screen" />
      </div>

      <div className="home-deco-piece home-deco-piece--rice home-deco-col-left">
        <RiceStalk />
        <span className="home-deco-caption">金穗 · 湘农</span>
      </div>

      <div className="home-deco-piece home-deco-piece--building">
        <DecoImage src={ASSETS.buildingLine} width={360} height={480} blend="screen" />
        <span className="home-deco-caption">四号楼</span>
      </div>

      <div className="home-deco-piece home-deco-piece--field home-deco-col-left">
        <FieldPlot />
      </div>

      <div className="home-deco-piece home-deco-piece--motto">
        <span>朴诚奋勉</span>
        <span>博学创新</span>
      </div>

      <div className="home-deco-piece home-deco-piece--seal">
        <DecoImage src={ASSETS.hunauSeal} width={240} height={320} blend="screen" />
        <span className="home-deco-caption">湖南农大</span>
      </div>

      <div className="home-deco-piece home-deco-piece--elite">
        <DecoImage src={ASSETS.eliteCircle} width={280} height={280} blend="screen" />
        <span className="home-deco-caption">卓工学院</span>
      </div>

      <div className="home-deco-piece home-deco-piece--yogurt home-deco-col-right">
        <span className="home-deco-yogurt-ring">HNU</span>
        <span className="home-deco-yogurt-title">农大酸奶</span>
        <span className="home-deco-yogurt-sub">校内硬通货</span>
      </div>

      <div className="home-deco-piece home-deco-piece--gate home-deco-col-right">
        <RedGate />
        <span className="home-deco-caption">红楼印象</span>
      </div>

      <div className="home-deco-piece home-deco-piece--spine-label">吃喝动线</div>
      {CAMPUS_ZONES.map((zone, index) => (
        <span
          key={zone}
          className={`home-deco-piece home-deco-piece--zone home-deco-piece--zone-${index + 1}`}
        >
          {zone}
        </span>
      ))}

      <div className="home-deco-piece home-deco-piece--tractor">
        <span className="home-deco-tractor-body">🚜</span>
        <span className="home-deco-caption">DF-75</span>
      </div>
    </div>
  );
}
