"use client";

import { AVATARS } from "@/lib/constants";
import { playSelect } from "@/lib/audio";

export function AvatarPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (avatar: string) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {AVATARS.map((avatar) => (
        <button
          key={avatar}
          type="button"
          onClick={() => {
            playSelect();
            onChange(avatar);
          }}
          className={`flex h-12 w-full items-center justify-center rounded-none text-2xl transition-all ${
            value === avatar
              ? "bg-[var(--gold)] border-[3px] border-[var(--ink)] shadow-[2px_2px_0px_#09090B] translate-x-[-2px] translate-y-[-2px]"
              : "bg-[var(--surface)] border-2 border-[var(--ink)] shadow-[2px_2px_0px_#09090B] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[4px_4px_0px_#09090B]"
          }`}
        >
          {avatar}
        </button>
      ))}
    </div>
  );
}
