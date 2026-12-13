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
      "ひとつのAIアシスタントにすべてを任せるのではなく、役割の異なる専門エージェントがひとつのチームとして働くように、",
    descriptionStrong: "私たち自身の手で設計",
    descriptionTail:
      "しました。その深さが、ソリューションの一貫した品質を支えています。",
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
    introLead: "FIRST FLUKEがオープンソースで公開するプロダクション基盤 ",
    introStrong: "fullstack-starter",
    introTail:
      " の上で、Web・モバイル・API・非同期ワーカー・データ層を分離して設計します。TypeScriptとmsgspec、自動生成クライアント、Terraform IaCをつなぐAIネイティブな開発ワークフローにより、素早い立ち上げと揺るがない拡張を両立します。",
    ctaRepo: "fullstack-starterを見る",
    topology: {
      stageAria: "fullstack-starterの5層3Dアーキテクチャトポロジー",
      tabListAria: "アーキテクチャ層を選択",
      layers: {
        edge: {
          title: "エッジ・セキュリティ境界",
          summary:
            "HTTPS暗号化、WAF、レート制限、ファイアウォールがAPIの前段で不正なトラフィックやボットを遮断します。",
        },
        clients: {
          title: "Web・モバイルクライアント",
          summary:
            "Next.js 16・React 19のWebとFlutterアプリが、Orvalとswagger_parserで自動生成された型安全なクライアントでAPIと連携します。",
        },
        api: {
          title: "API・認証・権限レイヤー",
          summary:
            "Litestarとmsgspecによる非同期APIが、OAuth PKCE、パスキー、署名付きセッション、RBAC権限境界を一貫して検証します。",
        },
        data: {
          title: "非同期ワーカー・データ層",
          summary:
            "負荷の高いAI処理や定期ジョブを専用ワーカーキューへ分離し、PostgreSQL 16・Redis 7・オブジェクトストレージが状態を安定して保持します。",
        },
        iac: {
          title: "Terraform IaC・監視基盤",
          summary:
            "インフラコードとキーレスOIDCデプロイ、リアルタイムのエラー・セキュリティ・デプロイ監視が全環境を同じ基準で保ちます。",
        },
      },
    },
    multicloud: {
      heading: "マルチクラウド無停止デプロイと最小コスト設計",
      body: "ひとつのTerraform IaCコードから、AWS・GCP・Azure・OCI、単一VMやFreemium構成まで希望のクラウドへデプロイできます。保有クレジットや規制要件に合わせて基盤を選び、初期コストを抑えながら無停止で拡張します。",
      stageAria: "マルチクラウド無停止デプロイと最小コスト弾力スケールの3Dシミュレーション",
      cloudListAria: "クラウドインフラを選択",
      modeGroupAria: "デプロイとコスト設計の表示切替",
      modeRollout: "無停止リビジョン切替",
      modeElastic: "最小コスト弾力スケール",
      replayRollout: "トラフィック切替を再生",
      modeCaptionRollout:
        "新リビジョンがヘルスチェックを通過した後にのみトラフィックを無停止で切り替え、異常時は前のリビジョンへ即座にロールバックします。",
      modeCaptionElastic:
        "コアAPIは最小インスタンスを維持してコールドスタートを防ぎ、ワーカーと負荷処理層はアイドル時にゼロ近傍まで縮小して負荷に応じて自動拡張します。",
      specLabels: {
        compute: "コンピュート・デプロイ",
        dataQueue: "データ・キュー",
        edgeSecurity: "エッジ・WAF・TLS",
        cicd: "キーレスCI/CD",
      },
      clouds: {
        aws: "AWSクレジットや既存のAWS環境を活かし、コンテナ基盤とマネージドDBを標準化したい場合に適しています。",
        gcp: "トラフィックがない時間帯にリソースをゼロ近傍まで縮小するサーバーレス構成で、初期コストを抑えながら拡張できます。",
        azure: "AzureクレジットやEntra ID環境で、KEDAによる自動スケールとFront Doorセキュリティを統合したい場合に適しています。",
        oci: "固定費を抑えたいサービスで、OCIの無料枠やコスト効率の高いコンテナ・ストレージ単価を活かしたい場合に適しています。",
        minimal: "初期検証や小規模プロダクションを、単一VM（Docker Compose）またはVercel・Supabase・Backblaze B2で最小固定費から始められます。",
      },
    },
    security: {
      heading: "6層で守るプロダクションセキュリティと監視",
      stageAria: "6層多層防御の3Dセキュリティシールド",
      listAria: "セキュリティ層を選択",
      pillars: {
        https: {
          title: "HTTPS",
          detail:
            "全区間のTLS暗号化、HSTS適用、マネージド証明書の自動更新でクライアントとサーバー間の通信経路を常時保護します。",
        },
        waf: {
          title: "WAF",
          detail:
            "エッジWAF、Cloudflare Turnstileによるボット防御、多層レート制限で悪性リクエストや自動攻撃を前段で遮断します。",
        },
        firewall: {
          title: "ファイアウォール",
          detail:
            "プライベートネットワーク隔離、内部専用のワーカーインバウンド、厳格なオリジン・IPルールで不要な外部公開を排除します。",
        },
        access: {
          title: "アクセス制御",
          detail:
            "OAuth PKCE、WebAuthnパスキー、署名付きセッション、検証失敗時に即時遮断する内部OIDC・キーガードで呼び出し元を検証します。",
        },
        authorization: {
          title: "権限制御",
          detail:
            "マルチテナント分離、ロールベースアクセス制御（RBAC）、Infisicalによる最小権限シークレット注入でデータ境界を守ります。",
        },
        observability: {
          title: "監視・運用",
          detail:
            "リアルタイムのエラー追跡、セキュリティ異常検知、デプロイ状態のテレメトリと即時アラートで運用の異常を見逃しません。",
        },
      },
    },
    closingCta: "アーキテクチャ・セキュリティ構築を相談する",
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
    body: "Medi24、Legalize Haejo、Contents Haejo、Shopzy、Fortunebomを開発・運営しているチームが直接担当します。プランナー・フロントエンド・バックエンド・QAなど専門特化したAIエージェントとともに、アイデアを使えるサービスに仕上げます。",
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
        name: "Legalize Haejo",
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
      medisupporter: {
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
          "法令リサーチとレビュー、法律に基づく文書作成はLegalize Haejo",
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
      "legalize-kr": "Legalize Haejo",
      shopzy: "Shopzy",
      medisupporter: "Medi24",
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
