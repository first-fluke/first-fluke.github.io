"use client";

import Image from "next/image";
import { TEAM } from "@/lib/team";
import { useI18n } from "@/lib/i18n/use-i18n";

function LinkedInIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

export function TeamSection() {
  const { t } = useI18n();

  return (
    <section id="team" aria-labelledby="team-heading" className="bg-[var(--color-bg-soft)] py-28 md:py-40">
      <div className="wrap">
        <p className="eyebrow text-[var(--color-primary)]">Team</p>
        <div className="mt-3 grid gap-5 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h2 id="team-heading" className="display-2 text-[var(--color-primary)]">
            {t.team.heading}
          </h2>
          <p className="text-[16px] leading-relaxed text-[var(--color-fg-muted)] md:text-lg">{t.team.subtitle}</p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2">
          {TEAM.map((member) => {
            const copy = t.team.members[member.id];
            if (!copy) return null;
            return (
              <li key={member.id} className="flex flex-col gap-6 rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-start md:p-8">
                <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] ring-1 ring-black/5 md:h-32 md:w-32">
                  <Image src={member.imageSrc} alt={copy.name} fill unoptimized sizes="128px" className="object-cover" />
                </span>
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="text-2xl font-extrabold tracking-[-0.01em] text-[var(--color-primary)]">{copy.name}</h3>
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.team.linkedinAria.replace("{name}", copy.name)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#0a66c2] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#0a66c2]/8"
                    >
                      <LinkedInIcon />
                    </a>
                  </div>
                  <p className="text-[14px] font-semibold text-[var(--color-primary)]/80">{copy.role}</p>
                  <p className="text-[15px] leading-[1.8] break-keep text-[var(--color-fg-muted)] [&:lang(ja)]:break-normal">{copy.bio}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
