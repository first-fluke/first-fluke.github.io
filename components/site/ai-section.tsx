import Image from "next/image";
import { LinkButton } from "@/components/ui/button";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Dictionary, Locale } from "@/lib/i18n/i18n.types";
import { AiCarousel } from "./ai-carousel";
import { AiSlideVisual } from "./ai-slide-visual";
import styles from "./ai-section.module.css";

type ResultProps = { copy: Dictionary["ai"] };

function SignalMap({ copy }: ResultProps) {
  return (
    <AiSlideVisual className={styles.signalMap}>
      {/* The default slide, so it loads with the page instead of when the section scrolls into view. */}
      <Image src="/images/ai/signal-building.webp" width={1600} height={1200} alt={copy.signalAlt} loading="eager" />
      <div className={`${styles.pin} ${styles.strong}`}><span>{copy.strongSignal}</span></div>
      <div className={`${styles.pin} ${styles.weak}`}><span>{copy.deadZone}</span></div>
      <div className={`${styles.pin} ${styles.drone}`}><span>{copy.dronePath}</span></div>
    </AiSlideVisual>
  );
}

const views = ["abdomen", "4ch", "lvot", "rvot", "3vt"];

function HeartViews({ copy }: ResultProps) {
  return (
    <div className="mx-auto max-w-[612px] space-y-6">
      {[copy.standard, copy.attention].map((label, row) => (
        <div key={label}>
          <p className="mb-3 font-medium">{label}</p>
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            {views.map((view) => (
              <Image key={view} width={row ? 116 : 118} height={row ? 116 : 118} className="aspect-square w-full rounded-md"
                src={`/images/ai/fetal-${view}${row ? "-focus" : ""}.jpg`}
                alt={`${label} · ${view.toUpperCase()}`} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function PipeDefect({ copy }: ResultProps) {
  return (
    <AiSlideVisual className={`${styles.photo} ${styles.pipe}`}>
      <Image src="/images/ai/sewer.jpg" width={640} height={480} alt={copy.pipe} />
      <svg viewBox="0 0 640 480" aria-hidden="true">
        <defs>
          <filter id="sewer-defect" colorInterpolationFilters="sRGB">
            <feFlood floodColor="var(--color-accent)" floodOpacity=".42" />
            <feComposite in2="SourceAlpha" operator="in" result="tint" />
            <feMorphology in="SourceAlpha" operator="erode" radius="4" result="interior" />
            <feComposite in="SourceAlpha" in2="interior" operator="out" result="edge" />
            <feFlood floodColor="var(--color-glow)" />
            <feComposite in2="edge" operator="in" />
            <feComposite in2="tint" operator="over" />
          </filter>
        </defs>
        <image href="/images/ai/sewer-mask-0.png" x="117" y="17" width="289" height="287" filter="url(#sewer-defect)" />
        <rect x="117" y="17" width="289" height="287" stroke="var(--color-glow)" />
      </svg>
      <span className={styles.joint}>{copy.joint} 97.4%</span>
    </AiSlideVisual>
  );
}

// Each label attaches to a corner or side of its box in the original 640px frame.
const detections = [
  ["helmet", "95.4%", 151.7, 167.4, 90.4, 90.6, "aboveRight"],
  ["helmet", "94.7%", 361.6, 80.8, 94.3, 80.3, "aboveRight"],
  ["noVest", "95.1%", 141.4, 285.9, 128.8, 251.7, "belowLeft"],
  ["noVest", "96.5%", 328.4, 235.7, 127.1, 321.1, "belowRight"],
  ["noMask", "89.9%", 190.8, 272.3, 31, 24.4, "left"],
  ["noMask", "88.8%", 409.9, 196.6, 34.1, 34.9, "right"],
] as const;

function SafetyGear({ copy }: ResultProps) {
  return (
    <AiSlideVisual className={`${styles.photo} ${styles.gear} mx-auto max-w-[480px]`}>
      <Image src="/images/ai/ppe.jpg" width={640} height={640} alt={copy.safety} />
      {detections.map(([key, score, x, y, width, height, position]) => (
        <div key={key + score} className={styles.box} data-kind={key}
          style={{ left: `${x / 6.4}%`, top: `${y / 6.4}%`, width: `${width / 6.4}%`, height: `${height / 6.4}%` }}>
          <span className={styles[position]}>{copy[key]} {key === "noMask" && <br />}{score}</span>
        </div>
      ))}
    </AiSlideVisual>
  );
}

export function AiSection({ locale }: { locale: Locale }) {
  const { ai } = DICTIONARIES[locale];
  const models = [
    {
      task: ai.predictionTab, tab: ai.signalTab, title: ai.signal, detail: ai.signalDetail, Result: SignalMap,
      metrics: [[ai.predictionGain, "64.9%", "RSRP R² 0.770"], [ai.mappedFloors, ai.floorCount]],
    },
    {
      task: ai.detectionTab, tab: ai.pipeTab, title: ai.pipe, detail: ai.pipeDetail, Result: PipeDefect,
      metrics: [[ai.accuracy, "93.1%", "Box mAP50"], [ai.speed, ai.duration]],
      caption: ai.grade,
    },
    {
      task: ai.detectionTab, tab: ai.safetyTab, title: ai.safety, detail: ai.safetyDetail, Result: SafetyGear,
      metrics: [[ai.alerts, "100%", "AP 1.000"], [ai.detection, "88.1%", "mAP@0.5 0.881"]],
      caption: ai.throughput,
    },
    {
      task: ai.classificationTab, tab: ai.heartTab, title: ai.heart, detail: ai.heartDetail, Result: HeartViews,
      metrics: [[ai.recall, "90%"], ["AUC", "0.917"]],
    },
  ];

  return (
    <section id="ai" aria-labelledby="ai-heading" className="on-dark bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40">
      <div className="wrap">
        <h2 id="ai-heading" className="display-2">{ai.heading}</h2>
        <p className="mt-5 mb-12 text-lg leading-relaxed md:text-2xl">{ai.intro}</p>
        <AiCarousel cases={models.map(({ task, tab }) => ({ task, tab }))} previous={ai.previous} next={ai.next}>
          {models.map(({ title, detail, Result, metrics, caption }) => (
            <article key={title} className="grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:items-start lg:gap-16 lg:h-[33rem]">
              <div>
                <h3 className="text-[1.5rem] leading-snug font-bold tracking-tight text-balance md:text-[2rem]">{title}</h3>
                <p className="mt-5 text-[var(--color-on-dark-muted)] leading-[1.8] md:text-[17px]">{detail}</p>
                <dl data-form-actions className="mt-8 flex gap-8 md:gap-14">
                  {metrics.map(([label, value, metric]) => (
                    <div key={label}>
                      <dt className="text-sm md:text-base">{label}</dt>
                      <dd className="mt-2">
                        <span className="block text-[2.1rem] leading-none font-extrabold tracking-[-0.04em] text-[var(--color-glow)] tabular-nums md:text-5xl">{value}</span>
                        {metric && <span className="mt-2 block text-sm text-[var(--color-on-dark-muted)]">{metric}</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <figure data-form-actions className={`mx-auto w-full max-w-[632px] ${styles.media}`}>
                <div className={styles.stage}>
                  <Result copy={ai} />
                </div>
                {caption && <figcaption className="mt-4 text-center text-sm leading-relaxed text-[var(--color-on-dark-muted)] md:text-base">{caption}</figcaption>}
              </figure>
            </article>
          ))}
        </AiCarousel>
        <div className="mt-9 flex justify-end" data-form-actions>
          <LinkButton href="#contact" variant="inverse" size="lg">
            {ai.cta}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
