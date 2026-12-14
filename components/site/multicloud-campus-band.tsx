"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { WebGLStageCanvas } from "@/components/site/webgl-stage-canvas";
import { Button } from "@/components/ui/button";
import {
  CLOUD_TARGET_IDS,
  CLOUD_TARGET_LABELS,
  DEPLOY_VIEW_MODES,
  type CloudTargetId,
  type DeployViewMode,
} from "@/lib/architecture.constants";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { MulticloudCampusScene } from "@/lib/multicloud-campus.scene";

interface PillTabsProps<Id extends string> {
  ids: readonly Id[];
  labels: Record<Id, string>;
  selected: Id;
  onSelect: (id: Id) => void;
  ariaLabel: string;
  /** Prefix of the tab and panel ids, so each tab names the panel it controls. */
  name: string;
  tone: "solid" | "quiet";
}

/** A row of pill tabs with arrow-key, Home and End navigation. */
function PillTabs<Id extends string>({ ids, labels, selected, onSelect, ariaLabel, name, tone }: PillTabsProps<Id>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = ids.indexOf(selected);
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % ids.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + ids.length) % ids.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = ids.length - 1;
    if (next === null) return;
    event.preventDefault();
    onSelect(ids[next]);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={ariaLabel} onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
      {ids.map((id, index) => {
        const active = selected === id;
        return (
          <button
            key={id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            id={`${name}-tab-${id}`}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            aria-controls={`${name}-panel-${id}`}
            onClick={() => onSelect(id)}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-[14.5px] font-semibold transition-colors duration-150 sm:px-4",
              tone === "solid" &&
                (active
                  ? "border border-[var(--color-glow)] bg-[var(--color-glow)] text-[var(--color-abyss)]"
                  : "border border-[var(--color-deep-line)] bg-[var(--color-abyss)] text-[var(--color-on-dark)] hover:bg-[var(--color-deep-raised)]"),
              tone === "quiet" &&
                (active
                  ? "bg-[var(--color-deep-raised)] text-[var(--color-glow)] ring-1 ring-[var(--color-glow)]/60"
                  : "text-[var(--color-on-dark-muted)] hover:text-[var(--color-on-dark)]"),
            )}
          >
            {labels[id]}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Multi-cloud delivery: which cloud to deploy to, and the two things the
 * campus model shows in motion, a zero-downtime rollout and capacity that
 * follows traffic.
 */
export function MulticloudCampusBand() {
  const { t } = useI18n();
  const copy = t.architecture.multicloud;
  const [cloud, setCloud] = useState<CloudTargetId>("gcp");
  const [mode, setMode] = useState<DeployViewMode>("rollout");
  const sceneRef = useRef<MulticloudCampusScene | null>(null);

  const syncScene = useCallback(
    (scene: MulticloudCampusScene) => {
      scene.setCloud(cloud);
      scene.setMode(mode);
    },
    [cloud, mode],
  );
  const holdScene = useCallback((scene: MulticloudCampusScene | null) => {
    sceneRef.current = scene;
  }, []);

  const modeLabels: Record<DeployViewMode, string> = {
    rollout: copy.modes.rollout.label,
    elastic: copy.modes.elastic.label,
  };
  const playMoment = () => {
    if (mode === "rollout") sceneRef.current?.rollback();
    else sceneRef.current?.surge();
  };

  return (
    <div className="border-t border-[var(--color-deep-line)] pt-20 md:pt-24">
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <h3 className="text-[clamp(1.625rem,3.4vw,2.75rem)] leading-[1.16] font-extrabold tracking-[-0.03em] text-[var(--color-on-dark)]">
          {copy.headingLines.map((line, index) => (
            <span key={line} className="block [text-wrap:balance]">
              {index > 0 && <span className="sr-only"> </span>}
              {line}
            </span>
          ))}
        </h3>
        <p className="text-[16px] leading-[1.85] text-[var(--color-on-dark-muted)] md:text-[17px]">{copy.body}</p>
      </div>

      <div className="mt-10 grid gap-6 rounded-[28px] border border-[var(--color-deep-line)] bg-[var(--color-deep)] p-5 md:mt-14 md:p-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_auto] lg:gap-x-10 lg:gap-y-7">
        <div className="min-w-0 lg:self-end">
          <PillTabs
            ids={CLOUD_TARGET_IDS}
            labels={CLOUD_TARGET_LABELS}
            selected={cloud}
            onSelect={setCloud}
            ariaLabel={copy.cloudListAria}
            name="cloud"
            tone="solid"
          />
          <div className="mt-5 grid">
            {CLOUD_TARGET_IDS.map((id) => {
              const active = cloud === id;
              return (
                <p
                  key={id}
                  id={`cloud-panel-${id}`}
                  role="tabpanel"
                  aria-labelledby={`cloud-tab-${id}`}
                  aria-hidden={!active}
                  className={cn(
                    "col-start-1 row-start-1 text-[17px] leading-[1.75] font-medium text-[var(--color-on-dark)] md:text-[19px]",
                    !active && "pointer-events-none invisible select-none",
                  )}
                >
                  {copy.clouds[id]}
                </p>
              );
            })}
          </div>
        </div>

        <div
          role="img"
          aria-label={copy.stageAria}
          className="relative h-[300px] min-w-0 overflow-hidden rounded-[22px] bg-[var(--color-abyss)] sm:h-[380px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto lg:min-h-[440px]"
        >
          <WebGLStageCanvas scene="campus" onSync={syncScene} onReady={holdScene} />
        </div>

        <div className="flex min-w-0 flex-col border-t border-[var(--color-deep-line)] pt-6 lg:self-start">
          <PillTabs
            ids={DEPLOY_VIEW_MODES}
            labels={modeLabels}
            selected={mode}
            onSelect={setMode}
            ariaLabel={copy.modeListAria}
            name="deploy"
            tone="quiet"
          />
          <div className="mt-4 grid">
            {DEPLOY_VIEW_MODES.map((id) => {
              const active = mode === id;
              return (
                <p
                  key={id}
                  id={`deploy-panel-${id}`}
                  role="tabpanel"
                  aria-labelledby={`deploy-tab-${id}`}
                  aria-hidden={!active}
                  className={cn(
                    "col-start-1 row-start-1 text-[15.5px] leading-[1.8] text-[var(--color-on-dark-muted)] md:text-[16px]",
                    !active && "pointer-events-none invisible select-none",
                  )}
                >
                  {copy.modes[id].detail}
                </p>
              );
            })}
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" variant="outlineInverse" size="sm" onClick={playMoment} className="h-11 px-5 text-[14px]">
              {copy.modes[mode].action}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
