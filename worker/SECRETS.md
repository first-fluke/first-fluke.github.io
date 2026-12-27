# firstfluke-contact Worker — 환경변수 · 시크릿 · 바인딩 레퍼런스

이 문서는 **신규 운영자가 이 문서만 보고 `firstfluke-contact` Worker를 배포·운영**할 수 있도록 모든 설정 항목을 한 곳에 정리한다. 변수(`[vars]`)는 `wrangler.toml`에 평문으로 기입하고, 시크릿은 반드시 `wrangler secret put` CLI로만 등록한다. KV namespace와 Rate Limiting binding은 아래 명령 시퀀스를 순서대로 실행해야 활성화된다.

> **역할 (design 013 Phase 4 이후)**
> 이 Worker는 **엣지 방어 + 재시도 그물망**만 담당한다. CORS · honeypot · Turnstile · rate limit을 통과한 요청을 dahaejo 플랫폼의 ingest API(`POST /v1/support/inquiries`)로 넘기고, 그쪽이 authoritative row(`public.support_inquiries`)와 GitHub Issue(best-effort)를 모두 소유한다.
> Worker가 직접 GitHub Issue를 만들던 시절의 GitHub App 인증(`GH_APP_ID` / `GH_APP_PRIVATE_KEY` / `TOKEN_CACHE`)과 product→repo 라우팅(`PRODUCT_ROUTES`)은 **전부 제거되었다.** product별 라우팅은 이제 API의 `support_products` 테이블이 해결한다.

---

## 1. `[vars]` — wrangler.toml 기입 항목

| 변수 | 타입 | 예시 | 설명 |
|---|---|---|---|
| `ALLOWED_ORIGINS` | `string` (콤마 구분) | `https://firstfluke.com,https://www.firstfluke.com` | POST 허용 출처. 누락, null 또는 목록 밖의 Origin은 Worker가 403으로 거부 |
| `RESEND_FROM` | `string` | `FIRST FLUKE <contact@mail.firstfluke.com>` | 운영자 알람 메일의 발신자 (Resend verified 도메인) |
| `INGEST_API_URL` | `string` | `https://haejo-api.firstfluke.com/v1/support/inquiries` | dahaejo ingest API 엔드포인트. 미설정 시 요청이 502 `queue_unavailable`로 fail-fast |
| `HONEYPOT_SURGE_UNIQUE_IPS` | `string` (정수) | `50` | 대량 탐색 즉시 경보 임계값(슬라이딩 창 내 서로 다른 IP 수 초과 시 1회 경보, `0`이면 비활성화) |
| `HONEYPOT_SURGE_WINDOW_SECONDS` | `string` (정수) | `600` | 대량 탐색 판정 슬라이딩 창 길이(초, 기본 10분) |

---

## 2. Secrets — CLI 전용 등록 항목

| secret | 필수여부 | 설명 |
|---|---|---|
| `SUPPORT_INGEST_SECRET` | **필수** | ingest API의 `X-Internal-Secret` 게이트용 전용 시크릿. API쪽 `settings.SUPPORT_INGEST_SECRET`과 **정확히 일치**해야 한다. api↔worker 내부 RPC용 `INTERNAL_API_SECRET`과 **다른 값** — Worker가 털려도 피해 범위가 "가짜 문의 제출"로 한정된다. 미설정 시 502 `queue_unavailable` |
| `OPS_ALERT_TO` | **필수** | dead-letter 24h 임계 알람을 받을 운영자 이메일 (PII이므로 vars가 아닌 secret) |
| `RESEND_API_KEY` | **필수** | Resend API Key (`re_...`). `firstfluke-ops-alert` 전용 키, Sending access만 부여. 미설정 시 dead-letter 알람만 스킵되고 본 파이프라인은 정상 동작 |
| `TURNSTILE_SECRET_KEY` | 선택 | Cloudflare Turnstile site secret. 미설정 시 검증을 grace skip하고 `console.warn` 1회 출력 (개발·스테이징 환경용) |
| `SECURITY_ALERTS_DISCORD_WEBHOOK_URL` | 허니팟 필수 | dahaejo와 같은 Discord #security-alerts 웹훅. 미설정 시 허니팟은 동작하고 카드만 보내지 않는다 |
| `HONEYPOT_ALLOW_IPS` | 선택 | 점수·차단에서 빼는 IP(사무실 등), 쉼표 구분. 카드는 `[허용 IP]`로 계속 온다 |
| `HONEYPOT_SIGNING_KEY` | 선택 | 카나리·PoW 서명 키. 미설정 시 `SUPPORT_INGEST_SECRET`에서 도메인 분리로 파생한다 |

---

## 3. KV Bindings

| binding 이름 | 용도 | TTL 정책 |
|---|---|---|
| `DEAD_LETTER` | ingest API의 일시적 오류로 POST 3회 실패 시 페이로드 영구 적재 | TTL 없음 (영구 보존) — Cron이 폴링·재시도 후 성공 시 `kv.delete` |

`wrangler.toml` 기입 예시:

```toml
[[kv_namespaces]]
binding = "DEAD_LETTER"
id = "<DEAD_LETTER_KV_ID>"
```

---

## 4. 속도 제한과 추적

- `RATE_LIMIT_BURST`는 엣지별로 IP당 60초에 5건을 허용한다.
- `CONTACT_LIMITS`는 전 지역과 제품이 공유하는 SQLite Durable Object다. 배포 시 `contact-limits-v1` 마이그레이션을 포함한다. 최근 1분과 24시간 동안 IP당 각각 3건, 10건을 허용하고 전체 합계는 최근 1분에 10건, 1시간에 40건으로 제한한다.
- IP는 `CF-Connecting-IP`만 읽는다. 기존 API와 같은 SHA-256 앞 12자리와 시각을 저장하고 24시간이 지난 기록은 다음 요청 또는 유휴 알람에서 지운다. 기존 KV의 평문 IP 카운터는 기존 TTL에 따라 만료된다.
- Workers Logs의 `[contact] POST`에서 국가와 ASN을 확인하고 `requestId`로 처리 기록과 연결한다.

---

## 4.5 허니팟 (`src/honeypot/`)

- **미끼 경로**: `/.env*`, `/.git/*`, `/wp-login.php`, `/wp-admin`, `/xmlrpc.php`, `/backup.zip`, `/db.sql`, `/config.json`, `/openapi.json`, `/docs`, `/api`, `/admin`, `/phpmyadmin`. workers.dev에서는 모든 경로가 Worker로 온다. firstfluke.com에서는 `wrangler.toml`의 `routes`에 적힌 `/api*`만 Worker로 오고, 나머지 미끼 경로는 firstfluke.com 존의 Cloudflare WAF Custom Rule이 Worker 실행 전에 막는다. 스캐너가 계정 공용 Workers 한도(하루 100,000건)를 쓰지 않게 하기 위해서다. `www`는 존 리디렉션 규칙이 firstfluke.com으로 301을 보내므로 경로가 필요 없다. 그 밖의 사이트 요청은 GitHub Pages로 바로 간다.
- **경로 삭제 반영**: `routes`에서 뺀 경로는 OAuth 로그인이나 All Zones 권한 토큰으로 `wrangler deploy`할 때만 Cloudflare에서도 지워진다. 권한이 좁은 토큰이면 `have not been deleted` 경고만 나오고 남으므로, 대시보드 Workers → firstfluke-contact → Settings → Domains & Routes에서 직접 지운다.
- **가짜 응답과 카나리**: `.env`·`.git/config`·`db.sql`·`config.json`·`/docs`·`backup.zip`에 요청 IP 전용 카나리(`ffk_live_…`, `cn_…`)를 심는다. 카나리가 헤더(Basic 포함)·URL·본문·문의 폼에 다시 나타나면 발급 IP와 함께 즉시 카드를 보낸다.
- **PoW 사다리**: `/admin`·`/docs`·`/backup.zip`·`/phpmyadmin`은 단계마다 어려워지는 SHA-256 퍼즐을 낸다. 한 단계를 풀면 `202` + `Retry-After` + 폴링 URL을 주고, 기다린 뒤 폴링하면 다음 단계 퍼즐이 나온다(대기 `HONEYPOT_POW_WAITS` = 5·15·30·60·120·180·300초). 마지막 단계 뒤에는 99%에서 "무결성 검증"을 끝없이 요구한다. 진행률, 남은 단계, 부분 결과는 시드 기반 가짜 값이고, 3단계부터 카나리 임시 키를 준다.
- **측정 속도 기반 난이도**: 풀이마다 해시율(2^난이도 ÷ 실제 풀이 시간)을 재고 체인(토큰)·IP·헤더 지문(HFP)에 기록한다. 다음 단계 난이도는 `round(log2(해시율 × 목표 시간))`이다. 목표 시간은 `HONEYPOT_POW_TARGETS` = 1분·5분·20분·1시간·3시간이고, 최대는 `HONEYPOT_POW_MAX_BITS` = 40비트다. 42 MH/s 기준으로 31·34·36·37·39비트가 된다. 측정이 없으면 `HONEYPOT_POW_LADDER`(20·22·24·26·28)가 하한이다. 체인의 이전 단계보다 낮아지지 않는다. 비브라우저 UA(Python-urllib 등)나 2 MH/s를 넘게 측정된 HFP는 `fast_native`로 분류하고, 측정 전이라도 `HONEYPOT_POW_NATIVE_HPS`(기본 42 MH/s)로 첫 단계부터 계산한다. 퍼즐 유효시간은 목표 시간의 2배이고 10분에서 24시간 사이다.
- **같은 대상 재방문과 비용**: 같은 IP·HFP·다시 쓴 작업 체인은 이전 최고 단계부터 시작하고 단계는 내려가지 않는다. 서버 비용은 요청당 HMAC 한 번과 풀이 확인용 SHA-256 한 번이다. 버스트 제한에 걸리거나 열린 퍼즐이 6개를 넘으면 원장을 건드리지 않고 최고 단계를 준다.
- **기록**: 로그 `security.honeypot.pow`와 Discord 카드에 아래를 남긴다.
  - step·diff·목표 시간(target_s)·실제 풀이 시간(elapsed_ms)·wait_ms
  - 측정 해시율(hps·ip_hps·hfp_hps·chain_hps)과 HFP 분류(hfp_class)
  - IP·HFP·체인별 계산 시간·대기 시간·요청 수 합계
- **점수·지연·차단**: IP별 기록은 `CONTACT_LIMITS` 클래스의 `hp:<키드 IP 태그>` 객체에 둔다(새 클래스·마이그레이션 없음, 7일 보관). 민감 미끼 30점, 정찰 10~20점, 카나리 재사용 100점이고 시간당 10점씩 줄어든다. 100점이면 2시간 차단(재차단마다 2배, 최대 24시간)되고 차단 중 미끼는 403, 문의는 가짜 접수가 된다. 미끼 응답은 점수에 비례해 최대 `HONEYPOT_TARPIT_MAX_MS`(기본 8초) 지연된다. 연결을 붙잡는 지연은 isolate당 동시 24개까지이고, 그보다 많으면 바로 응답한다. 기록 쓰기는 `RATE_LIMIT_BURST`의 `hp:ip:*` 키로 IP당 분당 5회로 제한한다.
- **문의 폼 봇 판정**: 숨은 칸(`_hp`), 2.5초 미만 제출(`_t`), 사이트 폼이 막는 탐색용 주소, 공격자 표식(`qa-probe`, `qm12345`, 이메일 끝 유닉스 시각), 카나리, 차단·반복 IP, 다른 IP에서 걸린 같은 문구, Turnstile 실패. 하나라도 걸리면 정상과 같은 `200 {"ok":true}`를 주고 dahaejo로 넘기지 않는다. siteverify 장애는 봇으로 보지 않고 기존처럼 401이다.
- **Discord 알림 경로 (바로 알림 vs 하루 요약)**: 차단·지연·가짜 응답·신고 자료 수집(Workers Logs) 동작은 그대로 유지하고 알림 경로만 분리한다.
  - **바로 알림**: ① 가짜 운영 키(`ffk_live_*`) 실제 재사용 포획, ② 카나리 토큰을 다른 IP에서 교차 재사용, ③ PoW 단계 풀이, ④ 차단된 IP·지문의 가입/결제 시도(문의 폼 워커에는 해당 경로 없음, 분류 정책 공통 적용), ⑤ 최근 `HONEYPOT_SURGE_WINDOW_SECONDS`(기본 10분) 내 서로 다른 IP가 `HONEYPOT_SURGE_UNIQUE_IPS`(기본 50개)를 초과할 때 `"대량 탐색 시작"` 1회(종료될 때까지 재발송 안 함).
  - **하루 요약 (매일 09:00 KST)**: `/.env`·`/.git`·`wp-login` 단발 스캔, `[관찰]` 등급, 자동 차단 및 이미 차단된 IP의 재탐색, 일반 문의 폼 가짜 접수는 바로 알리지 않고 기존 `CONTACT_LIMITS` Durable Object의 `hp:digest` 객체에 일별(KST) 집계해 매일 09:00 KST(`0 0 * * *` UTC) `#security-alerts`로 카드 1장을 보낸다(0건이어도 발송). 카드에 건수·고유 IP·국가/대역 상위 3·상위 IP·상위 경로·바로 알림 건수를 담고 상세는 Workers Logs와 기존 신고 자료 수집 경로에 남긴다.

### 차단 해제

1. 즉시: `HONEYPOT_ALLOW_IPS`에 IP를 넣는다. 다음 요청부터 점수·차단에서 빠지고 기존 차단도 풀린다.
   ```bash
   printf '%s' "203.0.113.10" | env -u CLOUDFLARE_API_TOKEN npx wrangler secret put HONEYPOT_ALLOW_IPS
   ```
2. 기다리기: 차단은 2시간 뒤 저절로 풀리고, 점수는 시간당 10점씩 줄어든다.

---

## 5. Cron Triggers

```toml
[triggers]
crons = ["*/5 * * * *", "0 0 * * *"]
```

- `*/5 * * * *`: 5분마다 `scheduled` handler가 실행되어 `DEAD_LETTER` KV를 폴링·재시도하고, `firstFailedAt` 기준 24h 초과 항목에 운영자 알람을 발송한다. 또한 09:00~09:30 KST 사이에는 미발송 일일 보안 요약의 재시도 그물망 역할을 한다.
- `0 0 * * *` (09:00 KST): 전날(KST) 허니팟 집계(`hp:digest`)를 읽어 `#security-alerts`에 일일 요약 카드 1장을 멱등 발송한다(0건이어도 1줄 발송).

4xx(429 포함) 응답은 영구 오류로 간주하여 엔트리를 드롭한다. 5xx / 네트워크 오류만 계속 재큐잉된다.

---

## 6. Wrangler / Runtime 요건

| 항목 | 요구 버전/값 | 비고 |
|---|---|---|
| `wrangler` | `>= 4.36.0` | `[[ratelimits]]` 블록 GA 요건 (2025-09-19) |
| `compatibility_date` | `2025-05-01` 이상 | — |
| `compatibility_flags` | `["nodejs_compat"]` | — |

---

## 7. Wrangler 명령 시퀀스

아래 명령을 **순서대로** 실행한다. `worker/` 디렉토리 기준.

```bash
# 1. KV namespace 생성 (출력된 id를 wrangler.toml에 기입)
wrangler kv namespace create DEAD_LETTER

# 2. Secrets 등록 (interactive prompt로 값 입력)
wrangler secret put SUPPORT_INGEST_SECRET   # API의 동일 시크릿과 일치해야 함
wrangler secret put OPS_ALERT_TO
wrangler secret put RESEND_API_KEY
# Pages에 NEXT_PUBLIC_TURNSTILE_SITE_KEY를 반영한 후에만 실행
wrangler secret put TURNSTILE_SECRET_KEY
# 허니팟 카드 웹훅 (dahaejo-api의 security-alerts-discord-webhook-url과 같은 값)
wrangler secret put SECURITY_ALERTS_DISCORD_WEBHOOK_URL

# 3. wrangler.toml에 vars 기입 (평문 — 시크릿 아님)
#    ALLOWED_ORIGINS, RESEND_FROM, INGEST_API_URL

# 4. 배포
wrangler deploy
```

> **vars는 wrangler.toml에, secrets는 CLI로만.** `wrangler.toml`에 시크릿 값을 직접 기입하지 않는다.

---

## 8. Product 카탈로그

product 목록의 SSOT는 두 곳이며 **site가 API의 부분집합이어야 한다.**

| 계층 | 위치 | 역할 |
|---|---|---|
| 폼 / Worker 검증 | `lib/contact/products.ts` `PRODUCT_IDS` | 드롭다운 옵션 + zod enum (사이트와 Worker가 같은 파일을 공유) |
| 라우팅 / 브랜딩 | dahaejo `public.support_products` | slug → label / service / 답변 envelope. **여기 없는 slug는 API가 422로 거부** |

전 product의 문의는 **`first-fluke/dahaejo` 한 repo**에 쌓이고, 구분은 GitHub 라벨 `contact` + `<slug>`로만 한다. product별 repo 분기는 존재하지 않는다 (API의 `GITHUB_INQUIRY_REPO_OWNER` / `GITHUB_INQUIRY_REPO_NAME` 고정값).

현재 slug: `place-haejo`, `contents-haejo`, `legalize-kr`, `shopzy`, `etc`

> **product 추가 시 순서를 지킬 것.** `support_products`에 row를 먼저 넣고, 그다음 `PRODUCT_IDS`에 추가한다. 순서를 뒤집으면 그 사이 제출된 문의는 API가 422를 반환하고 Worker가 영구 오류로 판단해 **재시도도 dead-letter도 없이 유실된다.** (`oma`가 실제로 이 상태였다.)

---

## 9. 최초 배포 체크리스트

1. `wrangler --version` 출력이 `4.36.0` 이상인지 확인
2. `wrangler kv namespace create DEAD_LETTER` 실행 후 출력된 id를 `wrangler.toml`에 기입
3. `wrangler.toml`에 `compatibility_flags = ["nodejs_compat"]`, `RATE_LIMIT_BURST`, `CONTACT_LIMITS`, `[[migrations]]`, `[triggers]` crons 확인
4. `wrangler secret put SUPPORT_INGEST_SECRET` — dahaejo API에 설정된 값과 동일하게
5. `wrangler secret put OPS_ALERT_TO` / `RESEND_API_KEY` 등록
6. `wrangler deploy` 실행 후 배포 URL 확인
7. GitHub Actions 저장소 변수 `NEXT_PUBLIC_CONTACT_API_URL`에 해당 URL을 설정하고 `NEXT_PUBLIC_TURNSTILE_SITE_KEY`에 공식 도메인용 공개 키를 설정해 Pages를 배포한다.
8. 폼에 위젯이 표시된 후 같은 위젯의 비밀 키를 `wrangler secret put TURNSTILE_SECRET_KEY`로 등록한다. 키를 먼저 등록하면 위젯이 없는 폼은 401로 거부된다.
9. Worker 디렉터리에서 `bun run test`로 모의 요청을 검증한다. 운영 수신은 Workers Logs와 어드민 콘솔에서 확인한다.

---

## 10. 롤백

허니팟은 Durable Object 마이그레이션을 추가하지 않으므로 `wrangler rollback`으로 이전 버전에 돌아갈 수 있다. 다만 `routes`는 버전에 묶이지 않아 롤백 뒤에도 남는다. 이전 코드는 미끼 경로 GET에 405를 주므로, 완전히 되돌리려면 대시보드 Workers → firstfluke-contact → Settings → Domains & Routes에서 `firstfluke.com/api*` 경로를 지운다.

```bash
env -u CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID=55871c9e7f56e9d62be4bf4186c55a14 \
  npx wrangler rollback <이전 버전 ID> --message "rollback honeypot"
```
