"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { playSelect, playTick } from "@/lib/audio";
import { FieldLabel } from "@/components/ui/Card";
import {
  BLACKLIST_OPTIONS,
  BUDGET_OPTIONS,
  DISTANCE_OPTIONS,
  SECRET_WISH_OPTIONS,
  SPICY_OPTIONS,
} from "@/lib/constants";
import type {
  BlacklistTag,
  BudgetPref,
  DistancePref,
  SecretWish,
  SpicyPref,
} from "@/lib/types";

const STEPS = ["预算", "辣度", "距离", "许愿"] as const;

function OptionGridSingle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<{ value: T; label: string; desc?: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              playSelect();
              onChange(opt.value);
            }}
            className={`pref-card text-left ${selected ? "pref-card-active" : ""}`}
          >
            <div className="font-black uppercase">{opt.label}</div>
            {opt.desc ? (
              <div
                className={`mt-1 text-xs font-medium ${
                  selected ? "text-white/90" : "text-[var(--ink-muted)]"
                }`}
              >
                {opt.desc}
              </div>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function OptionGridMulti<T extends string>({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<{ value: T; label: string; desc?: string }>;
  value: T[];
  onChange: (v: T[]) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {options.map((opt) => {
        const selected = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              playSelect();
              onChange(
                selected
                  ? value.filter((x) => x !== opt.value)
                  : [...value, opt.value],
              );
            }}
            className={`pref-card text-left ${selected ? "pref-card-active" : ""}`}
          >
            <div className="font-black uppercase">{opt.label}</div>
            {opt.desc ? (
              <div
                className={`mt-1 text-xs font-medium ${
                  selected ? "text-white/90" : "text-[var(--ink-muted)]"
                }`}
              >
                {opt.desc}
              </div>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function PreferenceWizard({
  disabled,
  loading,
  onSubmit,
}: {
  disabled?: boolean;
  loading?: boolean;
  onSubmit: (prefs: {
    budget: BudgetPref;
    spicy: SpicyPref;
    distance: DistancePref;
    blacklist: BlacklistTag[];
    secret_wish: SecretWish;
  }) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [budget, setBudget] = useState<BudgetPref>("mid");
  const [spicy, setSpicy] = useState<SpicyPref>("1");
  const [distance, setDistance] = useState<DistancePref>("on_campus");
  const [blacklist, setBlacklist] = useState<BlacklistTag[]>([]);
  const [secretWish, setSecretWish] = useState<SecretWish>("luck");
  const [sealing, setSealing] = useState(false);

  async function handleSeal() {
    setSealing(true);
    await onSubmit({
      budget,
      spicy,
      distance,
      blacklist,
      secret_wish: secretWish,
    });
    setSealing(false);
  }

  const atLast = step === STEPS.length - 1;

  return (
    <div>
      <div className="mb-4 flex gap-1">
        {STEPS.map((label, i) => (
          <div key={label} className="flex-1">
            <div
              className={`h-2 border-2 border-[var(--ink)] ${
                i <= step ? "bg-[var(--accent)]" : "bg-[var(--surface-muted)]"
              }`}
            />
            <p
              className={`mt-1 text-center text-[10px] font-black uppercase ${
                i === step ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
              }`}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2 }}
        >
          {step === 0 ? (
            <>
              <FieldLabel>今晚预算</FieldLabel>
              <OptionGridSingle options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />
            </>
          ) : null}
          {step === 1 ? (
            <>
              <FieldLabel>辣度耐受</FieldLabel>
              <OptionGridSingle options={SPICY_OPTIONS} value={spicy} onChange={setSpicy} />
            </>
          ) : null}
          {step === 2 ? (
            <>
              <FieldLabel>愿意走多远</FieldLabel>
              <OptionGridSingle
                options={DISTANCE_OPTIONS}
                value={distance}
                onChange={setDistance}
              />
              <FieldLabel className="mt-4">忌口（可多选）</FieldLabel>
              <OptionGridMulti
                options={BLACKLIST_OPTIONS}
                value={blacklist}
                onChange={setBlacklist}
              />
            </>
          ) : null}
          {step === 3 ? (
            <>
              <FieldLabel>秘密许愿 · 仅饭神可见</FieldLabel>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                室友看不到，只影响匹配权重。
              </p>
              <OptionGridSingle
                options={SECRET_WISH_OPTIONS}
                value={secretWish ?? "luck"}
                onChange={(v) => setSecretWish(v as SecretWish)}
              />
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 flex gap-2">
        {step > 0 ? (
          <button
            type="button"
            className="btn-secondary flex-1 py-2.5 text-xs"
            onClick={() => {
              playTick();
              setStep((s) => s - 1);
            }}
            disabled={loading || sealing}
          >
            上一步
          </button>
        ) : null}
        {!atLast ? (
          <button
            type="button"
            className="btn-primary flex-[2] py-2.5 text-xs"
            onClick={() => {
              playTick();
              setStep((s) => s + 1);
            }}
            disabled={disabled || loading || sealing}
          >
            下一步
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary flex-[2] py-2.5 text-xs"
            onClick={handleSeal}
            disabled={disabled || loading || sealing}
          >
            {sealing ? "封卷中…" : "封卷交差 ✉️"}
          </button>
        )}
      </div>
    </div>
  );
}
