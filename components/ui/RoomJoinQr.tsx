"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { buildRoomJoinUrl, resolveJoinOrigin } from "@/lib/app-url";

export function RoomJoinQr({
  code,
  size = 104,
}: {
  code: string;
  size?: number;
}) {
  const [joinUrl, setJoinUrl] = useState(buildRoomJoinUrl(code));

  useEffect(() => {
    setJoinUrl(buildRoomJoinUrl(code, resolveJoinOrigin()));
  }, [code]);

  return (
    <div className="room-qr-wrap" aria-hidden="true">
      <QRCodeSVG value={joinUrl} size={size} level="M" />
    </div>
  );
}
