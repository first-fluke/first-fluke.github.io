"use client";

import Image from "next/image";
import { BorderGlow } from "@/components/bits/border-glow";
import { TEAM } from "@/lib/team";
import { useI18n } from "@/lib/i18n/use-i18n";

function LinkedInIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.22.79 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/** One look for every profile link beside a member's name. */
const PROFILE_LINK_CLASS =
  "inline-flex h-11 w-11 items-center justify-center rounded-full text-[#0a66c2] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#0a66c2]/8";

export function TeamSection() {
  const { t } = useI18n();

  return (
    <section id="team" aria-labelledby="team-heading" className="overflow-x-clip bg-[var(--color-bg-soft)] py-28 md:py-40">
      <div className="wrap">
        <h2 id="team-heading" className="display-2 text-[var(--color-primary)]">
          {t.team.heading}
        </h2>

        <ul className="mt-12 grid grid-cols-1 gap-5 md:mt-16 md:grid-cols-2">
          {TEAM.map((member, index) => {
            const copy = t.team.members[member.id];
            if (!copy) return null;
            return (
              <li key={member.id} className="flex">
                <BorderGlow
                  phase={index * 180}
                  className="flex flex-1 flex-col gap-6 rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-start md:p-8"
                >
                  <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[22px] ring-1 ring-black/5 md:h-32 md:w-32">
                    <Image src={member.imageSrc} alt={t.team.portraitAlt.replace("{name}", copy.name)} fill unoptimized sizes="128px" className="object-cover" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="text-2xl font-extrabold tracking-[-0.01em] text-[var(--color-primary)]">{copy.name}</h3>
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t.team.linkedinAria.replace("{name}", copy.name)}
                        className={PROFILE_LINK_CLASS}
                      >
                        <LinkedInIcon />
                      </a>
                      {member.github && (
                        <a
                          href={member.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t.team.githubAria.replace("{name}", copy.name)}
                          className={PROFILE_LINK_CLASS}
                        >
                          <GitHubIcon />
                        </a>
                      )}
                    </div>
                    <p className="text-[14px] font-semibold text-[var(--color-primary)]/80">{copy.role}</p>
                    <p className="text-[15px] leading-[1.8] break-keep text-[var(--color-fg-muted)] [&:lang(ja)]:break-normal">{copy.bio}</p>
                  </div>
                </BorderGlow>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
