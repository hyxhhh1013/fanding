import { Suspense } from "react";
import { MapExplorer } from "@/components/map/MapExplorer";

export const metadata = {
  title: "吃喝地图 · 饭定了",
  description: "湖南农业大学周边店池地图 — 浏览、筛选、饭神探店",
};

export default function MapPage() {
  return (
    <Suspense fallback={<div className="map-page p-6 text-sm font-bold">加载地图…</div>}>
      <MapExplorer />
    </Suspense>
  );
}
