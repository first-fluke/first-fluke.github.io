import type { Dictionary } from "@/lib/i18n/i18n.types";

export const DICTIONARY_KO: Dictionary = {
  header: {
    homeAria: "FIRST FLUKE 홈",
  },
  languageSwitcher: {
    groupAria: "언어 선택",
  },
  nav: {
    sectionsAria: "섹션 네비게이션",
    backToTopAria: "맨 위로",
    skipToContent: "본문으로 건너뛰기",
    menuOpen: "메뉴 열기",
    menuClose: "메뉴 닫기",
    groupRun: "직접 운영",
    groupBuild: "함께 구축",
    items: {
      about: "소개",
      engineering: "엔지니어링",
      architecture: "아키텍처",
      solutions: "솔루션",
      buildService: "서비스 구축",
      buildWebsite: "홈페이지 구축",
      team: "팀",
      contact: "문의하기",
    },
  },
  badge: {
    providerLabel: "AI 솔루션 공급기업",
    linkAria: "모두의 창업 선정 페이지로 이동",
  },
  hero: {
    titleLine1: "당신의 첫 번째",
    titleLine2: "행운을 함께 만듭니다",
    subtitleLead: "AI 솔루션을 직접 만들고 운영하는 AI 파트너,",
    ctaSolutions: "솔루션 보기",
    ctaContact: "문의하기",
    mascotButtonAria: "마스코트에게 인사하기",
    mascotVideoAria: "FIRST FLUKE 마스코트 (수달)",
    scrollHintAria: "아래로 스크롤",
    definition: "우연한 행운.",
  },
  about: {
    paragraphs: [
      "퍼스트플루크는 2026년 3월 설립된 AI 솔루션 파트너입니다. 우리가 직접 쓰려고 만든 AI 솔루션으로 다른 창업자와 대표님들이 리스크를 줄이며 사업을 운영하도록 도왔고, 그 과정에서 쌓은 기술 노하우로 고객의 웹사이트도 함께 구축하고 있습니다.",
      "병원 상담, 법령 리서치, SNS 콘텐츠, 쇼핑몰 운영, 운세까지 다양한 분야의 AI 서비스를 제공합니다. 요금제와 무료 이용 범위는 각 솔루션 사이트에서 확인할 수 있습니다.",
      "복잡한 기술을 전면에 내세우기보다, 누구나 이해하고 곧바로 쓸 수 있는 경험을 설계합니다. 아이디어 단계부터 실제 사용까지 이어지는, 실행 중심의 솔루션을 만듭니다.",
      "기술 자체보다 ‘왜 필요한가’와 ‘어떤 경험을 남기는가’를 먼저 생각합니다.",
    ],
  },
  oma: {
    heading: "자체 멀티에이전트 하네스,",
    descriptionLead:
      "AI 어시스턴트 하나가 모든 걸 떠안기는 대신, 역할이 다른 전문 에이전트가 한 팀처럼 일하도록 ",
    descriptionStrong: "우리가 직접 설계",
    descriptionTail: "했습니다. 그 깊이가 솔루션의 일관된 품질을 만듭니다.",
    ctaRepo: "GitHub에서 보기",
    ctaDocs: "자세히 알아보기",
    requestLabel: "요청",
    typewriterTexts: [
      "사이트 하나 만들어줘",
      "회원가입 기능 만들어줘",
      "예약 시스템 만들어줘",
      "고객 문의 폼 만들어줘",
    ],
    agents: [
      { tag: "기획자", desc: "어떤 화면이 필요한지 정리" },
      { tag: "프론트엔드", desc: "UI · 컴포넌트 설계" },
      { tag: "백엔드", desc: "데이터 · API 연결" },
      { tag: "QA 리뷰어", desc: "테스트 · 검수" },
    ],
    closing: {
      lead: "AI 네이티브 개발 워크플로우를 직접 설계하고, 그 위에서 우리 솔루션을 만들고 운영합니다.",
      body: "누구나 AI로 코딩할 수 있는 시대에, AI와 함께 일하는 방식부터 새롭게 정의하고 검증했습니다.",
    },
    storyRequest: "예약 시스템 만들어줘",
    storyScreens: ["날짜·시간 선택", "예약 확인", "예약 완료", "관리자 캘린더"],
    storyLead: "요청 하나가 네 에이전트를 차례로 지나 결과물이 됩니다.",
    doneLabel: "검수까지 마친 결과물",
  },
  architecture: {
    heading: "단단하게 확장하는 아키텍처",
    introLead: "퍼스트플루크가 오픈소스로 공개한 프로덕션 기반 ",
    introStrong: "fullstack-starter",
    introTail:
      " 위에서 웹, 모바일, API, 비동기 워커와 데이터 계층을 분리해 설계합니다. TypeScript와 msgspec, 자동 생성 클라이언트, Terraform IaC로 이어지는 AI 네이티브 개발 워크플로우 덕분에 초기 구축은 빠르고 운영 확장은 흔들리지 않습니다.",
    ctaRepo: "fullstack-starter 보기",
    topology: {
      stageAria: "fullstack-starter 5계층 3D 아키텍처 토폴로지",
      tabListAria: "아키텍처 계층 선택",
      layers: {
        edge: {
          title: "엣지 · 보안 경계",
          summary:
            "HTTPS 암호화와 WAF, 속도 제한, 방화벽이 API 앞단에서 비정상 트래픽과 봇 요청을 먼저 차단합니다.",
        },
        clients: {
          title: "웹 · 모바일 클라이언트",
          summary:
            "Next.js 16, React 19 웹과 Flutter 앱이 Orval과 swagger_parser로 자동 생성된 타입 안전 클라이언트로 API와 연결됩니다.",
        },
        api: {
          title: "API · 인증 · 권한 계층",
          summary:
            "Litestar와 msgspec 기반 비동기 API가 OAuth PKCE, 패스키, 서명된 세션과 RBAC 권한 경계를 일관되게 검증합니다.",
        },
        data: {
          title: "비동기 워커 · 데이터 계층",
          summary:
            "무거운 AI 처리와 예약 작업은 전용 워커 큐로 분리하고, PostgreSQL 16, Redis 7, 오브젝트 스토리지가 상태를 안정적으로 보관합니다.",
        },
        iac: {
          title: "Terraform IaC · 관제 기반",
          summary:
            "인프라 코드와 키리스 OIDC 배포 파이프라인, 실시간 오류·보안·배포 관제가 모든 환경을 같은 기준으로 유지합니다.",
        },
      },
    },
    multicloud: {
      heading: "멀티클라우드 무중단 배포와 최소비용 설계",
      body: "하나의 Terraform IaC 코드로 AWS, GCP, Azure, OCI부터 단일 VM·Freemium까지 원하는 클라우드에 배포합니다. 보유 크레딧과 규제 요건에 맞춰 인프라를 고르고, 초기 비용은 낮추면서 트래픽 증가에 맞춰 무중단으로 확장합니다.",
      stageAria: "멀티클라우드 무중단 배포 및 탄력 확장 3D 시뮬레이션",
      cloudListAria: "클라우드 인프라 선택",
      modeGroupAria: "배포 및 비용 설계 보기 전환",
      modeRollout: "무중단 리비전 전환",
      modeElastic: "최소비용 탄력 확장",
      replayRollout: "트래픽 전환 다시 보기",
      modeCaptionRollout:
        "새 리비전이 헬스체크를 통과한 뒤에만 트래픽을 무중단으로 전환하며, 이상 감지 시 이전 리비전으로 즉시 롤백합니다.",
      modeCaptionElastic:
        "핵심 API는 최소 인스턴스를 유지해 콜드 스타트를 막고, 워커와 부하 처리 계층은 유휴 시 0까지 축소했다가 트래픽에 맞춰 자동 확장합니다.",
      specLabels: {
        compute: "컴퓨트 · 배포",
        dataQueue: "데이터 · 큐",
        edgeSecurity: "엣지 · WAF · TLS",
        cicd: "키리스 CI/CD",
      },
      clouds: {
        aws: "AWS 크레딧이나 기존 AWS 계정 환경에서 컨테이너 기반 프로덕션과 관리형 데이터베이스를 표준화할 때 적합합니다.",
        gcp: "트래픽이 없을 때 리소스를 0까지 줄이는 서버리스 탄력 구조로 초기 인프라 비용을 낮추면서 빠르게 확장합니다.",
        azure: "Azure 크레딧이나 Entra ID 환경에서 KEDA 자동 확장과 Front Door 엣지 보안을 함께 운영할 때 적합합니다.",
        oci: "고정 비용에 민감한 서비스에서 OCI 무료 티어와 효율적인 컨테이너·스토리지 단가를 활용할 때 적합합니다.",
        minimal: "초기 검증과 소규모 프로덕션에서 단일 VM(Docker Compose) 또는 Vercel·Supabase·Backblaze B2로 최소 고정비 운영을 시작합니다.",
      },
    },
    security: {
      heading: "여섯 겹으로 설계하는 보안과 관제",
      stageAria: "6계층 심층 방어 3D 보안 다이어그램",
      listAria: "보안 계층 선택",
      pillars: {
        https: {
          title: "HTTPS",
          detail:
            "전 구간 TLS 암호화와 HSTS, 관리형 인증서 자동 갱신으로 클라이언트와 서버 사이의 모든 전송을 보호합니다.",
        },
        waf: {
          title: "WAF",
          detail:
            "클라우드 엣지 WAF, Cloudflare Turnstile 봇 차단, IP·공유 속도 제한으로 악성 요청과 자동화 공격을 앞단에서 걸러냅니다.",
        },
        firewall: {
          title: "방화벽",
          detail:
            "사설 네트워크 격리와 내부 전용 워커 인그레스, 엄격한 출처·IP 경계 규칙으로 불필요한 외부 노출을 원천 차단합니다.",
        },
        access: {
          title: "접근제어",
          detail:
            "OAuth PKCE와 WebAuthn 패스키, 서명된 세션, 검증 실패 시 즉시 차단하는 내부 OIDC·키 가드로 호출 주체를 검증합니다.",
        },
        authorization: {
          title: "권한제어",
          detail:
            "멀티테넌트 데이터 격리와 역할 기반 접근제어(RBAC), Infisical 기반 최소 권한 시크릿 주입으로 데이터 경계를 지킵니다.",
        },
        observability: {
          title: "관제",
          detail:
            "실시간 오류 추적, 보안 이상 징후 감지, 배포 상태 텔레메트리와 즉각적인 알림 체계로 운영 문제를 놓치지 않습니다.",
        },
      },
    },
    closingCta: "아키텍처·보안 구축 문의하기",
  },
  numbers: {
    heading: "숫자로 증명하는 퍼스트플루크",
    intro: "모두의 창업 창업자 {founders}명이 선택한 검증된 솔루션 프로바이더. 고객 맞춤형 사이트의 SEO·AEO·GEO 최적화로 검색 유입 {increase}% 증가.",
    items: {
      founders: {
        label: "모두의 창업에서 퍼스트플루크 AI 솔루션을 선택한 창업자",
        source: "모두의 창업 집계",
      },
      products: {
        label: "직접 만들고 운영 중인 AI 솔루션",
        source: "솔루션 목록",
      },
      stars: {
        label: "oh-my-agent GitHub 스타",
        rank: "GitHub 전체 오픈소스 상위 {percent}%",
        source: "GitHub first-fluke/oh-my-agent",
      },
      downloads: {
        label: "oh-my-agent npm 다운로드",
        source: "npm 공개 다운로드 통계",
      },
      searchCase: {
        label: "퍼스트플루크가 신규 개발한 홈페이지에서 늘어난 Google AI 답변 노출",
        source: "Google Search Console 실측",
        linkLabel: "그래프로 보기",
      },
    },
  },
  buildService: {
    heading: "서비스 구축",
    lead: "직접 운영하는 방식 그대로, 고객의 AI 서비스를 만듭니다.",
    body: "메디24, 법률검토해줘, 콘텐츠해줘, Shopzy, 운세봄을 만들고 운영하는 팀이 직접 맡습니다. 기획자·프론트엔드·백엔드·QA 등 전문화된 AI 에이전트와 함께 아이디어를 사용 가능한 서비스로 만들어 드립니다.",
    proofs: {
      products: "직접 운영 중인 AI 솔루션 5개",
      harness: "자체 멀티에이전트 하네스 oh-my-agent",
      selection: "모두의 창업 AI 솔루션 공급기업 선정",
      founders: "모두의 창업에서 창업자 {founders}명의 선택으로 검증된 AI 솔루션",
    },
    cta: "서비스 구축 문의하기",
    orbitAria: "퍼스트플루크가 운영 중인 AI 솔루션",
  },
  searchCase: {
    title: "퍼스트플루크가 만든 사이트 도입 후 검색 노출 변화",
    note: "도입 후 Google AI 답변 노출과 ChatGPT의 수집·답변 요청이 함께 늘었습니다. 이는 곧 신규 회원의 유입과 매출로 직결됩니다.",
    initial: "도입 초기",
    eightWeeks: "약 8주 후",
    threeWeeks: "약 3주 후",
    countValue: "{count}회",
    metrics: {
      googleViews: { title: "Google AI 답변 일일 노출", source: "Google Search Console" },
      googleShare: { title: "Google 검색 노출 중 AI 답변 비율", source: "Google Search Console" },
      chatgptRequests: { title: "ChatGPT 검색 인덱싱 수집 요청", source: "Cloudflare" },
      chatgptAnswers: { title: "ChatGPT 질문 답변 관련 요청", source: "Cloudflare" },
    },
    sourceLink: "medi-24.com에서 보기",
  },
  solutions: {
    heading: "솔루션",
    subtitle: "퍼스트플루크가 직접 개발하고 운영하는 AI 솔루션입니다.",
    openAria: "{name} 사이트로 이동 (외부 링크)",
    viewCta: "사이트 보기",
    carouselDotAria: "{index}번째 솔루션 보기",
    items: {
      "contents-haejo": {
        name: "콘텐츠해줘",
        tagline: "SNS 콘텐츠 운영, 매일 뭘 올릴지 고민 끝",
        category: "크리에이터 · 콘텐츠",
        features: [
          "채널 보이스를 학습해 매일 올릴 글감을 제안",
          "본문만 넣으면 카드뉴스 슬라이드까지 자동 생성",
          "발행·예약·답글을 한 곳에서 관리",
        ],
      },
      "legalize-kr": {
        name: "법률검토해줘",
        tagline: "법령 데이터를 분석·비교하는 AI 리서치 도구",
        category: "규제 · 법령",
        features: [
          "방대한 법령·조문 데이터를 AI가 분석",
          "조문 간 비교로 규제 리스크를 빠르게 파악",
          "리서치 결과를 정리된 형태로 제공",
        ],
      },
      shopzy: {
        name: "Shopzy",
        tagline: "대화 한 마디로 운영하는 카페24 쇼핑몰 AI 에이전트",
        category: "이커머스 · 운영",
        features: [
          "대화만으로 쇼핑몰 디자인·스킨을 즉시 수정 (RAG 기반)",
          "상품·주문·재고를 채팅으로 조회하고 바로 수정",
          "모든 수정은 자동 백업되어 언제든 롤백",
        ],
      },
      medisupporter: {
        name: "메디24",
        tagline: "병원 상담·예약·AI 답변을 한곳에서 관리하는 서비스",
        category: "의료 · 상담",
        features: [
          "카카오톡·네이버·홈페이지 문의를 하나의 상담함에서 관리",
          "승인된 병원 매뉴얼 기반 AI 답변 초안을 직원이 검토하고 전송",
          "상담에서 이어지는 예약을 캘린더로 관리",
        ],
      },
      fortunebom: {
        name: "운세봄",
        tagline: "사주·자미두수·타로·점성술을 한곳에서 분석하는 AI 운세 서비스",
        category: "라이프 · 운세",
        features: [
          "생년월일시 기반 자체 정밀 만세력으로 사주팔자 및 자미두수 명반 분석",
          "서양 점성술 천궁도와 인터랙티브 타로 카드 리딩 통합 제공",
          "오늘의 운세부터 궁합, 재회, 인생 대운 흐름까지 맞춤형 AI 리포트",
        ],
      },
    },
  },
  websiteProjects: {
    heading: "홈페이지 구축",
    lead: "검색엔진과 AI 어시스턴트가 잘 읽는 홈페이지를 만듭니다.",
    subtitle: "대표가 직접 개발하며 소통합니다. 결정하는 사람이 곧 만드는 사람이라 답변도 수정도 빠릅니다.",
    contactCta: "구축 문의하기",
    items: {
      jiinfabric: {
        name: "지인패브릭",
        tagline: "커튼·블라인드·침구·홈패브릭 전문업체 지인패브릭의 공식 웹사이트",
        category: "홈패브릭 · 브랜드 사이트",
        features: [
          "제품·시공사례·가이드를 한곳에 담은 브랜드 사이트",
          "방문 실측 견적 신청과 카카오톡 문의 연결",
          "직영 매장 안내와 호텔·병원·펜션 B2B 납품 소개",
        ],
      },
    },
  },
  faq: {
    "heading": "자주 묻는 질문",
    "items": [
      {
        "question": "어떤 솔루션이 있고, 어디서 시작하나요?",
        "points": [
          "SNS 콘텐츠 분석과 자동 발행은 콘텐츠해줘",
          "법령 리서치와 검토, 법률 기반 문서 작성은 법률검토해줘",
          "배경지식이 없어도 카페24 쇼핑몰 디자인 수정과 운영이 가능한 샵지",
          "무료 병원 홈페이지와 진료 상담·예약 관리는 메디24",
          "운세로 창업·재물·동업운을 확인하고 싶을 땐 운세봄"
        ],
        "answer": "각 솔루션에서 기능을 보고 바로 시작하실 수 있습니다.",
        "href": "#solutions",
        "linkLabel": "솔루션 기능과 화면 보기"
      },
      {
        "question": "요금과 무료 이용은 어디서 확인하나요?",
        "answer": "요금제와 무료 이용 범위는 솔루션마다 다르며, 각 솔루션 사이트에서 바로 확인할 수 있습니다.",
        "href": "#solutions",
        "linkLabel": "솔루션 사이트 찾기"
      },
      {
        "question": "구축·도입 상담은 어떻게 요청하나요?",
        "answer": "아래 문의 폼에서 ‘구축 문의’나 원하는 솔루션을 골라 보내주세요. 영업일 기준 24시간 내에 답변드립니다.",
        "href": "#contact",
        "linkLabel": "문의 폼으로 이동"
      }
    ]
  },
  team: {
    heading: "팀",
    linkedinAria: "{name}의 LinkedIn 프로필 열기",
    githubAria: "{name}의 GitHub 프로필 열기",
    members: {
      gahyun: {
        name: "김가현",
        role: "공동창업자 · CEO",
        bio: "퍼스트플루크를 이끌며 솔루션의 시스템 아키텍처와 인프라를 책임집니다. 여러 AI SaaS가 안정적으로 돌아가는 기반을 직접 설계하고 운영합니다.",
      },
      eunkwang: {
        name: "신은광",
        role: "공동창업자 · CTO",
        bio: "솔루션 전반의 기술을 총괄합니다. AI에 대한 깊은 전문성을 바탕으로 프론트엔드부터 AI 모델링까지 기술 방향을 설계하고 구현을 이끕니다.",
      },
    },
  },
  contact: {
    heading: "문의",
    subtitle: "확인 후 영업일 기준 24시간 내 회신드리겠습니다.",
    productLabel: "문의 종류",
    productPlaceholder: "어떤 솔루션 관련인가요?",
    productOptions: {
      build: "구축 문의",
      "contents-haejo": "콘텐츠해줘",
      "legalize-kr": "법률검토해줘",
      shopzy: "샵지",
      medisupporter: "메디24",
      fortunebom: "운세봄",
      etc: "기타",
    },
    emailLabel: "이메일",
    messageLabel: "메시지",
    messagePlaceholder: "문의 내용을 알려주세요.",
    agreePrefix: "개인정보 수집·이용에 동의합니다.",
    agreeLink: "상세 보기",
    submitIdle: "보내기",
    submitBusy: "보내는 중…",
    successTitle: "문의가 접수되었습니다.",
    successBody: "확인 후 회신 드릴게요.",
    successReset: "새 문의 작성",
    errorRateLimited: "너무 빠르게 시도하셨어요. 잠시 후 다시 시도해주세요.",
    errorSendFailed: "전송에 실패했어요. 잠시 후 다시 시도해주세요.",
    validation: {
      emailRequired: "이메일을 입력해주세요.",
      emailInvalid: "이메일 형식이 올바르지 않아요.",
      messageRequired: "메시지를 입력해주세요.",
      messageTooLong: "메시지가 너무 길어요.",
      agreeRequired: "개인정보 수집·이용에 동의해주세요.",
      productRequired: "문의 종류를 선택해주세요.",
    },
  },
  footer: {
    flukeDefinition: "우연한 행운.",
    legalAria: "법적 고지",
    privacyLabel: "개인정보처리방침",
    business: {
      title: "사업자 정보",
      rows: [
        { id: "company", label: "상호", value: "퍼스트플루크(FIRST FLUKE)" },
        { id: "representative", label: "대표자명", value: "김가현 (Kim Gahyun)" },
        { id: "address", label: "주소", value: "서울시 관악구 조원로 25" },
        { id: "registration", label: "사업자번호", value: "711-23-02368" },
        { id: "phone", label: "유선번호", value: "010-3953-2827" },
        { id: "mailOrder", label: "통신판매업번호", value: "제 2026-서울관악-0512 호" },
      ],
    },
  },
  privacy: {
    backLink: "← FIRST FLUKE 홈으로",
    title: "개인정보처리방침",
    effectiveDate: "시행일자: 2026-05-09",
    sections: [
      {
        title: "1. 수집하는 개인정보 항목",
        body: [
          "필수 항목: 이메일, 메시지 본문",
          "자동 수집: 접속 IP, 접속 시각, 브라우저 정보(스팸 방지 목적, 단기 보관)",
        ],
      },
      {
        title: "2. 수집·이용 목적",
        body: ["문의 접수 및 회신", "스팸·악용 방지"],
      },
      {
        title: "3. 보관 기간",
        body: [
          "회신 완료 후 6개월간 보관 후 즉시 파기합니다. (회신·기록 보관 목적)",
        ],
      },
      {
        title: "4. 제3자 제공",
        body: ["원칙적으로 제공하지 않습니다."],
      },
      {
        title: "5. 처리 위탁",
        body: [
          "이메일 발송 서비스: Resend, Inc. (이메일 본문, 수신자 이메일)",
          "스팸 방지: Cloudflare, Inc. (Turnstile 토큰 검증)",
        ],
      },
      {
        title: "6. 이용자의 권리",
        body: [
          "이용자는 언제든지 본인의 개인정보 열람·정정·삭제·처리정지를 요청할 수 있습니다.",
          "요청은 홈 화면 하단의 'Contact' 섹션에 마련된 문의 양식을 통해 접수해주세요.",
        ],
      },
      {
        title: "7. 개인정보 보호 책임자",
        body: [
          "직책: 대표",
          "연락 채널: 홈 화면 하단의 'Contact' 섹션 문의 양식",
        ],
      },
      {
        title: "8. 고지의 의무",
        body: [
          "본 처리방침의 내용 추가, 삭제 및 수정이 있을 시에는 시행일 7일 전부터 홈페이지에 공지합니다.",
        ],
      },
    ],
  },
};
