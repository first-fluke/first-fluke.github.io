import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

const PATH = "/ichesori/privacy/";
const TITLE = "이체소리 개인정보처리방침 · FIRST FLUKE";
const DESCRIPTION = "이체소리 앱이 입금 알림, 광고, 구독 결제에서 다루는 정보와 보관·삭제 방법을 안내합니다.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE.url}${PATH}` },
  robots: { index: false, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}${PATH}`,
    locale: "ko_KR",
  },
};

type Table = { head: string[]; rows: string[][] };

function DataTable({ head, rows }: Table) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm leading-relaxed">
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="border-b border-[var(--color-border)] px-3 py-2 font-semibold text-[var(--color-primary)]">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) => (
                <td key={`${row[0]}-${index}`} className="border-b border-[var(--color-border)] px-3 py-2 align-top text-[var(--color-fg)]">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-[var(--color-primary)]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--color-fg)]">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-2 hover:text-[var(--color-primary)]" rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

export default function IchesoriPrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-20 md:px-12 md:py-28">
      <Link href="/" className="text-sm text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-primary)]">
        ← FIRST FLUKE 홈으로
      </Link>

      <h1 className="mt-6 text-3xl font-bold text-[var(--color-primary)] md:text-4xl">이체소리 개인정보처리방침</h1>
      <p className="mt-3 text-sm text-[var(--color-fg-muted)]">시행일자: 2026-12-20 · 운영자: 퍼스트플루크(FIRST FLUKE)</p>

      <div className="mt-8 space-y-3 text-[15px] leading-relaxed text-[var(--color-fg)]">
        <p>
          이체소리(이하 &quot;앱&quot;)는 계좌이체 입금 알림을 소리로 읽어 주는 안드로이드 앱입니다.{" "}
          <strong>입금 정보(알림 내용과 입금 기록)는 휴대폰 밖으로 나가지 않습니다.</strong> 운영자는 서버를 두지 않으며,
          이용자의 알림 내용이나 입금 기록을 받거나 보관하지 않습니다. 구독하지 않은 이용자가 광고를 볼 때는 광고 제공자인
          Google이 광고 ID 같은 기기 정보를 수집합니다(3항).
        </p>
      </div>

      <div className="mt-12 space-y-10">
        <Section title="1. 앱이 다루는 정보">
          <DataTable
            head={["정보", "어디서", "왜", "어디에 두나"]}
            rows={[
              [
                "은행 앱 푸시 알림, 입출금 문자 알림의 내용",
                "이용자가 허용한 알림 읽기 권한",
                "입금인지 판단하고 보낸 사람 이름과 금액을 찾기 위해",
                "저장하지 않음. 휴대폰 메모리에서 바로 처리한 뒤 버림",
              ],
              [
                "입금 기록: 보낸 사람 이름, 금액, 받은 시각, 은행 구분",
                "위 알림에서 찾은 입금",
                "오늘 합계와 지난 기록을 보여 주기 위해",
                "이 휴대폰의 앱 전용 저장 공간. 백업·기기 간 이전에서 제외",
              ],
              [
                "앱 설정과 상태: 영업 중/종료, 소리 크기, 말하는 속도, 무음 모드에서도 울리기, 구독 여부 표시, 광고를 본 날짜, 첫 설정을 마쳤는지",
                "이용자 입력, 앱 동작",
                "앱 동작",
                "이 휴대폰의 앱 전용 저장 공간. 백업·기기 간 이전에서 제외",
              ],
            ]}
          />
          <Bullets
            items={[
              "은행 입금이 아닌 알림(다른 앱, 메신저 대화, 출금·결제·광고 알림 등)은 읽자마자 버리고 저장하지 않습니다.",
              "앱은 문자 메시지 읽기 권한(READ_SMS, RECEIVE_SMS)을 쓰지 않습니다. 메시지 앱이 띄운 알림만 읽습니다.",
              "앱은 위치, 연락처, 사진을 다루지 않습니다. 광고 식별자는 광고 SDK만 다룹니다(3항).",
            ]}
          />
        </Section>

        <Section title="2. 외부 전송">
          <Bullets
            items={[
              "알림 내용과 입금 기록은 휴대폰 밖으로 보내지 않습니다. 앱에는 이를 보내는 기능이 없고, 광고 SDK를 포함한 어떤 외부 서비스에도 넘기지 않습니다.",
              "입금 기록과 앱 설정은 Android 백업에서 빠집니다. Google 계정의 클라우드 백업에도, 새 휴대폰으로 옮기는 기기 간 이전에도 들어가지 않습니다.",
              "은행 알림 해석 규칙을 나중에 새 파일로 갱신할 수 있도록 구조를 두었습니다. 이 기능을 켜더라도 공개된 규칙 파일을 내려받기만 하며, 이용자 정보는 요청에 담기지 않습니다.",
              "소리 읽기는 휴대폰에 설치된 텍스트 음성 변환(TTS) 엔진이 처리합니다. 앱은 엔진이 인터넷 연결 없이 쓸 수 있다고 표시한 한국어 음성(휴대폰에 내려받은 음성)만 씁니다. 읽을 문장(보낸 사람 이름과 금액)을 서버로 보내 읽는 인터넷 음성은 쓰지 않습니다. 그런 한국어 음성이 휴대폰에 없으면 소리를 내지 않고, 한국어 음성 데이터를 내려받도록 안내합니다. 엔진 자체의 처리 방식은 해당 엔진 제공자(예: Google 음성 인식 및 합성)의 방침을 따릅니다.",
            ]}
          />
        </Section>

        <Section title="3. 광고 (구독하지 않은 경우)">
          <Bullets
            items={[
              "구독하지 않은 이용자는 영업을 시작할 때 보상형 동영상 광고 한 편을 끝까지 보고 그날 밤 12시(휴대폰 시각)까지 소리 안내를 쓸 수 있습니다. 광고를 불러오지 못하면 그날은 광고 없이 소리 안내를 켭니다.",
              "구독자에게는 광고를 보여 주지 않습니다. 메인 화면과 기록 화면에는 광고가 없고, 배너·전면 광고도 없습니다.",
              "광고는 Google AdMob(Google Mobile Ads SDK)이 제공합니다. 광고를 불러오고 보여 줄 때 SDK가 아래 정보를 수집해 Google에 보냅니다. 전송 중에는 암호화(TLS)됩니다.",
            ]}
          />
          <DataTable
            head={["정보", "용도"]}
            rows={[
              ["기기 식별자: Android 광고 ID, 앱 세트 ID, (해당하면) 휴대폰에 로그인된 계정과 관련된 식별자", "광고 제공, 분석, 부정 행위 방지"],
              ["IP 주소(대략적인 위치를 추정하는 데 쓰일 수 있음)", "광고 제공, 분석, 부정 행위 방지"],
              ["광고와의 상호작용: 앱 실행, 탭, 영상 시청", "광고 제공, 분석, 부정 행위 방지"],
              ["진단 정보: 비정상 종료 기록, 실행 시간, 멈춤 빈도, 에너지 사용량", "광고 제공, 분석, 부정 행위 방지"],
            ]}
          />
          <Bullets
            items={[
              "앱은 광고 요청에 키워드, 콘텐츠 주소, 맞춤 타기팅 값을 넣지 않습니다. 입금 정보, 보낸 사람 이름, 금액은 어떤 형태로도 광고 SDK에 넘기지 않습니다.",
              "법이 동의를 요구하는 지역(유럽경제지역, 영국 등)에서는 Google의 동의 도구(UMP)로 먼저 동의를 묻고, 앱 설정 화면의 \"광고 개인정보 설정\"에서 바꿀 수 있습니다.",
              "광고 ID는 휴대폰 설정의 광고 메뉴에서 재설정하거나 삭제할 수 있습니다.",
              <>
                Google의 처리에는 <External href="https://policies.google.com/privacy">Google 개인정보처리방침</External>과{" "}
                <External href="https://policies.google.com/technologies/partner-sites">Google이 파트너 앱의 정보를 사용하는 방식</External>이
                적용됩니다.
              </>,
            ]}
          />
        </Section>

        <Section title="4. 구독 결제">
          <p>
            월 구독(첫 달 무료, 이후 월 2,900원)은 Google Play 결제로 처리합니다. 결제 수단과 결제 정보는 Google이 처리하며 운영자는
            받지 않습니다. 앱은 구독이 유효한지만 휴대폰에서 확인합니다. 결제 과정에서 Google Play 결제 라이브러리가 Google에 결제 관련
            진단 정보를 보낼 수 있으며, 여기에 알림 내용이나 입금 기록은 들어가지 않습니다. Google Play 결제 처리에는{" "}
            <External href="https://policies.google.com/privacy">Google 개인정보처리방침</External>이 적용됩니다.
          </p>
        </Section>

        <Section title="5. 보관과 삭제">
          <Bullets
            items={[
              "입금 기록은 이용자가 앱을 지울 때까지 휴대폰에 남습니다.",
              "앱을 삭제하거나 휴대폰 설정 > 애플리케이션 > 이체소리 > 저장공간 > 데이터 삭제를 하면 기록과 설정이 모두 지워집니다.",
              "기록은 백업되지 않으므로 앱을 다시 설치하거나 새 휴대폰으로 옮겨도 돌아오지 않습니다. 구독은 Google Play 계정에 있으므로 앱을 열 때 Google Play에서 다시 확인합니다(설정 > 구독의 \"구독 다시 불러오기\"로도 확인할 수 있습니다).",
              "운영자는 기록을 갖고 있지 않으므로 복구해 드릴 수 없습니다.",
            ]}
          />
        </Section>

        <Section title="6. 권한">
          <DataTable
            head={["권한", "용도", "거부하면"]}
            rows={[
              ["알림 읽기(알림 액세스)", "은행 입금 알림을 읽기 위해", "소리로 읽을 수 없음"],
              ["알림 보내기", "알림 읽기가 꺼졌을 때 알려 드리기 위해", "꺼져도 알림을 못 받음"],
              ["배터리 사용량 최적화 제외 요청", "휴대폰이 앱을 멈추지 않게 하기 위해", "일부 휴대폰에서 소리가 늦거나 빠질 수 있음"],
            ]}
          />
          <p>
            광고 SDK는 광고 ID 권한(com.google.android.gms.permission.AD_ID), Android 광고 서비스 권한(ACCESS_ADSERVICES_AD_ID,
            ACCESS_ADSERVICES_ATTRIBUTION, ACCESS_ADSERVICES_TOPICS)과 인터넷 권한을 함께 추가합니다. 이용자가 따로 허용하는 권한은
            아니며, 광고 ID는 위 3항처럼 휴대폰 설정에서 지울 수 있습니다.
          </p>
        </Section>

        <Section title="7. 아동">
          <p>앱은 사업자용이며 만 14세 미만 아동을 대상으로 하지 않습니다.</p>
        </Section>

        <Section title="8. 문의와 개인정보 보호 책임자">
          <Bullets
            items={[
              "운영자: 퍼스트플루크(FIRST FLUKE), 사업자등록번호 711-23-02368",
              "개인정보 보호 책임자: 대표",
              <>
                문의: <a href={`mailto:${SITE.contactEmail}`} className="underline underline-offset-2 hover:text-[var(--color-primary)]">{SITE.contactEmail}</a>
              </>,
            ]}
          />
        </Section>

        <Section title="9. 변경">
          <p>방침이 바뀌면 앱과 스토어 등록 정보의 방침 링크에서 알리고 시행일을 고칩니다.</p>
        </Section>
      </div>
    </main>
  );
}
