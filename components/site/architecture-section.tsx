"use client";

import { useCallback, useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { FingerprintIcon } from "@phosphor-icons/react/dist/csr/Fingerprint";
import { KeyIcon } from "@phosphor-icons/react/dist/csr/Key";
import { LockIcon } from "@phosphor-icons/react/dist/csr/Lock";
import { PulseIcon } from "@phosphor-icons/react/dist/csr/Pulse";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/csr/ShieldCheck";
import { WallIcon } from "@phosphor-icons/react/dist/csr/Wall";
import { WebGLStageCanvas } from "@/components/site/webgl-stage-canvas";
import { Button, LinkButton } from "@/components/ui/button";
import {
  ARCHITECTURE_LAYER_IDS,
  ARCHITECTURE_LAYER_TECH,
  CLOUD_TARGET_IDS,
  CLOUD_TARGET_SPECS,
  FULLSTACK_STARTER_URL,
  SECURITY_PILLAR_IDS,
  SECURITY_PILLAR_TECH,
  type CloudTargetId,
  type DeployViewMode,
  type SecurityPillarId,
} from "@/lib/architecture.constants";
import type { ArchitectureTopologyScene } from "@/lib/architecture-topology.scene";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { MulticloudDeployScene } from "@/lib/multicloud-deploy.scene";
import type { SecurityDefenseScene } from "@/lib/security-defense.scene";
import type { WebGLStageOptions } from "@/lib/webgl-stage.types";

type SecurityIconComponent = ComponentType<{
  size?: number;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  className?: string;
  "aria-hidden"?: boolean;
}>;

const SECURITY_ICONS: Record<SecurityPillarId, SecurityIconComponent> = {
  https: LockIcon,
  waf: ShieldCheckIcon,
  firewall: WallIcon,
  access: FingerprintIcon,
  authorization: KeyIcon,
  observability: PulseIcon,
};

const loadTopologyScene = async (
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): Promise<ArchitectureTopologyScene> => {
  const { createArchitectureTopologyScene } = await import("@/lib/architecture-topology.scene");
  return createArchitectureTopologyScene(canvas, options);
};

const loadMulticloudScene = async (
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): Promise<MulticloudDeployScene> => {
  const { createMulticloudDeployScene } = await import("@/lib/multicloud-deploy.scene");
  return createMulticloudDeployScene(canvas, options);
};

const loadSecurityScene = async (
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): Promise<SecurityDefenseScene> => {
  const { createSecurityDefenseScene } = await import("@/lib/security-defense.scene");
  return createSecurityDefenseScene(canvas, options);
};

/**
 * Flagship Architecture, Multi-Cloud & Security section on Abyss ground.
 * Composes three lazy-loaded Three.js 3D scenes with semantic HTML specs:
 * 1. Layered fullstack-starter topology (5 interactive planes)
 * 2. Multi-cloud zero-downtime rollout & cost-elastic scaler (AWS/GCP/Azure/OCI/VM)
 * 3. Six-layer concentric defense-in-depth security shield & perimeter ledger
 */
export function ArchitectureSection() {
  const { t } = useI18n();
  const copy = t.architecture;

  const [activeLayer, setActiveLayer] = useState(0);
  const [selectedCloud, setSelectedCloud] = useState<CloudTargetId>("gcp");
  const [deployMode, setDeployMode] = useState<DeployViewMode>("rollout");
  const [rolloutPulse, setRolloutPulse] = useState(0);
  const [activePillar, setActivePillar] = useState(0);
  const cloudTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const syncTopology = useCallback(
    (scene: ArchitectureTopologyScene) => {
      scene.setActiveLayer(activeLayer);
    },
    [activeLayer],
  );

  const syncMulticloud = useCallback(
    (scene: MulticloudDeployScene) => {
      scene.setCloud(selectedCloud);
      scene.setMode(deployMode);
      scene.setRolloutPulse(rolloutPulse);
    },
    [selectedCloud, deployMode, rolloutPulse],
  );

  const syncSecurity = useCallback(
    (scene: SecurityDefenseScene) => {
      scene.setActivePillar(activePillar);
    },
    [activePillar],
  );

  const onCloudKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = CLOUD_TARGET_IDS.indexOf(selectedCloud);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % CLOUD_TARGET_IDS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + CLOUD_TARGET_IDS.length) % CLOUD_TARGET_IDS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = CLOUD_TARGET_IDS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setSelectedCloud(CLOUD_TARGET_IDS[nextIndex]);
    cloudTabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="architecture"
      aria-labelledby="architecture-heading"
      className="on-dark relative overflow-x-clip bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40"
    >
      <div className="wrap flex flex-col gap-24 md:gap-32">
        {/* Band 1: fullstack-starter & 3D Layered Topology (7fr 3D / 5fr HTML inspector) */}
        <div>
          <div className="grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
            <h2 id="architecture-heading" className="display-2 text-[var(--color-on-dark)]">
              {copy.heading}
            </h2>
            <div>
              <p className="text-[16px] leading-[1.85] text-[var(--color-on-dark-muted)] md:text-[17px]">
                {copy.introLead}
                <strong className="font-mono font-semibold text-[var(--color-glow)]">
                  {copy.introStrong}
                </strong>
                {copy.introTail}
              </p>
              <div className="mt-7 flex justify-end" data-form-actions>
                <LinkButton
                  href={FULLSTACK_STARTER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="inverse"
                >
                  {copy.ctaRepo}
                  <ArrowUpRightIcon size={17} weight="bold" aria-hidden />
                </LinkButton>
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-[7fr_5fr] lg:items-stretch">
            <div
              role="img"
              aria-label={copy.topology.stageAria}
              className="relative h-[320px] min-w-0 overflow-hidden rounded-[28px] border border-[var(--color-deep-line)] bg-[radial-gradient(circle_at_50%_42%,_#0f3528_0%,_#071e16_58%,_#04140f_100%)] sm:h-[380px] lg:h-auto lg:min-h-[500px]"
            >
              <WebGLStageCanvas loadScene={loadTopologyScene} onSync={syncTopology} />
            </div>

            <ol
              aria-label={copy.topology.tabListAria}
              className="flex min-w-0 flex-col divide-y divide-[var(--color-deep-line)] overflow-hidden rounded-[28px] border border-[var(--color-deep-line)] bg-[var(--color-deep)]"
            >
              {ARCHITECTURE_LAYER_IDS.map((layerId, index) => {
                const layer = copy.topology.layers[layerId];
                const tech = ARCHITECTURE_LAYER_TECH[layerId];
                const selected = activeLayer === index;
                return (
                  <li key={layerId} className="flex flex-1">
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setActiveLayer(index)}
                      onMouseEnter={() => setActiveLayer(index)}
                      className={cn(
                        "flex min-h-11 w-full flex-col justify-center gap-2 px-5 py-4 text-left transition-colors duration-200 md:px-6 md:py-5",
                        selected
                          ? "bg-[var(--color-deep-raised)] text-[var(--color-on-dark)]"
                          : "bg-transparent text-[var(--color-on-dark-muted)] hover:bg-[var(--color-deep-raised)]/60 hover:text-[var(--color-on-dark)]",
                      )}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span
                          className={cn(
                            "text-[16px] leading-snug font-bold tracking-[-0.01em] md:text-[17px]",
                            selected ? "text-[var(--color-glow)]" : "text-[var(--color-on-dark)]",
                          )}
                        >
                          {layer.title}
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full transition-colors duration-200",
                            selected ? "bg-[var(--color-glow)]" : "bg-[var(--color-deep-line)]",
                          )}
                        />
                      </span>
                      <span className="text-[14.5px] leading-[1.7] text-[var(--color-on-dark-muted)]">
                        {layer.summary}
                      </span>
                      <span className="font-mono text-[12px] leading-relaxed text-[var(--color-on-dark)]/80">
                        {tech.join(" · ")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Band 2: Multi-Cloud Zero-Downtime & Minimal-Cost Design (5fr HTML specs / 7fr 3D switcher) */}
        <div className="border-t border-[var(--color-deep-line)] pt-20 md:pt-24">
          <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
            <h3 className="text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.16] font-extrabold tracking-[-0.03em] text-[var(--color-on-dark)]">
              {copy.multicloud.heading}
            </h3>
            <p className="text-[16px] leading-[1.85] text-[var(--color-on-dark-muted)] md:text-[17px]">
              {copy.multicloud.body}
            </p>
          </div>

          <div className="mt-10 rounded-[28px] border border-[var(--color-deep-line)] bg-[var(--color-deep)] p-5 md:mt-14 md:p-8">
            <div className="flex flex-col gap-4 border-b border-[var(--color-deep-line)] pb-5 xl:flex-row xl:items-center xl:justify-between">
              <div
                role="tablist"
                aria-label={copy.multicloud.cloudListAria}
                onKeyDown={onCloudKeyDown}
                className="flex flex-wrap gap-2"
              >
                {CLOUD_TARGET_IDS.map((cloudId, index) => {
                  const selected = selectedCloud === cloudId;
                  return (
                    <button
                      key={cloudId}
                      ref={(node) => {
                        cloudTabRefs.current[index] = node;
                      }}
                      id={`cloud-tab-${cloudId}`}
                      type="button"
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      aria-controls={`cloud-panel-${cloudId}`}
                      onClick={() => setSelectedCloud(cloudId)}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-semibold transition-colors duration-150",
                        selected
                          ? "bg-[var(--color-glow)] text-[var(--color-abyss)]"
                          : "border border-[var(--color-deep-line)] bg-[var(--color-abyss)] text-[var(--color-on-dark)] hover:bg-[var(--color-deep-raised)]",
                      )}
                    >
                      {CLOUD_TARGET_SPECS[cloudId].label}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label={copy.multicloud.modeGroupAria}
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  aria-pressed={deployMode === "rollout"}
                  onClick={() => setDeployMode("rollout")}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-4 text-[13.5px] font-semibold transition-colors duration-150",
                    deployMode === "rollout"
                      ? "bg-[var(--color-deep-raised)] text-[var(--color-glow)] ring-1 ring-[var(--color-glow)]/60"
                      : "text-[var(--color-on-dark-muted)] hover:text-[var(--color-on-dark)]",
                  )}
                >
                  {copy.multicloud.modeRollout}
                </button>
                <button
                  type="button"
                  aria-pressed={deployMode === "elastic"}
                  onClick={() => setDeployMode("elastic")}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-4 text-[13.5px] font-semibold transition-colors duration-150",
                    deployMode === "elastic"
                      ? "bg-[var(--color-deep-raised)] text-[var(--color-glow)] ring-1 ring-[var(--color-glow)]/60"
                      : "text-[var(--color-on-dark-muted)] hover:text-[var(--color-on-dark)]",
                  )}
                >
                  {copy.multicloud.modeElastic}
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-[5fr_7fr] lg:items-stretch">
              <div className="flex min-w-0 flex-col justify-between gap-6">
                {CLOUD_TARGET_IDS.map((cloudId) => {
                  const spec = CLOUD_TARGET_SPECS[cloudId];
                  return (
                    <div
                      key={cloudId}
                      id={`cloud-panel-${cloudId}`}
                      role="tabpanel"
                      aria-labelledby={`cloud-tab-${cloudId}`}
                      hidden={selectedCloud !== cloudId}
                    >
                      <h4 className="text-2xl font-extrabold tracking-[-0.02em] text-[var(--color-glow)] md:text-[26px]">
                        {spec.label}
                      </h4>
                      <p className="mt-3 text-[15.5px] leading-[1.8] text-[var(--color-on-dark)]">
                        {copy.multicloud.clouds[cloudId]}
                      </p>

                      <dl className="mt-6 flex flex-col border-t border-[var(--color-deep-line)]">
                        <div className="flex flex-col gap-1 border-b border-[var(--color-deep-line)] py-3.5">
                          <dt className="text-[13px] font-semibold text-[var(--color-on-dark-muted)]">
                            {copy.multicloud.specLabels.compute}
                          </dt>
                          <dd className="font-mono text-[13.5px] font-medium text-[var(--color-on-dark)]">
                            {spec.compute}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-1 border-b border-[var(--color-deep-line)] py-3.5">
                          <dt className="text-[13px] font-semibold text-[var(--color-on-dark-muted)]">
                            {copy.multicloud.specLabels.dataQueue}
                          </dt>
                          <dd className="font-mono text-[13.5px] font-medium text-[var(--color-on-dark)]">
                            {spec.dataQueue}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-1 border-b border-[var(--color-deep-line)] py-3.5">
                          <dt className="text-[13px] font-semibold text-[var(--color-on-dark-muted)]">
                            {copy.multicloud.specLabels.edgeSecurity}
                          </dt>
                          <dd className="font-mono text-[13.5px] font-medium text-[var(--color-on-dark)]">
                            {spec.edgeSecurity}
                          </dd>
                        </div>
                        <div className="flex flex-col gap-1 border-b border-[var(--color-deep-line)] py-3.5">
                          <dt className="text-[13px] font-semibold text-[var(--color-on-dark-muted)]">
                            {copy.multicloud.specLabels.cicd}
                          </dt>
                          <dd className="font-mono text-[13.5px] font-medium text-[var(--color-on-dark)]">
                            {spec.cicd}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  );
                })}

                <div className="pt-1">
                  <p className="text-[14.5px] leading-[1.75] text-[var(--color-on-dark-muted)]">
                    {deployMode === "rollout"
                      ? copy.multicloud.modeCaptionRollout
                      : copy.multicloud.modeCaptionElastic}
                  </p>
                  {deployMode === "rollout" && (
                    <div className="mt-4 flex justify-end">
                      <Button
                        type="button"
                        variant="outlineInverse"
                        size="sm"
                        onClick={() => setRolloutPulse((count) => count + 1)}
                        className="h-11 px-4 text-[13.5px]"
                      >
                        {copy.multicloud.replayRollout}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div
                role="img"
                aria-label={copy.multicloud.stageAria}
                className="relative h-[300px] min-w-0 overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_50%_46%,_#0f3528_0%,_#061c14_58%,_#04140f_100%)] sm:h-[360px] lg:h-auto lg:min-h-[460px]"
              >
                <WebGLStageCanvas loadScene={loadMulticloudScene} onSync={syncMulticloud} />
              </div>
            </div>
          </div>
        </div>

        {/* Band 3: Six-Pillar Security (5fr 3D Concentric Shield / 7fr Defense Ledger — no 6-box grid) */}
        <div className="border-t border-[var(--color-deep-line)] pt-20 md:pt-24">
          <h3 className="max-w-3xl text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.16] font-extrabold tracking-[-0.03em] text-[var(--color-on-dark)]">
            {copy.security.heading}
          </h3>

          <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-12">
            <div
              role="img"
              aria-label={copy.security.stageAria}
              className="relative h-[300px] min-w-0 overflow-hidden rounded-[28px] border border-[var(--color-deep-line)] bg-[radial-gradient(circle_at_50%_50%,_#103b2c_0%,_#061c14_56%,_#04140f_100%)] sm:h-[360px] lg:sticky lg:top-28 lg:h-[480px]"
            >
              <WebGLStageCanvas loadScene={loadSecurityScene} onSync={syncSecurity} />
            </div>

            <div className="min-w-0">
              <ol
                aria-label={copy.security.listAria}
                className="flex flex-col border-t border-[var(--color-deep-line)]"
              >
                {SECURITY_PILLAR_IDS.map((pillarId, index) => {
                  const pillar = copy.security.pillars[pillarId];
                  const Icon = SECURITY_ICONS[pillarId];
                  const selected = activePillar === index;
                  return (
                    <li
                      key={pillarId}
                      className="border-b border-[var(--color-deep-line)]"
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActivePillar(index)}
                        onMouseEnter={() => setActivePillar(index)}
                        className={cn(
                          "grid w-full gap-3 px-4 py-5 text-left transition-colors duration-200 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-start sm:gap-6 md:px-5 md:py-6",
                          selected
                            ? "bg-[var(--color-deep-raised)]"
                            : "bg-transparent hover:bg-[var(--color-deep)]",
                        )}
                      >
                        <span className="flex min-h-7 items-center gap-3">
                          <Icon
                            size={20}
                            weight={selected ? "fill" : "regular"}
                            aria-hidden
                            className={cn(
                              "shrink-0 transition-colors duration-200",
                              selected
                                ? "text-[var(--color-glow)]"
                                : "text-[var(--color-on-dark-muted)]",
                            )}
                          />
                          <span
                            className={cn(
                              "text-[17px] leading-snug font-bold tracking-[-0.01em] md:text-[18px]",
                              selected ? "text-[var(--color-glow)]" : "text-[var(--color-on-dark)]",
                            )}
                          >
                            {pillar.title}
                          </span>
                        </span>
                        <span className="flex min-w-0 flex-col gap-2">
                          <span className="text-[15.5px] leading-[1.75] text-[var(--color-on-dark)]">
                            {pillar.detail}
                          </span>
                          <span className="font-mono text-[12px] leading-relaxed text-[var(--color-on-dark-muted)]">
                            {SECURITY_PILLAR_TECH[pillarId]}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-10 flex justify-end" data-form-actions>
                <LinkButton href="#contact" variant="inverse" size="lg">
                  {copy.closingCta}
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
