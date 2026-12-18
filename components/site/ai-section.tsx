import { LinkButton } from "@/components/ui/button";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Dictionary, Locale } from "@/lib/i18n/i18n.types";
import styles from "./ai-section.module.css";

type DiagramProps = { copy: Dictionary["ai"] };

const views = [
  ["Abdomen", "M-31 66Q-27 36 1 40T32 69Q27 87 0 87T-31 66ZM-10 60q8-14 16 0t-16 0M15 71h4"],
  ["4CH", "M0 41C-44 36-38 90-4 88C32 96 46 43 0 41ZM0 41L-4 88M-29 61Q-4 75 28 65"],
  ["LVOT", "M-7 37C-49 65-15 103 10 80S4 51 21 40M0 41Q-24 80-3 79C13 74-8 51 11 35"],
  ["RVOT", "M-27 75Q-33 49-3 58T22 43M-24 84Q-5 87 5 77T29 55M-9 54Q-13 37 2 40T9 57"],
  ["3VT", "M-30 73Q-12 68 0 45Q13 67 29 68M-23 80L0 58L23 79M13 46a6 6 0 1 0 12 1a6 6 0 1 0-12-1"],
];

function HeartViews({ copy }: DiagramProps) {
  return (
    <svg viewBox="0 0 560 290" role="img" aria-label={views.map(([name]) => name).join(", ") + " → " + copy.encoder}>
      <defs>
        <radialGradient id="scan" cx=".5" cy="0" r="1">
          <stop stopColor="var(--color-on-dark-muted)" />
          <stop offset="1" stopColor="var(--color-deep)" />
        </radialGradient>
      </defs>
      {views.map(([name, outline], i) => (
        <g key={name} transform={`translate(${60 + i * 110} 0)`}>
          <path d="M-6 16Q0 12 6 16L49 88Q0 119-49 88Z" fill="url(#scan)" stroke="var(--color-on-dark-muted)" />
          <path d={outline} stroke="var(--color-on-dark)" strokeWidth="3" fill="var(--color-deep)" />
          <text y="133" textAnchor="middle" fontSize="21" fill="var(--color-on-dark)">{name}</text>
          <path className={styles.trace} pathLength="1" d={`M0 149V159C0 195 ${(2-i)*64} 165 ${(2-i)*64} 212`}
            stroke="currentColor" strokeWidth="2" fill="none" />
        </g>
      ))}
      {[0, 6, 12].map(y => (
        <rect key={y} x={132-y} y={208+y} width={296+y*2} height="53" rx="9" fill="var(--color-deep)" stroke="currentColor" />
      ))}
      <text x="280" y="255" textAnchor="middle" fontSize="25" fontWeight="600" fill="currentColor">{copy.encoder}</text>
    </svg>
  );
}

function PipeDefect({ copy }: DiagramProps) {
  return (
    <svg viewBox="0 0 560 310" aria-hidden="true">
      <defs>
        <radialGradient id="tunnel" cx=".38" cy=".5" r=".63">
          <stop offset=".12" stopColor="var(--color-abyss)" />
          <stop offset=".6" stopColor="var(--color-deep-raised)" />
          <stop offset="1" stopColor="var(--color-abyss)" />
        </radialGradient>
        <clipPath id="pipe-frame"><rect width="560" height="310" rx="24" /></clipPath>
        <pattern id="mask-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <path d="M0 0V7" stroke="currentColor" strokeWidth="3" />
        </pattern>
      </defs>
      <g clipPath="url(#pipe-frame)">
        <rect width="560" height="310" fill="url(#tunnel)" />
        <g fill="none" stroke="var(--color-on-dark-muted)" strokeOpacity=".42">
          {[36, 48, 67, 97, 144, 218, 336].map(r => (
            <circle key={r} cx={198+r*.19} cy="155" r={r} strokeWidth={r/75} />
          ))}
          <path d="M0 0L175 135M0 310L175 175M560 22L239 143M560 288L239 167M280 0L221 122M280 310L221 188" />
        </g>
        <path d="M370 80L400 99L404 120L429 127L414 148L433 183L404 187L383 227L371 199L348 182L357 158L330 130L365 129Z"
          fill="url(#mask-hatch)" stroke="currentColor" strokeWidth="3" />
        <g stroke="currentColor" fill="none" strokeWidth="2">
          <rect className={styles.trace} pathLength="1" x="318" y="69" width="127" height="170" />
          <path d="M318 69H203L178 44H38M386 169L309 270H38" />
        </g>
        <circle cx="386" cy="169" r="5" fill="currentColor" />
        <g fontSize="23" fill="var(--color-on-dark)">
          <text x="38" y="36">{copy.box}</text>
          <text x="38" y="261">{copy.mask}</text>
        </g>
      </g>
    </svg>
  );
}

function SafetyGear({ copy }: DiagramProps) {
  return (
    <svg viewBox="0 0 560 334" aria-hidden="true">
      <g stroke="var(--color-on-dark-muted)" strokeWidth="2.5" strokeLinejoin="round" fill="var(--color-deep)">
        <path d="M162 143L158 186L75 223Q54 234 42 324H348Q336 234 315 223L232 186L228 143" />
        <path d="M140 90Q121 88 137 127L145 132Q151 168 195 181Q239 168 245 132L253 117Q262 88 250 90V68H140Z" />
        <path d="M155 102L178 105M212 105L235 102M142 108L158 129M248 108L232 129" fill="none" />
        <path d="M156 126L195 112L234 126L226 161L195 176L164 161Z" fill="var(--color-primary)" />
        <path d="M167 135Q195 145 223 135M168 147Q195 157 222 147" fill="none" />
        <path d="M132 78Q136 22 195 22T258 78L271 84V92H119V84Z" fill="var(--color-primary)" />
        <path d="M119 84H271M175 66L180 18H210L215 66M160 65L157 41M230 65L233 41" fill="none" />
        <path d="M88 324L93 215L151 188L195 271L239 188L297 215L302 324Z" fill="var(--color-primary)" />
        <path d="M123 205L134 271M267 205L256 271M90 279H300M90 308H300" strokeWidth="13" />
        <path d="M195 271V324" stroke="var(--color-abyss)" strokeWidth="6" />
      </g>
      {([
        [111, 10, 168, 88, copy.helmet],
        [149, 108, 92, 73, copy.face],
        [80, 186, 230, 141, copy.vest],
      ] as const).map(([x, y, width, height, label]) => (
        <g key={label}>
          <rect className={styles.trace} pathLength="1" x={x} y={y} width={width} height={height} stroke="currentColor" strokeWidth="2" fill="none" />
          <path d={`M${x+width} ${y+height/2}H367`} stroke="currentColor" />
          <circle cx="367" cy={y+height/2} r="4" fill="currentColor" />
          <text x="384" y={y+height/2+8} fill="currentColor" fontSize="25">{label}</text>
        </g>
      ))}
    </svg>
  );
}

export function AiSection({ locale }: { locale: Locale }) {
  const { ai } = DICTIONARIES[locale];
  const models = [
    {
      title: ai.heart, detail: ai.heartDetail, Diagram: HeartViews,
      metrics: [[ai.recall, "0.90"], ["AUC", "0.917"]],
    },
    {
      title: ai.pipe, detail: ai.pipeDetail, Diagram: PipeDefect,
      metrics: [[ai.accuracy, "93.1%", "Box mAP50 0.931"], [ai.speed, ai.duration]],
      caption: ai.grade,
    },
    {
      title: ai.safety, detail: ai.safetyDetail, Diagram: SafetyGear,
      metrics: [[ai.alerts + " AP", "1.000", "AUROC 0.999"], [ai.detection, "0.881", "mAP@0.5"]],
      caption: ai.throughput,
    },
  ];

  return (
    <section id="ai" aria-labelledby="ai-heading" className="on-dark bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40">
      <div className="wrap">
        <h2 id="ai-heading" className="display-2">{ai.heading}</h2>
        <p className="mt-5 mb-12 text-lg leading-relaxed md:text-2xl">{ai.intro}</p>
        {models.map(({ title, detail, Diagram, metrics, caption }) => (
          <article key={title} className="grid items-center gap-10 border-t border-[var(--color-deep-line)] py-14 last-of-type:pb-0 lg:grid-cols-[5fr_7fr] lg:gap-20 lg:py-20">
            <div>
              <h3 className="text-[1.5rem] leading-snug font-bold tracking-tight text-balance md:text-[2rem]">{title}</h3>
              <p className="mt-5 text-[var(--color-on-dark-muted)] leading-[1.8] md:text-[17px]">{detail}</p>
              <dl className="mt-8 flex gap-8 md:gap-14">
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
            <figure className="mx-auto w-full max-w-[560px] text-[var(--color-glow)]">
              <Diagram copy={ai} />
              {caption && <figcaption className="mt-4 text-center text-sm leading-relaxed text-[var(--color-on-dark-muted)] md:text-base">{caption}</figcaption>}
            </figure>
          </article>
        ))}
        <div className="mt-9 flex justify-end" data-form-actions>
          <LinkButton href="#contact" variant="inverse" size="lg">
            {ai.cta}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
