import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "FIRST FLUKE — Make Your First Win";

async function loadLogoDataUrl(): Promise<string> {
  const buf = await readFile(join(process.cwd(), "public", "logo.png"));
  return `data:image/png;base64,${buf.toString("base64")}`;
}

export default async function SocialPreviewImage() {
  const logoSrc = await loadLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          padding: "76px 72px 76px 88px",
          background:
            "linear-gradient(135deg, #04140f 0%, #071f17 52%, #0f3d2e 100%)",
          color: "#eef4ec",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -40,
            top: -30,
            width: 700,
            height: 700,
            borderRadius: 999,
            background:
              "radial-gradient(circle, rgba(184, 233, 134, 0.17) 0%, rgba(15, 76, 58, 0.28) 42%, rgba(4, 20, 15, 0) 72%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -120,
            bottom: -180,
            width: 620,
            height: 460,
            borderRadius: 999,
            background:
              "radial-gradient(circle, rgba(15, 76, 58, 0.26) 0%, rgba(4, 20, 15, 0) 70%)",
          }}
        />
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              height: "100%",
              flex: 1,
              paddingRight: 48,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: "#b8e986",
                }}
              />
              <div
                style={{
                  display: "flex",
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: 5,
                  color: "#eef4ec",
                }}
              >
                FIRST FLUKE
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  fontSize: 82,
                  fontWeight: 700,
                  lineHeight: 1.06,
                  letterSpacing: -2.5,
                  color: "#eef4ec",
                }}
              >
                <span>Make Your</span>
                <span>First Win</span>
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 34,
                  fontWeight: 600,
                  lineHeight: 1.3,
                  letterSpacing: -0.5,
                  color: "#b8e986",
                }}
              >
                AI 솔루션 파트너
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderTop: "1px solid #1d4a3a",
                paddingTop: 22,
                width: 360,
                fontSize: 23,
                letterSpacing: 0.6,
                color: "#9fb8ab",
              }}
            >
              firstfluke.com
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 424,
              height: 424,
              flexShrink: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse requires a native img element. */}
            <img
              src={logoSrc}
              alt=""
              width={420}
              height={420}
              style={{
                objectFit: "contain",
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
