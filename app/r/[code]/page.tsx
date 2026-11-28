"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RoomClient, loadPlayerId, savePlayerId } from "@/components/RoomClient";

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const code = String(params.code ?? "").toUpperCase();
  const pidFromUrl = searchParams.get("pid");

  const [playerId, setPlayerId] = useState<string | null>(() => {
    if (pidFromUrl) return pidFromUrl;
    return loadPlayerId(code);
  });

  useEffect(() => {
    const fromUrl = searchParams.get("pid");
    if (fromUrl) {
      savePlayerId(code, fromUrl);
      setPlayerId(fromUrl);
      return;
    }
    const saved = loadPlayerId(code);
    if (saved) setPlayerId(saved);
  }, [code, searchParams]);

  return <RoomClient code={code} initialPlayerId={playerId} />;
}
