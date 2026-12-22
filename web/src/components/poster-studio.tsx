"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api-client";
import {
  buildPosterPages,
  countMissingArabic,
  countPrivate,
  type PosterData,
  type PosterFilter,
  type PosterLayout,
  type PosterScript,
} from "@/lib/poster/content";
import { renderPoster, type PosterFonts } from "@/lib/poster/render";
import { POSTER_STYLES, type PosterStyleId } from "@/lib/poster/styles";

interface RenderedPage {
  file: File;
  url: string;
}

async function loadFonts(): Promise<PosterFonts> {
  const root = getComputedStyle(document.documentElement);
  const fonts = {
    arabic: root.getPropertyValue("--font-arabic").trim() || "serif",
    latin: root.getPropertyValue("--font-display").trim() || "serif",
  };
  // Canvas doesn't trigger font downloads the way DOM text does — ask first,
  // or the first poster is drawn in a fallback face. allSettled, not all:
  // next/font's generated fallback is `local("Arial")`, whose load() rejects on
  // devices without Arial (Android), and that must not block the poster.
  await Promise.allSettled(
    ["600", "700"].flatMap((weight) => [
      document.fonts.load(`${weight} 40px ${fonts.arabic}`, "سرين"),
      document.fonts.load(`${weight} 40px ${fonts.latin}`, "Mbokk"),
    ]),
  );
  return fonts;
}

function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-mono text-xs text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={option.value === value ? "default" : "outline"}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * "Créer l'affiche" — turns a person's family into a picture to share. All the
 * drawing happens on the phone; the app itself never sends anything, it hands
 * the file to the system share sheet (Architecture Laws).
 */
export function PosterStudio({ personId }: { personId: number }) {
  const t = useTranslations("Poster");
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={<Button variant="outline" size="sm" className="w-fit" />}>
        {t("open")}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[var(--ink)]/70" />
        <Dialog.Popup className="fixed inset-0 z-50 overflow-y-auto bg-background text-foreground">
          <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-xl font-semibold">{t("heading")}</Dialog.Title>
              <Dialog.Close className="p-2 font-mono text-sm" aria-label={t("close")}>
                ✕
              </Dialog.Close>
            </div>
            <PosterEditor personId={personId} />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PosterEditor({ personId }: { personId: number }) {
  const t = useTranslations("Poster");
  const { data, isError } = useQuery({
    queryKey: ["poster", personId],
    queryFn: () => apiFetch<PosterData>(`/api/people/${personId}/poster`),
  });

  if (isError) return <p className="text-sm text-destructive">{t("loadError")}</p>;
  if (!data) return <p className="font-mono text-xs text-muted-foreground">{t("loading")}</p>;
  if (data.children.length === 0 && data.ancestors.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }
  return <PosterControls data={data} />;
}

function PosterControls({ data }: { data: PosterData }) {
  const t = useTranslations("Poster");
  const layouts = useMemo(() => {
    const available: PosterLayout[] = [];
    if (data.children.length > 0) available.push("children");
    if (data.children.some((c) => c.children.length > 0)) available.push("families");
    if (data.ancestors.length > 0) available.push("lineage");
    return available;
  }, [data]);

  const [layout, setLayout] = useState<PosterLayout>(layouts[0]);
  const [filter, setFilter] = useState<PosterFilter>("all");
  const [styleId, setStyleId] = useState<PosterStyleId>("jardin");
  const [script, setScript] = useState<PosterScript>("ar");
  const [customTitle, setCustomTitle] = useState<string | null>(null);
  const [includePrivate, setIncludePrivate] = useState(false);
  const [rendered, setRendered] = useState<RenderedPage[] | null>(null);
  const [failed, setFailed] = useState(false);

  const defaultTitle = t(
    `titles.${script}.${layout === "children" ? filter : layout}`,
  );
  const title = customTitle ?? defaultTitle;
  const privateCount = countPrivate(data);
  const missingArabic = script === "ar" ? countMissingArabic(data) : 0;
  // The subject is always on the poster, so a private one needs explicit consent.
  const blocked = !data.person.is_public && !includePrivate;

  const pages = useMemo(
    () =>
      buildPosterPages(data, {
        layout,
        filter: layout === "lineage" ? "all" : filter,
        script,
        title,
        includePrivate,
        sonOf: t(`sonOf.${script}`),
        daughterOf: t(`daughterOf.${script}`),
      }),
    [data, layout, filter, script, title, includePrivate, t],
  );
  const nobody = pages[0].entries.length === 0;

  // Files are produced ahead of the tap: iOS only opens the share sheet while
  // the tap is still "active", which encoding a large image could outlast.
  useEffect(() => {
    if (blocked || nobody) return;
    let cancelled = false;
    let urls: string[] = [];

    const timer = setTimeout(async () => {
      try {
        const fonts = await loadFonts();
        const style = POSTER_STYLES.find((s) => s.id === styleId) ?? POSTER_STYLES[0];
        const signature = data.person.is_public
          ? `Mbokk · ${window.location.host}/people/${data.person.id}`
          : `Mbokk · ${window.location.host}`;
        const results: RenderedPage[] = [];
        for (const [i, page] of pages.entries()) {
          if (cancelled) return;
          const canvas = document.createElement("canvas");
          renderPoster(canvas, page, style, fonts, signature);
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", 0.92),
          );
          if (!blob) throw new Error("toBlob");
          const suffix = pages.length > 1 ? `-${i + 1}` : "";
          const url = URL.createObjectURL(blob);
          urls.push(url);
          results.push({
            url,
            file: new File([blob], `mbokk-${data.person.id}${suffix}.jpg`, { type: "image/jpeg" }),
          });
        }
        if (cancelled) {
          urls.forEach((url) => URL.revokeObjectURL(url));
          urls = [];
          return;
        }
        setFailed(false);
        setRendered(results);
      } catch (err) {
        console.error("poster render failed", err);
        if (!cancelled) setFailed(true);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [pages, styleId, blocked, nobody, data.person.id, data.person.is_public]);

  const ready = !blocked && !nobody && !failed ? rendered : null;

  const download = () => {
    for (const { url, file } of ready ?? []) {
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
    }
  };

  const share = async () => {
    const files = (ready ?? []).map((page) => page.file);
    if (!navigator.canShare?.({ files })) {
      download();
      return;
    }
    try {
      await navigator.share({ files });
    } catch (err) {
      // Closing the share sheet is not an error.
      if (!(err instanceof DOMException && err.name === "AbortError")) download();
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
      <div className="flex flex-col gap-4">
        {blocked && <p className="text-sm text-muted-foreground">{t("privateSubject")}</p>}
        {!blocked && nobody && <p className="text-sm text-muted-foreground">{t("nobody")}</p>}
        {failed && <p className="text-sm text-destructive">{t("renderError")}</p>}
        {!ready && !blocked && !nobody && !failed && (
          <p className="font-mono text-xs text-muted-foreground">{t("rendering")}</p>
        )}
        {ready?.map((page, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={page.url}
            src={page.url}
            alt={t("alt", { page: i + 1, total: ready.length })}
            className="mx-auto w-full max-w-xl border border-border"
          />
        ))}
      </div>

      <div className="order-first flex flex-col gap-4 md:order-none">
        {layouts.length > 1 && (
          <Choices
            label={t("content")}
            value={layout}
            onChange={setLayout}
            options={layouts.map((value) => ({ value, label: t(`layouts.${value}`) }))}
          />
        )}
        {layout !== "lineage" && (
          <Choices
            label={t("who")}
            value={filter}
            onChange={setFilter}
            options={(["all", "sons", "daughters"] as const).map((value) => ({
              value,
              label: t(`filters.${value}`),
            }))}
          />
        )}
        <Choices
          label={t("style")}
          value={styleId}
          onChange={setStyleId}
          options={POSTER_STYLES.map(({ id }) => ({ value: id, label: t(`styles.${id}`) }))}
        />
        <Choices
          label={t("script")}
          value={script}
          onChange={(value) => {
            setScript(value);
            setCustomTitle(null);
          }}
          options={(["ar", "latin"] as const).map((value) => ({
            value,
            label: t(`scripts.${value}`),
          }))}
        />
        {missingArabic > 0 && (
          <p className="text-xs text-muted-foreground">{t("missingArabic", { count: missingArabic })}</p>
        )}
        <label className="flex flex-col gap-2">
          <span className="font-mono text-xs text-muted-foreground">{t("title")}</span>
          <Input
            dir="auto"
            maxLength={60}
            value={title}
            onChange={(e) => setCustomTitle(e.target.value)}
          />
        </label>
        {privateCount > 0 && (
          <label className="flex items-start gap-2 border border-border p-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={includePrivate}
              onChange={(e) => setIncludePrivate(e.target.checked)}
            />
            <span>
              {t("includePrivate", { count: privateCount })}
              <span className="mt-1 block text-xs text-muted-foreground">{t("privateWarning")}</span>
            </span>
          </label>
        )}
        <div className="flex gap-2">
          <Button type="button" className="flex-1" disabled={!ready} onClick={share}>
            {t("share")}
          </Button>
          <Button type="button" variant="outline" className="flex-1" disabled={!ready} onClick={download}>
            {t("download")}
          </Button>
        </div>
      </div>
    </div>
  );
}
