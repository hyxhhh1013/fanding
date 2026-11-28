"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CAMPUS_ZONES, ZONE_HINTS, type CampusZone } from "@/lib/constants";

const ZONE_STORAGE = "fanding_home_zone";

export function HomeZonePicker() {
  const [zone, setZone] = useState<CampusZone | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(ZONE_STORAGE);
    if (saved && (CAMPUS_ZONES as readonly string[]).includes(saved)) {
      setZone(saved as CampusZone);
    }
  }, []);

  function toggle(next: CampusZone) {
    setZone((prev) => {
      const picked = prev === next ? null : next;
      if (picked) localStorage.setItem(ZONE_STORAGE, picked);
      else localStorage.removeItem(ZONE_STORAGE);
      return picked;
    });
  }

  return (
    <div className="home-zone-picker">
      <div className="home-zone-tags" role="group" aria-label="校区片区">
        {CAMPUS_ZONES.map((z) => (
          <button
            key={z}
            type="button"
            onClick={() => toggle(z)}
            className={`zone-tag zone-tag-btn ${zone === z ? "zone-tag-active" : ""}`}
            aria-pressed={zone === z}
          >
            {z}
          </button>
        ))}
      </div>
      {zone ? (
        <div className="home-zone-detail">
          <p className="home-zone-hint">
            <span className="home-zone-hint-label">{zone}</span>
            {ZONE_HINTS[zone]}
          </p>
          <Link href={`/map?zone=${encodeURIComponent(zone)}`} className="home-zone-map">
            看这片有什么店 →
          </Link>
        </div>
      ) : (
        <p className="home-zone-placeholder">点一片校区，看看今晚往哪吃</p>
      )}
    </div>
  );
}
