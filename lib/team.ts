// Team SSOT — non-localized member data. Name/role/bio live in i18n dictionaries.

export interface TeamMember {
  id: string;
  imageSrc: string;
  linkedin: string;
  /** GitHub profile, shown beside LinkedIn and listed in the Person's sameAs. */
  github?: string;
}

export const TEAM: TeamMember[] = [
  {
    id: "gahyun",
    imageSrc: "/team/gahyun.webp",
    linkedin: "https://www.linkedin.com/in/otti-nuna/",
    github: "https://github.com/gahyun-git",
  },
  {
    id: "eunkwang",
    imageSrc: "/team/eunkwang.webp",
    linkedin: "https://www.linkedin.com/in/gracefullight/",
    github: "https://github.com/gracefullight",
  },
];
