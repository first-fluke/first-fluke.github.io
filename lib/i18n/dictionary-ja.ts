import type { Dictionary } from "@/lib/i18n/i18n.types";

export const DICTIONARY_JA: Dictionary = {
  header: {
    homeAria: "FIRST FLUKE ホーム",
  },
  languageSwitcher: {
    groupAria: "言語を選択",
  },
  nav: {
    sectionsAria: "セクションナビゲーション",
    backToTopAria: "ページ上部へ",
    skipToContent: "本文へスキップ",
    menuOpen: "メニューを開く",
    menuClose: "メニューを閉じる",
    mobileContact: "お問い合わせ",
    groupRun: "自社で運営",
    groupBuild: "お客様と構築",
    items: {
      about: "会社紹介",
      engineering: "エンジニアリング",
      architecture: "アーキテクチャ",
      solutions: "ソリューション",
      buildService: "サービス構築",
      buildWebsite: "ホームページ制作",
      team: "チーム",
      contact: "お問い合わせ",
    },
  },
  badge: {
    providerLabel: "AIソリューション供給企業",
    linkAria: "「モドゥの創業」選定ページを開く",
  },
  hero: {
    titleLine1: "最初の幸運を、",
    titleLine2: "ともにつくります",
    subtitleLead: "自社のAIソリューションを開発・運営するAIパートナー、",
    ctaSolutions: "ソリューションを見る",
    ctaContact: "お問い合わせ",
    mascotButtonAria: "マスコットに挨拶する",
    mascotVideoAria: "FIRST FLUKEのマスコット（カワウソ）",
    scrollHintAria: "下にスクロール",
    definition: "思いがけない幸運。",
  },
  about: {
    paragraphs: [
      "FIRST FLUKEは、2026年3月に設立されたAIソリューションパートナーです。自分たちで使うためにつくったAIソリューションで、ほかの創業者や経営者の皆さまがリスクを抑えて事業を運営できるよう支援してきました。その過程で培った技術ノウハウを活かし、お客様のウェブサイト制作も行っています。",
      "病院の問い合わせ対応、法令リサーチ、SNSコンテンツ、ショップ運営、占いなど、さまざまな分野のAIサービスを提供しています。料金や無料で利用できる範囲は、各ソリューションのサイトでご確認いただけます。",
      "複雑な技術を前面に出すのではなく、誰もが理解してすぐに使える体験を設計します。アイデアの段階から実際の利用まで、実行を重視したソリューションづくりを行います。",
      "技術そのものよりも、「なぜ必要か」「どんな体験を残すか」を先に考えます。",
    ],
  },
  oma: {
    heading: "自社開発のマルチエージェントハーネス、",
    descriptionLead:
      "ひとつのAIアシスタントにすべてを任せるのではなく、各専門エージェントがひとつのチームとして働ける",
    descriptionStrong: "環境から自ら設計",
    descriptionTail:
      "しました。その深さが、FIRST FLUKEソリューションの一貫した品質を生み出しています。",
    ctaRepo: "GitHubで見る",
    ctaDocs: "詳しく見る",
    requestLabel: "リクエスト",
    typewriterTexts: [
      "サイトを作って",
      "会員登録機能を作って",
      "予約システムを作って",
      "問い合わせフォームを作って",
    ],
    agents: [
      { tag: "プランナー", desc: "必要な画面を整理" },
      { tag: "フロントエンド", desc: "UI・コンポーネント設計" },
      { tag: "バックエンド", desc: "データ・API連携" },
      { tag: "QAレビュアー", desc: "テスト・検収" },
    ],
    closing: {
      lead: "AIネイティブな開発ワークフローを自ら設計し、その上で自社ソリューションを開発・運営しています。",
      body: "誰もがAIでコーディングできる時代に、AIとともに働く方法そのものを新たに定義し、検証しました。",
    },
    storyRequest: "予約システムを作って",
    storyScreens: ["日時の選択", "予約内容の確認", "予約完了", "管理カレンダー"],
    storyLead: "ひとつのリクエストが4つのエージェントを順に通り、成果物になります。",
    doneLabel: "検収まで終えた成果物",
  },
  architecture: {
    heading: "堅牢に拡張するアーキテクチャ",
    introLead: "FIRST FLUKEのもうひとつのオープンソースである ",
    introStrong: "fullstack-starter",
    introTail:
      " は、Web・モバイル・API・バックグラウンド処理を、検証可能なひとつの設計図の上にまとめました。AIネイティブな開発ワークフローとともに、最初のリリースを迅速かつ安全に進められます。",
    ctaRepo: "fullstack-starterを見る",
    pavilion: {
      stageAria: "fullstack-starterの4つのフロア構成を示す3D断面モデル",
      listAria: "アーキテクチャの階層を選択",
      layers: {
        clients: {
          title: "Web・モバイル",
          summary: "お客様が触れる画面です。Webとアプリが同じAPIを使います。",
        },
        api: {
          title: "API",
          summary: "ログインと権限、主要な機能をひとつの場所で処理します。",
        },
        worker: {
          title: "バックグラウンド処理",
          summary: "時間のかかるAI処理や定期ジョブを別で動かし、画面を止めません。",
        },
        data: {
          title: "データ",
          summary: "データベース、キャッシュ、ファイルストレージがサービスの状態を保管します。",
        },
      },
    },
    multicloud: {
      headingLines: ["マルチクラウド", "無停止デプロイと最小コスト設計"],
      body: "ご希望のCSPやコスト、サービスの可用性と無停止デプロイ、データ規制まで踏まえてシステムを設計します。",
      stageAria: "ゲートウェイと2棟のサーバー棟で、無停止デプロイとコスト調整を示す3Dモデル",
      cloudListAria: "デプロイ先のクラウドを選択",
      modeListAria: "デプロイ方式の表示を選択",
      clouds: {
        aws: "AWSクレジットや既存のアカウントがあれば、そのまま載せられます。",
        gcp: "GCPクレジットで軽やかに始め、実際のトラフィック分だけサーバーを動かして運用費を抑えます。",
        azure: "Azureクレジットと社内のアカウント体系をそのまま活用できます。",
        private: "無料枠の大きいOCIやサーバー1台で、固定費を最小に抑えて運用します。",
      },
      modes: {
        rollout: {
          label: "無停止デプロイ",
          detail: "新しいバージョンがヘルスチェックを通過してから、トラフィックを切り替えます。異常があれば、すぐに前のバージョンへ戻します。",
          action: "前のバージョンに戻す",
        },
        elastic: {
          label: "最小コスト設計",
          detail: "リリース初期はアイドル時のコストをほぼゼロに抑え、実際のトラフィックが増えたときだけ拡張します。",
          action: "トラフィックを増やしてみる",
        },
      },
    },
    security: {
      heading: "正門から自宅の金庫まで守る、7層のセキュリティ",
      lead: "マンションに入るときのように、リクエストは7つの関門を順に通って、はじめてデータに届きます。",
      stageAria: "マンション敷地の進入路から自宅の玄関と室内の金庫、管理事務所まで順に進む3Dセキュリティモデル",
      listAria: "セキュリティの関門を選択",
      pillars: {
        https: {
          title: "HTTPS",
          place: "専用の暗号化通路",
          detail: "やり取りするすべてのデータを暗号化し、外からは中身が見えません。",
        },
        waf: {
          title: "WAF",
          place: "正門の警備室",
          detail: "不審なリクエストや自動化された攻撃は、正門で引き返させます。",
        },
        firewall: {
          title: "ファイアウォール",
          place: "敷地の外壁",
          detail: "決められた門以外に入口はなく、内部の設備は外部から切り離します。",
        },
        access: {
          title: "アクセス制御",
          place: "共用エントランス",
          detail: "本人確認を済ませたユーザーだけが、サービスの中に入れます。",
        },
        authorization: {
          title: "権限制御",
          place: "エレベーター・自宅の玄関",
          detail: "中に入った後も、開くのは自分の階と自宅のドアだけ。他人のデータには届きません。",
        },
        e2e: {
          title: "E2E暗号化",
          place: "自宅の中の金庫",
          detail: "大切なデータは、本人の鍵でしか開かない金庫に保管します。サーバーも運営者も中身を見られません。",
        },
        observability: {
          title: "監視",
          place: "管理事務所",
          detail: "24時間すべての出入りを見守り、異常があればすぐに知らせます。",
        },
      },
    },
  },
  ai: {
    heading: "AI技術力",
    intro: "AIソリューションパートナーのFirst Flukeが、貴社のデータで予測・検出・分類モデルを学習させ、納品します。",
    predictionTab: "予測",
    detectionTab: "検出",
    classificationTab: "分類",
    signalTab: "5G電波",
    pipeTab: "下水管",
    safetyTab: "保護具",
    heartTab: "胎児心エコー",
    signal: "ドローンの測定値から屋内の5G電波強度を予測",
    signalDetail: "建物の外を飛ぶドローンの測定値だけで、全10フロアの5G電波強度を予測します。各階を回って測定することなく、電波が届かないエリアを3Dマップで確認できます。",
    signalAlt: "建物の外を飛ぶドローンの測定値から予測した、10階建てビルの各フロアの屋内5G電波強度",
    predictionGain: "従来モデル比の予測精度向上率",
    mappedFloors: "3D予測の範囲",
    floorCount: "全10階",
    strongSignal: "電波が強い",
    deadZone: "圏外エリア",
    dronePath: "ドローン経路",
    previous: "前の事例",
    next: "次の事例",
    standard: "5つの標準断面",
    attention: "AIが注目した領域",
    pipe: "下水管の欠陥を自動検出",
    joint: "継ぎ手のずれ",
    noMask: "マスク未着用",
    noVest: "ベスト未着用",
    heart: "胎児心エコーによる先天性心疾患のスクリーニング",
    heartDetail: "5つの標準断面をまとめて読み取り、医師による先天性心疾患（CHD）のスクリーニングを支援します。異常所見を10件中9件検出します。",
    recall: "異常検出の再現率",
    pipeDetail: "ブラウザで下水管の画像を開くと、6種類の欠陥の位置と範囲をその場で確認できます。端末上で解析するため、GPUサーバーの費用はかかりません。",
    accuracy: "欠陥の検出精度",
    speed: "1枚の解析時間",
    duration: "0.4秒",
    grade: "管の状態をA〜Dの等級で評価します。",
    safety: "保護具の未着用をリアルタイムで通知",
    safetyDetail: "既存の現場カメラの映像からヘルメット、マスク、安全ベストの未着用を検出し、安全管理者にすぐに知らせます。",
    alerts: "違反シーンの通知精度",
    detection: "保護具の検出精度",
    helmet: "ヘルメット",
    throughput: "T4 GPUで毎秒25枚を解析",
    cta: "AIモデルの開発を相談する",
  },
  numbers: {
    heading: "数字で証明する FIRST FLUKE",
    intro: "「モドゥの創業」の創業者{founders}人が選んだ、実績あるソリューションプロバイダー。お客様に合わせてつくるサイトのSEO・AEO・GEO最適化で、検索流入が{increase}%増加。",
    items: {
      founders: {
        label: "「モドゥの創業」でFIRST FLUKEのAIソリューションを選んだ創業者",
        source: "「モドゥの創業」集計",
      },
      products: {
        label: "自社で開発・運営しているAIソリューション",
        source: "ソリューション一覧",
      },
      stars: {
        label: "oh-my-agentのGitHubスター",
        rank: "GitHubの全オープンソースで上位{percent}%",
        source: "GitHub first-fluke/oh-my-agent",
      },
      downloads: {
        label: "oh-my-agentのnpmダウンロード数",
        source: "npm公開ダウンロード統計",
      },
      searchCase: {
        label: "FIRST FLUKEが新たに開発したホームページで伸びたGoogle AI回答の表示",
        source: "Google Search Console実測",
        linkLabel: "グラフで見る",
      },
    },
  },
  buildService: {
    heading: "サービス構築",
    lead: "自社サービスを運営するやり方そのままで、お客様のAIサービスをつくります。",
    body: "Medi24、LegalReview24、Contents Haejo、Shopzy、Fortunebomを開発・運営しているチームが直接担当します。プランナー・フロントエンド・バックエンド・QAなど専門特化したAIエージェントとともに、アイデアを使えるサービスに仕上げます。",
    proofs: {
      products: "自社で運営するAIソリューション5つ",
      harness: "自社開発のマルチエージェントハーネスoh-my-agent",
      selection: "「モドゥの創業」AIソリューション供給企業に選定",
      founders: "「モドゥの創業」で創業者{founders}人の選択により実証されたAIソリューション",
    },
    cta: "サービス構築を相談する",
    orbitAria: "FIRST FLUKEが運営するAIソリューション",
  },
  searchCase: {
    title: "FIRST FLUKEが手がけたサイト導入後の検索表示の変化",
    note: "導入後、Google AI回答での表示とChatGPTの収集・回答リクエストがそろって増えました。これは新規会員の獲得と売上に直結します。",
    initial: "導入初期",
    eightWeeks: "約8週間後",
    threeWeeks: "約3週間後",
    countValue: "{count}回",
    metrics: {
      googleViews: { title: "Google AI回答の1日あたり表示", source: "Google Search Console" },
      googleShare: { title: "Google検索表示に占めるAI回答の割合", source: "Google Search Console" },
      chatgptRequests: { title: "ChatGPT検索インデックスの収集リクエスト", source: "Cloudflare" },
      chatgptAnswers: { title: "ChatGPTの質問回答に関連するリクエスト", source: "Cloudflare" },
    },
    sourceLink: "medi-24.comで見る",
  },
  solutions: {
    heading: "ソリューション",
    subtitle: "FIRST FLUKEが自社で開発・運営するAIソリューションです。",
    openAria: "{name}のサイトを開く（外部リンク）",
    viewCta: "サイトを見る",
    carouselDotAria: "{index}番目のソリューションを表示",
    items: {
      "contents-haejo": {
        name: "Contents Haejo",
        tagline: "SNS運用の「今日は何を投稿する？」を解決",
        category: "クリエイター・コンテンツ",
        features: [
          "チャネルのボイスを学習し、毎日の投稿ネタを提案",
          "本文を入れるだけでカードニュースのスライドまで自動生成",
          "投稿・予約・返信をひとつの場所で管理",
        ],
      },
      "legalize-kr": {
        name: "LegalReview24",
        tagline: "法令データを分析・比較するAIリサーチツール",
        category: "規制・法令",
        features: [
          "膨大な法令・条文データをAIが分析",
          "条文間の比較で規制リスクを素早く把握",
          "リサーチ結果を整理された形で提供",
        ],
      },
      shopzy: {
        name: "Shopzy",
        tagline: "会話ひとつで運営するCafe24ショップAIエージェント",
        category: "Eコマース・運営",
        features: [
          "会話だけでショップのデザイン・スキンを即時修正（RAGベース）",
          "商品・注文・在庫をチャットで照会し、その場で修正",
          "すべての修正は自動バックアップされ、いつでもロールバック可能",
        ],
      },
      medi24: {
        name: "Medi24",
        tagline: "病院の問い合わせ・予約・AIによる返信作成を一元管理",
        category: "医療 · カスタマーサポート",
        features: [
          "カカオトーク・NAVER・オンラインの問い合わせをひとつの相談トレイに集約",
          "承認済みの院内マニュアルに基づくAIの返信案をスタッフが確認して送信",
          "相談から予約までをカレンダーで管理",
        ],
      },
      fortunebom: {
        name: "Fortunebom",
        tagline: "四柱推命・紫微斗数・タロット・西洋占星術を網羅したAI占いサービス",
        category: "ライフ · 占い",
        features: [
          "生年月日時をもとにした高精度な万年暦による四柱推命・紫微斗数の命盤分析",
          "西洋占星術のホロスコープとインタラクティブなタロットカードリーディング",
          "今日の運勢から相性、復縁、人生の大運の流れまで網羅したAIレポート",
        ],
      },
    },
  },
  websiteProjects: {
    heading: "ホームページ制作",
    lead: "検索エンジンとAIアシスタントが読み取りやすいホームページをつくります。",
    subtitle: "代表が自ら開発し、直接やり取りします。決める人とつくる人が同じなので、返答も修正もスピーディーです。",
    contactCta: "制作のご相談",
    items: {
      jiinfabric: {
        name: "Jiin Fabric",
        tagline: "カーテン・ブラインド・寝具・ホームファブリック専門店「Jiin Fabric」の公式サイト",
        category: "ホームファブリック・ブランドサイト",
        features: [
          "商品・施工事例・ガイドをひとつにまとめたブランドサイト",
          "訪問採寸の見積もり依頼とカカオトークでの問い合わせに対応",
          "直営店の案内と、ホテル・病院・ペンション向けB2B納品の紹介",
        ],
      },
    },
  },
  faq: {
    "heading": "よくある質問",
    "items": [
      {
        "question": "どんなソリューションがあり、どこから始めればよいですか？",
        "points": [
          "SNSコンテンツの分析と自動投稿はContents Haejo",
          "法令リサーチとレビュー、法律に基づく文書作成はLegalReview24",
          "予備知識がなくてもCafe24ショップのデザイン修正と運営ができるShopzy",
          "無料の病院ホームページと診療相談・予約管理はMedi24",
          "起業・金運・共同事業運を占いで確かめたいときはFortunebom"
        ],
        "answer": "各ソリューションで機能を確認して、すぐに始められます。",
        "href": "#solutions",
        "linkLabel": "機能と画面を見る"
      },
      {
        "question": "料金や無料で使える範囲はどこで確認できますか？",
        "answer": "料金プランと無料で使える範囲はソリューションごとに異なり、各ソリューションのサイトですぐに確認できます。",
        "href": "#solutions",
        "linkLabel": "ソリューションのサイトを探す"
      },
      {
        "question": "サービス構築や導入の相談はどうすればよいですか？",
        "answer": "下のお問い合わせフォームで「構築のご相談」またはソリューションを選んで送信してください。営業日24時間以内にご返信します。",
        "href": "#contact",
        "linkLabel": "問い合わせフォームへ"
      }
    ]
  },
  team: {
    heading: "チーム",
    portraitAlt: "{name}のプロフィールイラスト",
    linkedinAria: "{name}のLinkedInプロフィールを開く",
    githubAria: "{name}のGitHubプロフィールを開く",
    members: {
      gahyun: {
        name: "キム・ガヒョン",
        role: "共同創業者 · CEO",
        bio: "FIRST FLUKEを率い、ソリューションのシステムアーキテクチャとインフラを担います。複数のAI SaaSが安定して稼働する基盤を自ら設計・運用します。",
      },
      eunkwang: {
        name: "シン・ウングァン",
        role: "共同創業者 · CTO",
        bio: "ソリューション全体の技術を統括。AIへの深い専門性をもとに、フロントエンドからAIモデリングまで技術の方向性を描き、エンジニアリングをリードします。",
      },
    },
  },
  contact: {
    heading: "お問い合わせ",
    subtitle: "確認のうえ、営業日24時間以内にご返信いたします。",
    productLabel: "お問い合わせ種別",
    productPlaceholder: "どのソリューションに関するお問い合わせですか？",
    productOptions: {
      build: "構築のご相談",
      "contents-haejo": "Contents Haejo",
      "legalize-kr": "LegalReview24",
      shopzy: "Shopzy",
      medi24: "Medi24",
      fortunebom: "Fortunebom",
      etc: "その他",
    },
    emailLabel: "メールアドレス",
    messageLabel: "メッセージ",
    messagePlaceholder: "お問い合わせ内容をご記入ください。",
    agreePrefix: "個人情報の収集・利用に同意します。",
    agreeLink: "詳細を見る",
    submitIdle: "送信",
    submitBusy: "送信中…",
    successTitle: "お問い合わせを受け付けました。",
    successBody: "確認のうえ、ご返信いたします。",
    successReset: "新しいお問い合わせを作成",
    errorRateLimited:
      "短時間に送信が集中しています。しばらくしてからもう一度お試しください。",
    errorSendFailed:
      "送信に失敗しました。しばらくしてからもう一度お試しください。",
    validation: {
      emailRequired: "メールアドレスを入力してください。",
      emailInvalid: "メールアドレスの形式が正しくありません。",
      messageRequired: "メッセージを入力してください。",
      messageTooLong: "メッセージが長すぎます。",
      agreeRequired: "個人情報の収集・利用に同意してください。",
      productRequired: "お問い合わせ種別を選択してください。",
    },
  },
  footer: {
    flukeDefinition: "思いがけない幸運。",
    legalAria: "法的情報",
    privacyLabel: "プライバシーポリシー",
    business: {
      title: "事業者情報",
      rows: [
        { id: "company", label: "商号", value: "퍼스트플루크(FIRST FLUKE)" },
        { id: "representative", label: "代表者名", value: "キム・ガヒョン（Kim Gahyun）" },
        { id: "address", label: "住所", value: "ソウル特別市冠岳区チョウォン路25" },
        { id: "registration", label: "事業者登録番号", value: "711-23-02368" },
        { id: "phone", label: "電話番号", value: "+82-10-3953-2827" },
        { id: "mailOrder", label: "通信販売業届出番号", value: "제 2026-서울관악-0512 호" },
      ],
    },
  },
  privacy: {
    backLink: "← FIRST FLUKE ホームへ戻る",
    title: "プライバシーポリシー",
    effectiveDate: "施行日: 2026-05-09",
    sections: [
      {
        title: "1. 収集する個人情報の項目",
        body: [
          "必須項目: メールアドレス、メッセージ本文",
          "自動収集: 接続IPアドレス、接続日時、ブラウザ情報（スパム防止目的、短期間のみ保管）",
        ],
      },
      {
        title: "2. 収集・利用の目的",
        body: ["お問い合わせの受付および返信", "スパム・不正利用の防止"],
      },
      {
        title: "3. 保管期間",
        body: [
          "返信完了後6か月間保管し、その後直ちに破棄します。（返信・記録保管目的）",
        ],
      },
      {
        title: "4. 第三者への提供",
        body: ["原則として提供しません。"],
      },
      {
        title: "5. 処理の委託",
        body: [
          "メール送信サービス: Resend, Inc.（メール本文、受信者メールアドレス）",
          "スパム防止: Cloudflare, Inc.（Turnstileトークン検証）",
        ],
      },
      {
        title: "6. 利用者の権利",
        body: [
          "利用者はいつでも、ご自身の個人情報の閲覧・訂正・削除・処理停止を請求できます。",
          "ご請求は、ホーム画面下部の「Contact」セクションにあるお問い合わせフォームからお送りください。",
        ],
      },
      {
        title: "7. 個人情報保護責任者",
        body: [
          "役職: 代表",
          "連絡窓口: ホーム画面下部の「Contact」セクションのお問い合わせフォーム",
        ],
      },
      {
        title: "8. 告知義務",
        body: [
          "本ポリシーの内容に追加・削除・修正がある場合は、施行日の7日前からホームページにて告知します。",
        ],
      },
    ],
  },
};
