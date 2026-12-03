import type { Config } from "@netlify/functions";

interface RssSource {
  name: string;
  url: string;
  defaultCategory: string;
}

interface LiveNewsItem {
  id: string;
  title: string;
  summary: string;
  sourceUrl: string;
  sourceName: string;
  category: string;
  publishedDate: string;
  publishedTs: number;
  scrapedAt: string;
}

const RSS_SOURCES: RssSource[] = [
  {
    name: "VnExpress Bất Động Sản",
    url: "https://vnexpress.net/rss/bat-dong-san.rss",
    defaultCategory: "Đất đai",
  },
  {
    name: "VnExpress Pháp Luật",
    url: "https://vnexpress.net/rss/phap-luat.rss",
    defaultCategory: "Chính sách mới",
  },
  {
    name: "Dân Trí Bất Động Sản",
    url: "https://dantri.com.vn/rss/bat-dong-san.rss",
    defaultCategory: "Đất đai",
  },
  {
    name: "Dân Trí Pháp Luật",
    url: "https://dantri.com.vn/rss/phap-luat.rss",
    defaultCategory: "Chính sách mới",
  },
  {
    name: "Tuổi Trẻ Pháp Luật",
    url: "https://tuoitre.vn/rss/phap-luat.rss",
    defaultCategory: "Chính sách mới",
  },
  {
    name: "Thanh Niên Pháp Luật",
    url: "https://thanhnien.vn/rss/thoi-su/phap-luat.rss",
    defaultCategory: "Chính sách mới",
  },
];

const RELEVANT_KEYWORDS = [
  "đất đai",
  "sổ đỏ",
  "sổ hồng",
  "giấy chứng nhận quyền sử dụng đất",
  "thừa kế",
  "di chúc",
  "di sản",
  "tặng cho đất",
  "tặng cho nhà",
  "chuyển nhượng đất",
  "chuyển nhượng bất động sản",
  "sang tên sổ",
  "bảng giá đất",
  "thuế thu nhập cá nhân",
  "lệ phí trước bạ",
  "công chứng",
  "tranh chấp đất",
  "thu hồi đất",
  "bồi thường đất",
  "tách thửa",
  "hợp thửa",
  "quy hoạch đất",
  "đấu giá đất",
  "luật đất đai",
  "quyền sử dụng đất",
  "nhà ở xã hội",
  "mua bán nhà đất",
  "thủ tục nhà đất",
  "cấp giấy chứng nhận",
];

const EXCLUDE_KEYWORDS = ["phim lậu", "ma túy", "gây rối trật tự", "cướp giật", "đánh bạc"];

const HTML_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  agrave: "à", aacute: "á", acirc: "â", atilde: "ã",
  Agrave: "À", Aacute: "Á", Acirc: "Â", Atilde: "Ã",
  egrave: "è", eacute: "é", ecirc: "ê",
  Egrave: "È", Eacute: "É", Ecirc: "Ê",
  igrave: "ì", iacute: "í", Igrave: "Ì", Iacute: "Í",
  ograve: "ò", oacute: "ó", ocirc: "ô", otilde: "õ",
  Ograve: "Ò", Oacute: "Ó", Ocirc: "Ô", Otilde: "Õ",
  ugrave: "ù", uacute: "ú", Ugrave: "Ù", Uacute: "Ú",
  yacute: "ý", Yacute: "Ý",
  ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", hellip: "…",
};

const CATEGORY_RULES: Array<[string, string[]]> = [
  ["Thừa kế", ["thừa kế", "di chúc", "di sản", "khai nhận"]],
  ["Thuế - Phí", ["thuế", "lệ phí trước bạ", "bảng giá đất", "tiền sử dụng đất", "miễn thuế"]],
  ["Tranh chấp", ["tranh chấp", "lừa đảo", "chiếm đoạt", "khởi tố", "sai phạm đất", "thu hồi đất", "cưỡng chế"]],
  ["Đất đai", ["sổ đỏ", "sổ hồng", "tách thửa", "hợp thửa", "sang tên", "chuyển nhượng", "đấu giá đất", "chung cư", "nhà ở", "quy hoạch", "bất động sản"]],
];

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => HTML_ENTITIES[name] ?? m);
}

function stripHtml(input: string): string {
  return decodeEntities(input)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? m[1].trim() : "";
}

function formatHanoiDate(date: Date): { ymd: string; isoVn: string } {
  const vnMs = date.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(vnMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return {
    ymd: `${y}-${m}-${day}`,
    isoVn: `${y}-${m}-${day}T${hh}:${mm}:${ss}+07:00`,
  };
}

function classifyCategory(textLower: string, fallback: string): string {
  for (const [cat, kws] of CATEGORY_RULES) {
    if (kws.some((kw) => textLower.includes(kw))) return cat;
  }
  return fallback;
}

function makeId(url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  return `live-${Math.abs(hash).toString(16)}`;
}

async function fetchOneFeed(source: RssSource, nowIso: string): Promise<LiveNewsItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TraCuuNhaDat247/2.0)",
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const xml = await res.text();
    const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
    const results: LiveNewsItem[] = [];

    for (const block of itemMatches.slice(0, 35)) {
      const title = stripHtml(extractTag(block, "title"));
      const link = decodeEntities(extractTag(block, "link")).trim();
      const description = stripHtml(extractTag(block, "description")).slice(0, 320);
      const pubDateRaw = stripHtml(extractTag(block, "pubDate"));

      if (!title || !link || !link.startsWith("http")) continue;

      const combinedLower = `${title} ${description}`.toLowerCase();
      if (EXCLUDE_KEYWORDS.some((bad) => combinedLower.includes(bad))) continue;
      const isRealEstateFeed = source.defaultCategory === "Đất đai";
      const isRelevant =
        isRealEstateFeed || RELEVANT_KEYWORDS.some((kw) => combinedLower.includes(kw));

      if (!isRelevant) continue;

      const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
      const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
      const { ymd } = formatHanoiDate(validDate);

      results.push({
        id: makeId(link),
        title,
        summary: description || title,
        sourceUrl: link,
        sourceName: source.name,
        category: classifyCategory(combinedLower, source.defaultCategory),
        publishedDate: ymd,
        publishedTs: validDate.getTime(),
        scrapedAt: nowIso,
      });
    }

    return results;
  } catch {
    return [];
  }
}

export default async () => {
  const now = new Date();
  const { isoVn } = formatHanoiDate(now);

  const settled = await Promise.all(
    RSS_SOURCES.map((src) => fetchOneFeed(src, isoVn))
  );

  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: LiveNewsItem[] = [];

  for (const list of settled) {
    for (const item of list) {
      const normTitle = item.title.toLowerCase().trim();
      if (seenUrls.has(item.sourceUrl) || seenTitles.has(normTitle)) continue;
      seenUrls.add(item.sourceUrl);
      seenTitles.add(normTitle);
      merged.push(item);
    }
  }

  merged.sort((a, b) => b.publishedTs - a.publishedTs);
  const items = merged.slice(0, 60).map(({ publishedTs: _ts, ...rest }) => rest);

  return Response.json(
    {
      updatedAt: isoVn,
      count: items.length,
      sourcesChecked: RSS_SOURCES.length,
      items,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=180",
        "Netlify-CDN-Cache-Control": "public, max-age=600, durable",
      },
    }
  );
};

export const config: Config = {
  path: "/api/live-legal-news",
  method: ["GET"],
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
    action: "rate_limit",
  },
};
