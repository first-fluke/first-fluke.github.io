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
    mobileContact: "Contact",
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
      "Instead of one AI assistant shouldering everything, we ",
    descriptionStrong: "designed the environment from the ground up",
    descriptionTail:
      " so each specialist agent can work as a single team. That depth is what keeps the quality of FIRST FLUKE solutions consistent.",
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
    heading: "Architecture built to scale",
    introLead: "Another open-source project from FIRST FLUKE, ",
    introStrong: "fullstack-starter",
    introTail:
      ", puts web, mobile, API, and background jobs on a single verifiable blueprint. Paired with an AI-native development workflow, it lets you ship your first launch quickly and safely.",
    ctaRepo: "View fullstack-starter",
    pavilion: {
      stageAria: "3D cutaway model of the four floors of fullstack-starter",
      listAria: "Choose an architecture layer",
      layers: {
        clients: {
          title: "Web & mobile",
          summary: "What customers see. The website and the app talk to the same API.",
        },
        api: {
          title: "API",
          summary: "Sign-in, permissions and core features, handled in one place.",
        },
        worker: {
          title: "Background jobs",
          summary: "Long AI tasks and scheduled work run separately, so screens never wait.",
        },
        data: {
          title: "Data",
          summary: "The database, cache and file storage hold the state of the service.",
        },
      },
    },
    multicloud: {
      headingLines: ["Multi-cloud delivery with zero downtime and minimal cost"],
      body: "We design your system around your preferred cloud provider, cost, service availability, zero-downtime deployment, and data regulations.",
      stageAria: "3D model of a gateway and two server wings, showing zero-downtime rollout and cost scaling",
      cloudListAria: "Choose a cloud to deploy to",
      modeListAria: "Choose a deployment view",
      clouds: {
        aws: "If you hold AWS credits or already run on AWS, it deploys straight onto that account.",
        gcp: "Start light with GCP credits and keep operating costs low by scaling servers only for real traffic.",
        azure: "Runs on your Azure credits and the accounts your company already uses.",
        private: "Runs on the generous free tier of OCI or on a single server, at the lowest fixed cost.",
      },
      modes: {
        rollout: {
          label: "Zero-downtime deploys",
          detail: "Traffic moves only after the new version passes its health checks. If anything looks off, it rolls back at once.",
          action: "Roll back to the previous version",
        },
        elastic: {
          label: "Minimal-cost design",
          detail: "Idle cost stays near zero at launch, and capacity grows only when real traffic arrives.",
          action: "Send a traffic surge",
        },
      },
    },
    security: {
      heading: "Seven layers of security, from the main gate to the vault in your home",
      lead: "Like entering an apartment building, a request passes seven checkpoints before it reaches your data.",
      stageAria: "3D security model that travels from the approach of an apartment estate to your front door, the vault inside your home and the management office",
      listAria: "Choose a security checkpoint",
      pillars: {
        https: {
          title: "HTTPS",
          place: "Private encrypted passage",
          detail: "Everything in transit is encrypted, so no one outside can read it.",
        },
        waf: {
          title: "WAF",
          place: "Main gate security desk",
          detail: "Suspicious requests and automated attacks are turned away at the gate.",
        },
        firewall: {
          title: "Firewall",
          place: "Perimeter wall",
          detail: "There is no way in except the approved gate, and internal systems stay sealed off.",
        },
        access: {
          title: "Access control",
          place: "Building entrance",
          detail: "Only users who have proven who they are get inside.",
        },
        authorization: {
          title: "Authorization",
          place: "Elevator · your front door",
          detail: "Once inside, only your floor and your door open. Other people's data stays out of reach.",
        },
        e2e: {
          title: "E2E encryption",
          place: "Vault inside your home",
          detail: "Sensitive data stays in a vault only your key opens. Neither the server nor its operators can read it.",
        },
        observability: {
          title: "Monitoring",
          place: "Management office",
          detail: "Every entry is watched around the clock, and anything unusual raises an alert at once.",
        },
      },
    },
  },
  ai: {
    heading: "AI capabilities",
    intro: "As your AI solutions partner, First Fluke trains and delivers prediction, detection and classification models using your data.",
    predictionTab: "Prediction",
    detectionTab: "Detection",
    classificationTab: "Classification",
    signalTab: "5G signal",
    pipeTab: "Sewer pipes",
    safetyTab: "PPE",
    heartTab: "Fetal ultrasound",
    signal: "Predict indoor 5G coverage with drone measurements",
    signalDetail: "Using only readings from a drone flying outside the building, we predict 5G signal strength across all 10 floors. Spot dead zones on a 3D map without surveying each floor in person.",
    signalAlt: "Predicted indoor 5G signal strength on each floor of a 10-storey building, from measurements taken by a drone flying outside it",
    predictionGain: "Accuracy gain over the previous model",
    mappedFloors: "3D coverage",
    floorCount: "10 floors",
    strongSignal: "Strong signal",
    deadZone: "Dead zone",
    dronePath: "Drone path",
    previous: "Previous case",
    next: "Next case",
    standard: "Five standard views",
    attention: "Model attention",
    pipe: "Automatic sewer defect detection",
    joint: "Joint separation",
    noMask: "No mask",
    noVest: "No safety vest",
    heart: "Screening for congenital heart disease",
    heartDetail: "Our model reads five standard fetal ultrasound views together to help clinicians screen for congenital heart disease (CHD). It detects 9 in 10 abnormal cases.",
    recall: "Anomaly recall",
    pipeDetail: "Open a sewer pipe image in your browser to see the location and extent of six types of defects. Analysis runs on your device, eliminating GPU server costs.",
    accuracy: "Defect detection",
    speed: "Time per image",
    duration: "0.4 s",
    grade: "Get a pipe condition grade from A to D.",
    safety: "Real-time alerts for missing safety gear",
    safetyDetail: "Your existing site cameras can alert safety teams in real time when workers are missing hard hats, masks or safety vests.",
    alerts: "Violation alert accuracy",
    detection: "PPE detection accuracy",
    helmet: "Hard hat",
    throughput: "25 frames per second on a T4 GPU",
    cta: "Discuss a custom AI model",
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
    body: "The team that builds and runs Medi24, LegalReview24, Contents Haejo, Shopzy, and Fortunebom takes it on directly. With specialized AI agents for planning, frontend, backend, QA and more, we turn your idea into a service you can use.",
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
        name: "LegalReview24",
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
      medi24: {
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
          "LegalReview24 for legal research and review, and drafting documents grounded in the law",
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
    portraitAlt: "Illustrated portrait of {name}",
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
      "legalize-kr": "LegalReview24",
      shopzy: "Shopzy",
      medi24: "Medi24",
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
