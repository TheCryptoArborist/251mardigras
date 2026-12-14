import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { filterScheduleByRoute, getLocationSchedule, getParadeGraphicTitle, isCityOnly, PARADE_AREAS, readCityParadeRoute, readParadeLocations, type ParadeLocationId } from "@/lib/regional-parade-schedule";

const size = {
  width: 1200,
  height: 630
};

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const ids = readParadeLocations(query.getAll("locations"));
  const route = readCityParadeRoute(ids, query.get("route") ?? undefined);
  const title = getParadeGraphicTitle(ids);
  if (!isCityOnly(ids)) return regionalCard(ids, title);
  const { displayDateRange } = filterScheduleByRoute(getLocationSchedule(ids), route);
  return cityCard(title, displayDateRange, route);
}

async function cityCard(title: string, dates: string, route: string) {
  const jesterBuffer = await readFile(join(process.cwd(), "public/images/social/schedule-jester.png"));
  const jesterImage = jesterBuffer.buffer.slice(
    jesterBuffer.byteOffset,
    jesterBuffer.byteOffset + jesterBuffer.byteLength
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          padding: "58px 64px",
          color: "white",
          background: "linear-gradient(135deg, #21043d 0%, #3f0a67 58%, #6f1688 100%)",
          fontFamily: "Arial, sans-serif"
        }}
      >
        <div style={{ position: "absolute", top: 18, right: 18, bottom: 18, left: 18, border: "3px solid #f8c93a", borderRadius: 34, display: "flex" }} />
        <div style={{ position: "absolute", width: 420, height: 420, right: -90, top: -120, borderRadius: 999, background: "rgba(248,201,58,0.16)", display: "flex" }} />
        <div style={{ position: "absolute", width: 330, height: 330, left: 250, bottom: -230, borderRadius: 999, background: "rgba(255,255,255,0.08)", display: "flex" }} />

        <div style={{ width: 735, display: "flex", flexDirection: "column", justifyContent: "center", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", color: "#ffd95c", fontSize: 24, fontWeight: 800, letterSpacing: 5 }}>
            MG251.XYZ • MOBILE, ALABAMA
          </div>
          <div style={{ marginTop: 24, fontSize: 70, lineHeight: 1.02, fontWeight: 900, letterSpacing: -2 }}>
            {title}
          </div>
          <div style={{ marginTop: 24, color: "#f8eefd", fontSize: 30, fontWeight: 700 }}>
            {route ? `${route} · Dates & Start Times` : "Dates • Start Times • Route Maps"}
          </div>
          <div style={{ marginTop: 30, alignSelf: "flex-start", display: "flex", padding: "14px 24px", borderRadius: 999, background: "#f8c93a", color: "#2b0645", fontSize: 25, fontWeight: 900 }}>
            {dates}
          </div>
        </div>

        <div style={{ width: 330, marginLeft: "auto", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", zIndex: 2 }}>
          <div style={{ width: 280, height: 280, overflow: "hidden", borderRadius: 999, border: "7px solid #fff2b5", boxShadow: "0 0 0 5px #d69b16, 0 18px 50px rgba(0,0,0,0.38)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <img
              src={jesterImage as unknown as string}
              width="298"
              height="298"
              alt=""
              style={{ borderRadius: 999 }}
            />
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 104, width: 112, height: 112, borderRadius: 999, border: "5px solid #fff2b5", background: "#2b0645", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 28px rgba(0,0,0,0.35)" }}>
            <img src="https://mg251.xyz/images/mardi-gras-mobile-logo.png" width="102" height="102" alt="" style={{ borderRadius: 999 }} />
          </div>
        </div>
      </div>
    ),
    size
  );
}

async function regionalCard(ids: ParadeLocationId[], title: string) {
  const { displayDateRange } = getLocationSchedule(ids);
  const logo = await readFile(join(process.cwd(), "public/images/mardi-gras-mobile-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const areas = PARADE_AREAS.map((area) => ({
    name: area.name,
    places: area.locations.filter(([id]) => ids.includes(id)).map(([, label]) => label),
  })).filter((area) => area.places.length);
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 20, background: "#210637", color: "#fff2b5" }}>
      <div style={{
        display: "flex", flex: 1, flexDirection: "column", padding: "34px 44px 28px",
        border: "3px solid #ffd45a", borderRadius: 24, background: "linear-gradient(125deg,#2b0645,#541178,#2b0645)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <img src={logoSrc} width={88} height={88} alt="" style={{ borderRadius: 44, border: "3px solid #ffd45a" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", color: "#ffd45a", fontSize: 22, fontWeight: 800, letterSpacing: 4 }}>MG251.XYZ · 2027 CARNIVAL</div>
            <div style={{ display: "flex", fontSize: 48, fontWeight: 900, lineHeight: 1.08, marginTop: 8 }}>{title}</div>
          </div>
        </div>
        <div style={{ display: "flex", color: "#fff2b5", fontSize: 27, marginTop: 20, marginBottom: 20 }}>{displayDateRange} · All times Central</div>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", gap: 10 }}>
          {areas.map((area) => (
            <div key={area.name} style={{ display: "flex", flexDirection: "column", borderLeft: "5px solid #ffd45a", padding: "9px 17px", background: "#391057" }}>
              <div style={{ display: "flex", color: "#ffd45a", fontSize: 24, fontWeight: 900 }}>{area.name}</div>
              <div style={{ display: "flex", color: "#fff2b5", fontSize: 19, marginTop: 3 }}>{area.places.join(" · ")}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 18, fontSize: 21, fontWeight: 800, color: "#ffd45a", marginTop: 15 }}>
          <span>See parade dates, times &amp; routes</span><span>MG251.xyz/schedule</span>
        </div>
      </div>
    </div>,
    { ...size, headers: { "Cache-Control": "public, max-age=900" } },
  );
}
