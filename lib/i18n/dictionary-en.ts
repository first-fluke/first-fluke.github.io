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
      solutions: "Solutions",
      buildService: "AI services",
      buildWebsite: "Websites",
      team: "Team",
      contact: "Contact us",
    },
  },
  badge: {
    providerLabel: "AI Solution Provider",
    linkAria: "Open the Modoo Startup 2026 selection page",
  },
  hero: {
    titleLine1: "Crafting your first",
    titleLine2: "stroke of luck, together",
    subtitleLead: "An AI product company that builds and runs its own AI SaaS —",
    ctaSolutions: "Explore solutions",
    ctaContact: "Contact us",
    mascotButtonAria: "Say hi to the mascot",
    mascotVideoAria: "FIRST FLUKE mascot (an otter)",
    scrollHintAria: "Scroll down",
    definition: "a stroke of luck.",
  },
  about: {
    paragraphs: [
      "FIRST FLUKE is an AI product company founded in March 2026. We design, build, and operate our own AI SaaS products under our own name, and we use that experience to build websites for clients.",
      "Our AI products cover clinic inquiries, legal research, social content, online-store operations, and fortune readings.",
      "Instead of putting complex technology front and center, we design experiences anyone can understand and use immediately — execution-driven products that carry an idea all the way to daily use.",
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
      lead: "We designed our own AI-native development workflow, and we build and run our products on it.",
      body: "We don't stop at borrowing AI. We build the way a team works with it.",
    },
    storyRequest: "Build a booking system",
    storyScreens: ["Pick a date and time", "Confirm booking", "Booking complete", "Admin calendar"],
    storyLead: "One request passes through four agents in turn and comes out as finished work.",
    doneLabel: "Reviewed and ready",
    stepLabel: "Step",
  },
  numbers: {
    heading: "FIRST FLUKE, proven in numbers",
    intro: "{founders} founders chose us in Modoo Startup, and a website we built grew its Google AI answer appearances by {increase}%.",
    items: {
      founders: {
        label: "Founders who chose FIRST FLUKE's AI solutions in Modoo Startup 2026",
        source: "Modoo Startup 2026 count",
      },
      products: {
        label: "AI products we build and run ourselves",
        source: "Our solutions list",
      },
      stars: {
        label: "GitHub stars on oh-my-agent",
        source: "GitHub first-fluke/oh-my-agent",
      },
      downloads: {
        label: "npm downloads of oh-my-agent",
        source: "npm public download statistics",
      },
      searchCase: {
        label: "Growth in Google AI answer appearances on a website built with us",
        source: "Measured in Google Search Console",
        linkLabel: "See the charts",
      },
    },
    facts: {
      founded: "Founded in March 2026",
    },
  },
  buildService: {
    heading: "AI Service Development",
    lead: "We build your AI service the way we run our own.",
    body: "The team that builds and runs Medi24, Legalize Haejo, Contents Haejo, Shopzy, and Fortunebom takes it on directly. With oh-my-agent, where planner, frontend, backend, and QA agents work as one team, we take an idea all the way to a service people use.",
    proofs: {
      products: "5 AI products we run ourselves",
      harness: "oh-my-agent, our multi-agent harness",
      selection: "Selected as an AI solution provider for Modoo Startup 2026",
      founders: "Modoo Startup 2026: AI solutions proven by the choice of {founders} founders",
    },
    cta: "Ask about a service build",
    orbitAria: "AI products FIRST FLUKE runs",
  },
  searchCase: {
    title: "Search visibility after adopting a site built by FIRST FLUKE",
    note: "After launch, Google AI answer appearances and ChatGPT's crawl and answer requests all went up.",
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
    subtitle: "AI products built and operated by FIRST FLUKE.",
    openAria: "Visit the {name} website (external link)",
    viewCta: "Visit site",
    liveBadge: "Live",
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
    subtitle: "From planning and design to development and launch, we build websites that fit your business.",
    contactCta: "Ask about a website",
    badge: "Client work",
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
    "heading": "Choosing and using our products",
    "intro": "Find the product that fits your work and learn how to get started.",
    "items": [
      {
        "question": "What is FIRST FLUKE?",
        "answer": "FIRST FLUKE is a software supplier made up of experts who built their own AI agent development workflow and can ship 500 features a day. Since our founding in March 2026, we have built and operated Contents Haejo, Legalize Haejo, Shopzy, Medi24, and Fortunebom.",
        "href": "#about",
        "linkLabel": "About the company"
      },
      {
        "question": "Which product helps with social content?",
        "answer": "Explore Contents Haejo for social post ideas and content creation. The solutions section includes its features and screenshots.",
        "href": "#solutions",
        "linkLabel": "See features and screenshots"
      },
      {
        "question": "Which products support online stores and clinic inquiries?",
        "answer": "Shopzy helps operate Cafe24 stores, and Medi24 brings together clinic inquiries and appointment management. Choose the product that fits the task you need to manage.",
        "href": "#solutions",
        "linkLabel": "Explore products by task"
      },
      {
        "question": "What do Legalize Haejo and Fortunebom do?",
        "answer": "Legalize Haejo is an AI research tool for analyzing and comparing legislation and clauses. Fortunebom is an AI fortune service covering Saju, Zi Wei Dou Shu, Tarot, and Western astrology. Each product website explains its features and how to use it.",
        "href": "#solutions",
        "linkLabel": "Find the product websites"
      },
      {
        "question": "Where can I check pricing and free trials?",
        "answer": "Plans, free features, and trial availability vary by product. Open the product website from the solutions section for its current terms. For adoption or partnership inquiries, select the product in our contact form.",
        "href": "#contact",
        "linkLabel": "Ask about a product"
      },
      {
        "question": "How can I contact the team about a product?",
        "answer": "Select the product in the contact form below and send your email address and question. Our team will review your inquiry and reply. Company contact and business information are also available at the bottom of this page.",
        "href": "#contact",
        "linkLabel": "Go to the contact form"
      }
    ]
  },
  team: {
    heading: "Team",
    subtitle: "The people behind FIRST FLUKE",
    linkedinAria: "Open {name}'s LinkedIn profile",
    members: {
      gahyun: {
        name: "Kim Gahyun",
        role: "Co-Founder · CEO",
        bio: "Leads FIRST FLUKE while owning the system architecture and infrastructure — the foundation that keeps our AI SaaS products running reliably at scale.",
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
