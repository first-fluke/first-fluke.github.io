import type { Dictionary } from "@/lib/i18n/i18n.types";

export const DICTIONARY_EN: Dictionary = {
  header: {
    homeAria: "FIRST FLUKE home",
  },
  languageSwitcher: {
    groupAria: "Select language",
  },
  nav: {
    sectionsAria: "Section navigation",
    backToTopAria: "Back to top",
    skipToContent: "Skip to content",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    groupRun: "We run",
    groupBuild: "We build",
    items: {
      about: "About",
      engineering: "Engineering",
      architecture: "Architecture",
      solutions: "Solutions",
      buildService: "AI services",
      buildWebsite: "Websites",
      team: "Team",
      contact: "Contact us",
    },
  },
  badge: {
    providerLabel: "AI Solution Provider",
    linkAria: "Open the Modoo Startup selection page",
  },
  hero: {
    titleLine1: "Crafting your first",
    titleLine2: "stroke of luck, together",
    subtitleLead: "An AI partner that builds and runs its own AI solutions —",
    ctaSolutions: "Explore solutions",
    ctaContact: "Contact us",
    mascotButtonAria: "Say hi to the mascot",
    mascotVideoAria: "FIRST FLUKE mascot (an otter)",
    scrollHintAria: "Scroll down",
    definition: "a stroke of luck.",
  },
  about: {
    paragraphs: [
      "FIRST FLUKE is an AI solution partner founded in March 2026. With AI solutions we first built for our own use, we have helped other founders and business owners run their businesses with less risk, and we put the technical know-how gained along the way into building websites for our clients.",
      "Our AI solutions cover clinic inquiries, legal research, social content, online-store operations, and fortune readings. Each solution's website provides its own pricing and free-use details.",
      "Instead of putting complex technology front and center, we design experiences anyone can understand and use immediately — execution-driven solutions that carry an idea all the way to daily use.",
      "Before the technology itself, we ask why it is needed — and what kind of experience it leaves behind.",
    ],
  },
  oma: {
    heading: "Our in-house multi-agent harness,",
    descriptionLead:
      "Instead of one AI assistant shouldering everything, specialized agents with distinct roles work as a single team — ",
    descriptionStrong: "designed in-house, by us",
    descriptionTail:
      ". That depth is what keeps the quality of our solutions consistent.",
    ctaRepo: "View on GitHub",
    ctaDocs: "Learn more",
    requestLabel: "Request",
    typewriterTexts: [
      "Build me a website",
      "Add a sign-up flow",
      "Build a booking system",
      "Create a contact form",
    ],
    agents: [
      { tag: "Planner", desc: "Maps out the screens you need" },
      { tag: "Frontend", desc: "UI · component design" },
      { tag: "Backend", desc: "Data · API integration" },
      { tag: "QA Reviewer", desc: "Testing · review" },
    ],
    closing: {
      lead: "We designed our own AI-native development workflow, and we build and run our solutions on it.",
      body: "In an age when anyone can code with AI, we have redefined how to work with AI, and proven it.",
    },
    storyRequest: "Build a booking system",
    storyScreens: ["Pick a date and time", "Confirm booking", "Booking complete", "Admin calendar"],
    storyLead: "One request passes through four agents in turn and comes out as finished work.",
    doneLabel: "Reviewed and ready",
  },
  architecture: {
    heading: "Architecture built to scale cleanly",
    introLead: "On our open-source production foundation ",
    introStrong: "fullstack-starter",
    introTail:
      ", we separate Web, Mobile, API, async Worker, and data tiers from day one. With TypeScript, msgspec, auto-generated typed clients, and Terraform IaC integrated into our AI-native development workflow, launches stay fast and scaling stays predictable.",
    ctaRepo: "View fullstack-starter",
    topology: {
      stageAria: "3D five-layer architecture topology of fullstack-starter",
      tabListAria: "Select architecture layer",
      layers: {
        edge: {
          title: "Edge & perimeter",
          summary:
            "HTTPS encryption, WAF rulesets, rate limiting, and firewall policies filter abusive traffic before it reaches the API.",
        },
        clients: {
          title: "Web & mobile clients",
          summary:
            "Next.js 16 and React 19 web apps alongside Flutter mobile apps consume typed API clients generated with Orval and swagger_parser.",
        },
        api: {
          title: "API, auth & RBAC layer",
          summary:
            "An async Litestar and msgspec API enforces OAuth PKCE, WebAuthn passkeys, signed sessions, and RBAC boundaries on every route.",
        },
        data: {
          title: "Async worker & data tier",
          summary:
            "Long-running AI jobs and scheduled tasks run in dedicated worker queues while PostgreSQL 16, Redis 7, and object storage hold state cleanly.",
        },
        iac: {
          title: "Terraform IaC & telemetry",
          summary:
            "Infrastructure as Code, keyless OIDC deployment pipelines, and real-time telemetry keep every environment reproducible.",
        },
      },
    },
    multicloud: {
      heading: "Multi-cloud zero-downtime delivery and minimal-cost scaling",
      body: "One Terraform IaC codebase deploys to AWS, GCP, Azure, OCI, single-VM, or Freemium stacks with zero vendor lock-in. Match your cloud credits or compliance requirements, keep early-stage spend low, and scale cleanly under load.",
      stageAria: "3D multi-cloud zero-downtime rollout and cost-elastic scaling simulation",
      cloudListAria: "Select cloud target",
      modeGroupAria: "Switch deployment and cost-scaling view",
      modeRollout: "Zero-downtime rollout",
      modeElastic: "Cost-elastic scaling",
      replayRollout: "Replay traffic switch",
      modeCaptionRollout:
        "Traffic shifts to the new revision only after health checks pass, while keeping an instant rollback path to the prior revision.",
      modeCaptionElastic:
        "Core API stays warm with a minimal baseline to avoid cold starts while worker and burst tiers scale toward zero when idle and expand under load.",
      specLabels: {
        compute: "Compute & rollout",
        dataQueue: "Data & queues",
        edgeSecurity: "Edge, WAF & TLS",
        cicd: "Keyless CI/CD",
      },
      clouds: {
        aws: "Fits teams with AWS credits or existing AWS accounts running container-first production workloads and managed PostgreSQL.",
        gcp: "Fits serverless-first workloads that keep early infrastructure spend minimal with scale-to-zero elasticity.",
        azure: "Fits Azure credit programs and Entra ID organizations pairing KEDA autoscaling with Front Door security.",
        oci: "Fits cost-sensitive deployments leveraging OCI free-tier allocations and lean container and storage pricing.",
        minimal: "Starts early launches and compact services at the lowest fixed cost on a single Docker Compose VM or Vercel, Supabase, and Backblaze B2.",
      },
    },
    security: {
      heading: "Six layers of production security and observability",
      stageAria: "3D six-layer defense-in-depth security shield",
      listAria: "Select security layer",
      pillars: {
        https: {
          title: "HTTPS",
          detail:
            "End-to-end TLS encryption, HSTS enforcement, and automated managed certificates protect every request in transit.",
        },
        waf: {
          title: "WAF",
          detail:
            "Edge WAF rulesets, Cloudflare Turnstile bot defense, and layered rate limits block automated abuse at the perimeter.",
        },
        firewall: {
          title: "Firewall",
          detail:
            "Private network isolation, internal-only worker ingress, and strict origin and IP perimeter rules eliminate unnecessary exposure.",
        },
        access: {
          title: "Access control",
          detail:
            "OAuth PKCE, WebAuthn passkeys, signed sessions, and fail-closed internal OIDC and key guards verify every caller.",
        },
        authorization: {
          title: "Authorization",
          detail:
            "Multi-tenant isolation, role-based access control (RBAC), and least-privilege secret injection via Infisical enforce strict data boundaries.",
        },
        observability: {
          title: "Observability",
          detail:
            "Real-time error tracking, security anomaly telemetry, and deployment health alerts surface operational issues immediately.",
        },
      },
    },
    closingCta: "Discuss architecture & security",
  },
  numbers: {
    heading: "FIRST FLUKE, proven in numbers",
    intro: "A proven solution provider, chosen by {founders} founders in Modoo Startup. SEO, AEO and GEO optimization for custom-built client sites grew search traffic by {increase}%.",
    items: {
      founders: {
        label: "Founders who chose FIRST FLUKE's AI solutions in Modoo Startup",
        source: "Modoo Startup count",
      },
      products: {
        label: "AI solutions we build and run ourselves",
        source: "Our solutions list",
      },
      stars: {
        label: "GitHub stars on oh-my-agent",
        rank: "Top {percent}% of all open source on GitHub",
        source: "GitHub first-fluke/oh-my-agent",
      },
      downloads: {
        label: "npm downloads of oh-my-agent",
        source: "npm public download statistics",
      },
      searchCase: {
        label: "Growth in Google AI answer appearances on a website newly built by FIRST FLUKE",
        source: "Measured in Google Search Console",
        linkLabel: "See the charts",
      },
    },
  },
  buildService: {
    heading: "AI Service Development",
    lead: "We build your AI service the way we run our own.",
    body: "The team that builds and runs Medi24, Legalize Haejo, Contents Haejo, Shopzy, and Fortunebom takes it on directly. With specialized AI agents for planning, frontend, backend, QA and more, we turn your idea into a service you can use.",
    proofs: {
      products: "5 AI solutions we run ourselves",
      harness: "oh-my-agent, our multi-agent harness",
      selection: "Selected as an AI solution provider for Modoo Startup",
      founders: "AI solutions proven by the choice of {founders} founders in Modoo Startup",
    },
    cta: "Ask about a service build",
    orbitAria: "AI solutions FIRST FLUKE runs",
  },
  searchCase: {
    title: "Search visibility after adopting a site built by FIRST FLUKE",
    note: "After launch, Google AI answer appearances and ChatGPT's crawl and answer requests rose together. That leads straight to new sign-ups and revenue.",
    initial: "Initial",
    eightWeeks: "about 8 weeks later",
    threeWeeks: "about 3 weeks later",
    countValue: "{count}",
    metrics: {
      googleViews: { title: "Daily Google AI answer appearances", source: "Google Search Console" },
      googleShare: { title: "AI answer share of Google search impressions", source: "Google Search Console" },
      chatgptRequests: { title: "ChatGPT search indexing requests", source: "Cloudflare" },
      chatgptAnswers: { title: "Requests related to ChatGPT question answers", source: "Cloudflare" },
    },
    sourceLink: "View on medi-24.com",
  },
  solutions: {
    heading: "Solutions",
    subtitle: "AI solutions built and operated by FIRST FLUKE.",
    openAria: "Visit the {name} website (external link)",
    viewCta: "Visit site",
    carouselDotAria: "Show solution {index}",
    items: {
      "contents-haejo": {
        name: "Contents Haejo",
        tagline: "End the daily “what do I post?” for your social channels",
        category: "Creator · Content",
        features: [
          "Learns your channel voice and suggests daily post ideas",
          "Turns plain text into ready-to-post card-news slides",
          "Publish, schedule, and reply — all in one place",
        ],
      },
      "legalize-kr": {
        name: "Legalize Haejo",
        tagline: "An AI research tool that analyzes and compares legislation",
        category: "Regulation · Legal",
        features: [
          "AI analyzes large volumes of statutes and clauses",
          "Clause-by-clause comparison to spot regulatory risk fast",
          "Delivers research results in an organized form",
        ],
      },
      shopzy: {
        name: "Shopzy",
        tagline: "Run your Cafe24 store through a single conversation",
        category: "E-commerce · Operations",
        features: [
          "Edit store design and skins instantly by chat (RAG-based)",
          "Query and update products, orders, and stock via chat",
          "Every change is auto-backed-up and rollback-ready",
        ],
      },
      medisupporter: {
        name: "Medi24",
        tagline: "Manage clinic inquiries, appointments, and AI-assisted replies in one place",
        category: "Healthcare · Support",
        features: [
          "One inbox for KakaoTalk, Naver, and online inquiries",
          "Staff review and send AI reply drafts based on approved clinic manuals",
          "Manage appointments from consultations in a shared calendar",
        ],
      },
      fortunebom: {
        name: "Fortunebom",
        tagline: "All-in-one AI fortune platform for Saju, Zi Wei Dou Shu, Tarot, and Astrology",
        category: "Lifestyle · Fortune",
        features: [
          "Precise birth-chart calculation for Korean Saju and Zi Wei Dou Shu natal charts",
          "Western astrology horoscopes combined with interactive Tarot card readings",
          "Personalized AI reports covering daily fortune, compatibility, and life cycles",
        ],
      },
    },
  },
  websiteProjects: {
    heading: "Website Development",
    lead: "We build websites that search engines and AI assistants read well.",
    subtitle: "Our CEO builds your site and talks with you directly. The person who decides is the person who builds, so answers and changes come fast.",
    contactCta: "Ask about a website",
    items: {
      jiinfabric: {
        name: "Jiin Fabric",
        tagline: "Official website of Jiin Fabric, a curtain, blind, bedding, and home fabric specialist",
        category: "Home Fabric · Brand Site",
        features: [
          "A brand site that brings products, installation cases, and guides together",
          "Quote requests for on-site measurement, with KakaoTalk inquiries",
          "Showroom information and B2B supply for hotels, clinics, and guesthouses",
        ],
      },
    },
  },
  faq: {
    "heading": "Frequently asked questions",
    "items": [
      {
        "question": "What solutions do you offer, and where do I start?",
        "points": [
          "Contents Haejo for social content analysis and automatic publishing",
          "Legalize Haejo for legal research and review, and drafting documents grounded in the law",
          "Shopzy, for editing your Cafe24 store's design and running it with no background knowledge",
          "Medi24 for a free clinic website, patient consultations and booking management",
          "Fortunebom when you want to read your fortune for a new business, wealth or a partnership"
        ],
        "answer": "See each solution's features and start right away.",
        "href": "#solutions",
        "linkLabel": "See features and screenshots"
      },
      {
        "question": "Where can I check pricing and free use?",
        "answer": "Plans and free features vary by solution, and each solution's website lists them.",
        "href": "#solutions",
        "linkLabel": "Find the solution websites"
      },
      {
        "question": "How do I request a build or talk about adoption?",
        "answer": "Choose “Service or website build” or a solution in the contact form below and send your message. We reply within 24 business hours.",
        "href": "#contact",
        "linkLabel": "Go to the contact form"
      }
    ]
  },
  team: {
    heading: "Team",
    linkedinAria: "Open {name}'s LinkedIn profile",
    githubAria: "Open {name}'s GitHub profile",
    members: {
      gahyun: {
        name: "Kim Gahyun",
        role: "Co-Founder · CEO",
        bio: "Leads FIRST FLUKE while owning the system architecture and infrastructure — the foundation that keeps our AI SaaS solutions running reliably at scale.",
      },
      eunkwang: {
        name: "Shin Eunkwang",
        role: "Co-Founder · CTO",
        bio: "Heads technology across the company — setting the technical direction and driving engineering from the frontend to AI modeling, grounded in deep AI expertise.",
      },
    },
  },
  contact: {
    heading: "Get in touch",
    subtitle: "We will get back to you within 24 business hours.",
    productLabel: "Inquiry type",
    productPlaceholder: "Which solution is this about?",
    productOptions: {
      build: "Service or website build",
      "contents-haejo": "Contents Haejo",
      "legalize-kr": "Legalize Haejo",
      shopzy: "Shopzy",
      medisupporter: "Medi24",
      fortunebom: "Fortunebom",
      etc: "Other",
    },
    emailLabel: "Email",
    messageLabel: "Message",
    messagePlaceholder: "Tell us what you would like to ask.",
    agreePrefix: "I agree to the collection and use of my personal information.",
    agreeLink: "View details",
    submitIdle: "Send",
    submitBusy: "Sending…",
    successTitle: "Your inquiry has been received.",
    successBody: "We will review it and get back to you.",
    successReset: "Write another inquiry",
    errorRateLimited: "Too many attempts — please try again in a moment.",
    errorSendFailed: "Something went wrong while sending. Please try again shortly.",
    validation: {
      emailRequired: "Please enter your email.",
      emailInvalid: "That email address does not look right.",
      messageRequired: "Please enter a message.",
      messageTooLong: "Your message is too long.",
      agreeRequired: "Please agree to the collection and use of personal information.",
      productRequired: "Please select an inquiry type.",
    },
  },
  footer: {
    flukeDefinition: "an unexpected stroke of luck.",
    legalAria: "Legal",
    privacyLabel: "Privacy Policy",
    business: {
      title: "Business Information",
      rows: [
        { id: "company", label: "Company name", value: "퍼스트플루크(FIRST FLUKE)" },
        { id: "representative", label: "Representative", value: "Kim Gahyun" },
        {
          id: "address",
          label: "Address",
          value: "25 Jowon-ro, Gwanak-gu, Seoul, Republic of Korea",
        },
        { id: "registration", label: "Business Reg. No.", value: "711-23-02368" },
        { id: "phone", label: "Phone", value: "+82 10-3953-2827" },
        { id: "mailOrder", label: "Mail-order Business Reg. No.", value: "제 2026-서울관악-0512 호" },
      ],
    },
  },
  privacy: {
    backLink: "← Back to FIRST FLUKE home",
    title: "Privacy Policy",
    effectiveDate: "Effective date: 2026-05-09",
    sections: [
      {
        title: "1. Personal Information We Collect",
        body: [
          "Required: email address, message body",
          "Automatically collected: IP address, access time, browser information (for spam prevention; retained only briefly)",
        ],
      },
      {
        title: "2. Purpose of Collection and Use",
        body: [
          "Receiving and responding to inquiries",
          "Preventing spam and abuse",
        ],
      },
      {
        title: "3. Retention Period",
        body: [
          "Retained for 6 months after our reply is sent, then deleted immediately. (for reply and record-keeping purposes)",
        ],
      },
      {
        title: "4. Disclosure to Third Parties",
        body: [
          "As a rule, we do not share your personal information with third parties.",
        ],
      },
      {
        title: "5. Outsourced Processing",
        body: [
          "Email delivery: Resend, Inc. (message body, recipient email address)",
          "Spam prevention: Cloudflare, Inc. (Turnstile token verification)",
        ],
      },
      {
        title: "6. Your Rights",
        body: [
          "You may request access to, correction or deletion of, or suspension of the processing of your personal information at any time.",
          "Please submit requests through the inquiry form in the 'Contact' section at the bottom of the home page.",
        ],
      },
      {
        title: "7. Privacy Officer",
        body: [
          "Title: Representative",
          "Contact channel: the inquiry form in the 'Contact' section at the bottom of the home page",
        ],
      },
      {
        title: "8. Notification of Changes",
        body: [
          "Any additions, deletions, or amendments to this policy will be announced on this website at least 7 days before they take effect.",
        ],
      },
    ],
  },
};
