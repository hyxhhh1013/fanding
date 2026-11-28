import type { Metadata } from "next";
import type { ReactNode } from "react";
import { APP_NAME, TAGLINE } from "@/lib/constants";

type Props = {
  children: ReactNode;
  params: Promise<{ code: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const upper = code.toUpperCase();
  return {
    title: `房间 ${upper} · ${APP_NAME}`,
    description: `扫码进房，一起定今晚吃啥。${TAGLINE}`,
    openGraph: {
      title: `来 ${APP_NAME} 定今晚吃啥（房间 ${upper}）`,
      description: TAGLINE,
    },
  };
}

export default function RoomLayout({ children }: Props) {
  return children;
}
