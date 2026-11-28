"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import {
  fetchShopUgc,
  submitShopReview,
  uploadShopPhoto,
} from "@/lib/client";
import { buildNavigationUrls } from "@/lib/navigation";
import { shopSummary } from "@/lib/shop-display";
import { playAction, playSelect } from "@/lib/audio";
import type { Shop } from "@/lib/types";

type TripStep = "depart" | "share" | "reflect";

const STEPS: { id: TripStep; label: string }[] = [
  { id: "depart", label: "出发" },
  { id: "share", label: "战报" },
  { id: "reflect", label: "回传" },
];

const STAR_LABELS = ["", "踩雷", "一般", "还行", "推荐", "封神"];

export function PostConfirmHub({
  shop,
  playerId,
  copyText,
  copied,
  onCopy,
  score,
  rarity,
}: {
  shop: Shop;
  playerId: string | null;
  copyText: string;
  copied: boolean;
  onCopy: () => void;
  score?: number;
  rarity?: string;
}) {
  const [step, setStep] = useState<TripStep>("depart");
  const [rating, setRating] = useState(4);
  const [reviewText, setReviewText] = useState("");
  const [ugcPhotos, setUgcPhotos] = useState<
    Array<{ id: string; data_url: string; created_at: string }>
  >([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const navUrls = useMemo(() => buildNavigationUrls(shop), [shop]);

  const refreshUgc = useCallback(async () => {
    const ugc = await fetchShopUgc(shop.id);
    setUgcPhotos(ugc.photos);
  }, [shop.id]);

  useEffect(() => {
    if (step === "reflect") {
      refreshUgc().catch(() => undefined);
    }
  }, [step, refreshUgc]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleReview() {
    playAction();
    setBusy(true);
    setToast("");
    try {
      await submitShopReview(shop.id, {
        player_id: playerId,
        rating,
        text: reviewText,
      });
      setReviewText("");
      setToast("点评已收录");
      await refreshUgc();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "点评失败");
    } finally {
      setBusy(false);
    }
  }

  async function handlePhotoFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast("请选择图片");
      return;
    }
    if (file.size > 900_000) {
      setToast("图片请小于 900KB");
      return;
    }
    setBusy(true);
    setToast("");
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await uploadShopPhoto(shop.id, {
        player_id: playerId,
        data_url: dataUrl,
      });
      setToast("实拍已上传");
      await refreshUgc();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "上传失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      className="mt-3"
      title={shop.name}
      subtitle={
        score != null && rarity
          ? `${rarity} · ${score}% 匹配 · ${shopSummary(shop)}`
          : shopSummary(shop)
      }
    >
      <nav className="trip-step-nav" aria-label="出发流程">
        {STEPS.map((s, i) => {
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                playSelect();
                setStep(s.id);
              }}
              className={`trip-step-tab ${active ? "trip-step-tab-active" : ""}`}
              aria-current={active ? "step" : undefined}
            >
              <span className="trip-step-num">{i + 1}</span>
              <span className="trip-step-label">{s.label}</span>
            </button>
          );
        })}
      </nav>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="trip-step-panel"
        >
          {step === "depart" ? (
            <>
              {shop.note ? (
                <p className="trip-note">{shop.note}</p>
              ) : null}
              <a
                href={navUrls.amap}
                target="_blank"
                rel="noreferrer"
                className="btn-primary block w-full py-4 text-center text-base"
              >
                打开导航 · 出发
              </a>
              <div className="mt-3 flex justify-center gap-4 text-xs font-bold text-[var(--ink-secondary)]">
                <a href={navUrls.baidu} target="_blank" rel="noreferrer" className="trip-link">
                  百度地图
                </a>
                <a href={navUrls.apple} target="_blank" rel="noreferrer" className="trip-link">
                  苹果地图
                </a>
                <Link href="/map#hot" className="trip-link">
                  吃喝地图
                </Link>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSelect();
                  setStep("share");
                }}
                className="mt-5 w-full text-center text-xs font-bold text-[var(--accent)]"
              >
                已出门？去复制战报 →
              </button>
            </>
          ) : null}

          {step === "share" ? (
            <>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                甩锅专用 · 复制到寝室群就完事
              </p>
              <pre className="trip-copy-preview">{copyText || "生成中…"}</pre>
              <button
                type="button"
                onClick={onCopy}
                className="btn-primary mt-4 w-full py-3 text-sm"
              >
                {copied ? "已复制" : "复制到寝室群"}
              </button>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSelect();
                    setStep("depart");
                  }}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  返回导航
                </button>
                <Link href="/" className="btn-secondary flex-1 py-2 text-center text-xs">
                  再来一局
                </Link>
              </div>
            </>
          ) : null}

          {step === "reflect" ? (
            <>
              <p className="mb-3 text-xs text-[var(--ink-muted)]">
                吃完回来再填 · 仅保存在你的账号下
              </p>
              <p className="mb-2 text-[10px] font-black uppercase text-[var(--ink-muted)]">
                评分
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      playSelect();
                      setRating(n);
                    }}
                    className={`chip py-1.5 px-2 text-[10px] ${rating === n ? "chip-active" : ""}`}
                  >
                    {n}★ {STAR_LABELS[n]}
                  </button>
                ))}
              </div>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                maxLength={120}
                placeholder="排队久吗？分量够吗？"
                className="trip-textarea mt-3"
                rows={2}
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleReview}
                className="btn-primary mt-2 w-full py-2.5 text-xs"
              >
                提交点评
              </button>

              <div className="mt-4 border-t-2 border-[var(--ink)] pt-4">
                <label className="btn-secondary flex cursor-pointer items-center justify-center py-2.5 text-xs">
                  {busy ? "上传中…" : "上传探店照"}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => handlePhotoFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                {ugcPhotos.length > 0 ? (
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {ugcPhotos.map((p) => (
                      <img
                        key={p.id}
                        src={p.data_url}
                        alt=""
                        className="h-16 w-16 shrink-0 border-2 border-[var(--ink)] object-cover"
                      />
                    ))}
                  </div>
                ) : null}
              </div>
              <Link
                href="/map#hot"
                className="mt-4 block text-center text-xs font-bold text-[var(--accent)]"
              >
                查看 Hot 总榜 →
              </Link>
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>

      {toast ? <p className="trip-toast">{toast}</p> : null}
    </Card>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });
}
