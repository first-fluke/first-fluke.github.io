import type { ActiveProductId } from "@/lib/contact/products";
import type {
  ArchitectureLayerId,
  CloudTargetId,
  SecurityPillarId,
} from "@/lib/architecture.constants";

export const LOCALES = ["ko", "en", "ja"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ko";

/** Native-language names, used for switcher option labels. */
export const LOCALE_LABELS: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
};

export interface AgentCopy {
  tag: string;
  desc: string;
}

export interface NavItemsCopy {
  about: string;
  engineering: string;
  architecture: string;
  solutions: string;
  buildService: string;
  buildWebsite: string;
  team: string;
  contact: string;
}

export interface ArchitectureLayerCopy {
  title: string;
  summary: string;
}

export interface SecurityPillarCopy {
  title: string;
  detail: string;
}

export interface ArchitectureCopy {
  heading: string;
  introLead: string;
  introStrong: string;
  introTail: string;
  ctaRepo: string;
  topology: {
    stageAria: string;
    tabListAria: string;
    layers: Record<ArchitectureLayerId, ArchitectureLayerCopy>;
  };
  multicloud: {
    heading: string;
    body: string;
    stageAria: string;
    cloudListAria: string;
    modeGroupAria: string;
    modeRollout: string;
    modeElastic: string;
    replayRollout: string;
    modeCaptionRollout: string;
    modeCaptionElastic: string;
    specLabels: {
      compute: string;
      dataQueue: string;
      edgeSecurity: string;
      cicd: string;
    };
    clouds: Record<CloudTargetId, string>;
  };
  security: {
    heading: string;
    stageAria: string;
    listAria: string;
    pillars: Record<SecurityPillarId, SecurityPillarCopy>;
  };
  closingCta: string;
}

export type FigureId = "founders" | "products" | "stars" | "downloads" | "searchCase";

export interface FigureCopy {
  label: string;
  /** Second strong line under the label; `{percent}` is the figure's `topPercent`. */
  rank?: string;
  source: string;
  linkLabel?: string;
}

export type SearchMetricId =
  | "googleViews"
  | "googleShare"
  | "chatgptRequests"
  | "chatgptAnswers";

export interface SolutionCopy {
  name: string;
  tagline: string;
  category: string;
  features: string[];
}

export interface TeamMemberCopy {
  name: string;
  role: string;
  bio: string;
}

export type BusinessInfoId =
  | "company"
  | "representative"
  | "address"
  | "registration"
  | "phone"
  | "mailOrder";

export interface BusinessInfoRow {
  id: BusinessInfoId;
  label: string;
  value: string;
}

export interface PrivacySection {
  title: string;
  body: string[];
}

export interface ContactValidationMessages {
  emailRequired: string;
  emailInvalid: string;
  messageRequired: string;
  messageTooLong: string;
  agreeRequired: string;
  productRequired: string;
}

export interface Dictionary {
  header: {
    homeAria: string;
  };
  languageSwitcher: {
    groupAria: string;
  };
  nav: {
    sectionsAria: string;
    backToTopAria: string;
    skipToContent: string;
    menuOpen: string;
    menuClose: string;
    /** Group label for what FIRST FLUKE runs itself. */
    groupRun: string;
    /** Group label for what FIRST FLUKE builds for customers. */
    groupBuild: string;
    items: NavItemsCopy;
  };
  badge: {
    providerLabel: string;
    linkAria: string;
  };
  hero: {
    titleLine1: string;
    titleLine2: string;
    subtitleLead: string;
    ctaSolutions: string;
    ctaContact: string;
    mascotButtonAria: string;
    mascotVideoAria: string;
    scrollHintAria: string;
    /** Dictionary-style line explaining the name next to the 3D logo. */
    definition: string;
  };
  about: {
    paragraphs: [string, string, string, string];
  };
  oma: {
    heading: string;
    descriptionLead: string;
    descriptionStrong: string;
    descriptionTail: string;
    ctaRepo: string;
    ctaDocs: string;
    requestLabel: string;
    typewriterTexts: string[];
    agents: AgentCopy[];
    /** Two lines that close the engineering section. */
    closing: {
      lead: string;
      body: string;
    };
    /** The one request that travels through the agents in the scroll story. */
    storyRequest: string;
    /** Screen names in the planner's illustrative screen list, in route order. */
    storyScreens: [string, string, string, string];
    storyLead: string;
    /** Final state label once QA has reviewed the request. */
    doneLabel: string;
  };
  architecture: ArchitectureCopy;
  numbers: {
    heading: string;
    intro: string;
    items: Record<FigureId, FigureCopy>;
  };
  buildService: {
    heading: string;
    lead: string;
    body: string;
    proofs: {
      products: string;
      harness: string;
      selection: string;
      /** 서비스 구축 row; `{founders}` is `MODOO_FOUNDERS`. */
      founders: string;
    };
    cta: string;
    orbitAria: string;
  };
  searchCase: {
    /** Section title, as medi-24.com states it. */
    title: string;
    note: string;
    initial: string;
    eightWeeks: string;
    threeWeeks: string;
    /** `{count}` is replaced with the formatted number. */
    countValue: string;
    metrics: Record<SearchMetricId, { title: string; source: string }>;
    sourceLink: string;
  };
  solutions: {
    heading: string;
    subtitle: string;
    /** aria-label template; `{name}` is replaced with the solution name. */
    openAria: string;
    /** CTA label linking to the product's public landing page. */
    viewCta: string;
    /** Mobile carousel dot label; `{index}` is the 1-based slide number. */
    carouselDotAria: string;
    items: Record<string, SolutionCopy>;
  };
  websiteProjects: {
    heading: string;
    lead: string;
    subtitle: string;
    /** CTA label linking to the contact form. */
    contactCta: string;
    items: Record<string, SolutionCopy>;
  };
  faq: {
    heading: string;
    /** `points`, when present, list before the answer. */
    items: { question: string; points?: string[]; answer: string; href: string; linkLabel: string }[];
  };
  team: {
    heading: string;
    /** aria-label template; `{name}` is replaced with the member name. */
    linkedinAria: string;
    /** aria-label template; `{name}` is replaced with the member name. */
    githubAria: string;
    members: Record<string, TeamMemberCopy>;
  };
  contact: {
    heading: string;
    subtitle: string;
    productLabel: string;
    productPlaceholder: string;
    productOptions: Record<ActiveProductId, string>;
    emailLabel: string;
    messageLabel: string;
    messagePlaceholder: string;
    agreePrefix: string;
    agreeLink: string;
    submitIdle: string;
    submitBusy: string;
    successTitle: string;
    successBody: string;
    successReset: string;
    errorRateLimited: string;
    errorSendFailed: string;
    validation: ContactValidationMessages;
  };
  footer: {
    flukeDefinition: string;
    legalAria: string;
    privacyLabel: string;
    business: {
      title: string;
      rows: BusinessInfoRow[];
    };
  };
  privacy: {
    backLink: string;
    title: string;
    effectiveDate: string;
    sections: PrivacySection[];
  };
}
