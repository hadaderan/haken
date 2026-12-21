// The sticker art: 4 die-cut shapes and the catalog of drawings. Pure data.

// 4 distinct hand-cut die-cut sticker shapes.
// geo(attrs) returns just the outline, so it can be reused for the shadow, the white die-cut
// border, the paper and the locked silhouette.
export const STICKER_SHAPES = {
  circle: {
    geo: (a = "") => `<circle cx="60" cy="60" r="52" ${a}/>`,
    wash: (c1, c2) => `
        <circle cx="52" cy="54" r="34" fill="${c1}" opacity="0.62"/>
        <circle cx="70" cy="67" r="29" fill="${c2}" opacity="0.5"/>
      `,
    splat: [[24, 34], [96, 78], [86, 24], [30, 92]],
  },
  cloud: {
    geo: (a = "") =>
      `<path d="M36 94c-13 0-23-9-23-21 0-9 6-16 14-19 2-15 14-27 30-27 12 0 22 7 27 17 3-1 6-2 9-2 12 0 21 9 21 21 0 11-8 20-19 21-4 7-12 10-21 10H36z" ${a}/>`,
    wash: (c1, c2) => `
        <ellipse cx="48" cy="64" rx="31" ry="23" fill="${c1}" opacity="0.6"/>
        <ellipse cx="74" cy="58" rx="25" ry="21" fill="${c2}" opacity="0.48"/>
      `,
    splat: [[26, 66], [98, 70], [44, 36], [80, 88]],
  },
  stamp: {
    geo: (a = "") => `<rect x="13" y="13" width="94" height="94" rx="16" ${a}/>`,
    wash: (c1, c2) => `
        <rect x="22" y="22" width="76" height="76" rx="14" fill="${c1}" opacity="0.5"/>
        <circle cx="76" cy="40" r="22" fill="${c2}" opacity="0.5"/>
      `,
    splat: [[22, 24], [98, 96], [24, 96], [97, 60]],
  },
  tag: {
    geo: (a = "") => `<rect x="14" y="16" width="92" height="88" rx="24" transform="rotate(-4 60 60)" ${a}/>`,
    wash: (c1, c2) => `
        <ellipse cx="58" cy="64" rx="36" ry="28" fill="${c1}" opacity="0.58" transform="rotate(-8 58 64)"/>
        <ellipse cx="66" cy="50" rx="24" ry="20" fill="${c2}" opacity="0.48"/>
      `,
    splat: [[24, 30], [96, 90], [94, 28], [26, 88]],
  },
};

// 16 hand-drawn watercolor & colored-pencil stickers
export const STICKER_CATALOG = [
  {
    name: "כוכב שביט",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#ffe599",
    wash2: "#ffb36b",
    ring: "#f49d37",
    tint: "#fff8eb",
    art: `
        <path d="M18 82 Q38 66 56 58" fill="none" stroke="#ff9f43" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
        <path d="M24 92 Q42 78 58 68" fill="none" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>
        <path d="M66 24 L74 44 L96 46 L79 59 L84 80 L66 68 L48 80 L53 59 L36 46 L58 44 Z" fill="#ffd447" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="60" cy="54" r="2.6" fill="#5c3d00"/>
        <circle cx="72" cy="54" r="2.6" fill="#5c3d00"/>
        <path d="M61 61 Q66 66 71 61" fill="none" stroke="#5c3d00" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="55" cy="58" r="3" fill="#ff7b7b" opacity="0.5"/>
        <circle cx="77" cy="58" r="3" fill="#ff7b7b" opacity="0.5"/>
      `,
  },
  {
    name: "לווייתן קטן",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#bce7fd",
    wash2: "#72d6c9",
    ring: "#2a9d8f",
    tint: "#eefaff",
    art: `
        <path d="M58 38 Q56 26 48 24 M58 38 Q62 25 70 24" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        <path d="M28 68 C28 48 48 40 66 44 C82 47 86 58 84 68 C91 64 96 58 98 52 C100 62 96 72 86 76 C74 84 36 86 28 68 Z" fill="#5bc0eb" stroke="#1d6f96" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M34 73 Q52 80 72 75" fill="none" stroke="#e0f4ff" stroke-width="4" stroke-linecap="round"/>
        <circle cx="44" cy="60" r="3" fill="#173753"/>
        <path d="M40 68 Q46 72 52 68" fill="none" stroke="#173753" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "תות שדה",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#ffd6e0",
    wash2: "#c7f9cc",
    ring: "#e63946",
    tint: "#fff1f4",
    art: `
        <path d="M60 92 C40 84 32 62 36 46 C40 36 80 36 84 46 C88 62 80 84 60 92 Z" fill="#ff5964" stroke="#b51730" stroke-width="3"/>
        <path d="M40 44 Q50 32 60 40 Q70 32 80 44 Q68 48 60 44 Q52 48 40 44 Z" fill="#52b788" stroke="#2d6a4f" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M60 39 L60 28" stroke="#2d6a4f" stroke-width="3" stroke-linecap="round"/>
        <circle cx="49" cy="56" r="2.2" fill="#ffe66d"/><circle cx="62" cy="54" r="2.2" fill="#ffe66d"/>
        <circle cx="72" cy="60" r="2.2" fill="#ffe66d"/><circle cx="54" cy="68" r="2.2" fill="#ffe66d"/>
        <circle cx="66" cy="72" r="2.2" fill="#ffe66d"/><circle cx="60" cy="81" r="2.2" fill="#ffe66d"/>
      `,
  },
  {
    name: "פרפר צבעוני",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#e9d5ff",
    wash2: "#fbcfe8",
    ring: "#9333ea",
    tint: "#f7f0ff",
    art: `
        <path d="M58 56 C38 30 20 44 28 60 C22 72 38 86 58 68 Z" fill="#c084fc" stroke="#6b21a8" stroke-width="2.6"/>
        <path d="M62 56 C82 30 100 44 92 60 C98 72 82 86 62 68 Z" fill="#f472b6" stroke="#9d174d" stroke-width="2.6"/>
        <circle cx="40" cy="52" r="6" fill="#fde047" opacity="0.85"/><circle cx="80" cy="52" r="6" fill="#fde047" opacity="0.85"/>
        <rect x="57" y="42" width="6" height="36" rx="3" fill="#4a2c5a"/>
        <path d="M58 43 Q52 32 46 31 M62 43 Q68 32 74 31" fill="none" stroke="#4a2c5a" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "כדור פורח",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#a7f3d0",
    ring: "#f97316",
    tint: "#fff7ed",
    art: `
        <path d="M60 22 C38 22 30 40 34 56 C38 68 48 74 52 78 L68 78 C72 74 82 68 86 56 C90 40 82 22 60 22 Z" fill="#ff758f" stroke="#be123c" stroke-width="2.8"/>
        <path d="M60 22 C48 34 48 64 55 78 L65 78 C72 64 72 34 60 22 Z" fill="#ffd166" stroke="#d97706" stroke-width="2.2"/>
        <line x1="54" y1="78" x2="55" y2="86" stroke="#78350f" stroke-width="2"/>
        <line x1="66" y1="78" x2="65" y2="86" stroke="#78350f" stroke-width="2"/>
        <rect x="51" y="86" width="18" height="11" rx="3" fill="#d97706" stroke="#78350f" stroke-width="2.2"/>
      `,
  },
  {
    name: "שמש מחייכת",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fef08a",
    wash2: "#fed7aa",
    ring: "#f59e0b",
    tint: "#fffbeb",
    art: `
        <g stroke="#f59e0b" stroke-width="4" stroke-linecap="round">
          <line x1="60" y1="18" x2="60" y2="28"/><line x1="60" y1="92" x2="60" y2="102"/>
          <line x1="18" y1="60" x2="28" y2="60"/><line x1="92" y1="60" x2="102" y2="60"/>
          <line x1="30" y1="30" x2="37" y2="37"/><line x1="83" y1="83" x2="90" y2="90"/>
          <line x1="90" y1="30" x2="83" y2="37"/><line x1="37" y1="83" x2="30" y2="90"/>
        </g>
        <circle cx="60" cy="60" r="24" fill="#fde047" stroke="#d97706" stroke-width="3"/>
        <circle cx="52" cy="56" r="2.8" fill="#5c3d00"/><circle cx="68" cy="56" r="2.8" fill="#5c3d00"/>
        <path d="M52 65 Q60 72 68 65" fill="none" stroke="#5c3d00" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="46" cy="62" r="3.5" fill="#fb7185" opacity="0.55"/><circle cx="74" cy="62" r="3.5" fill="#fb7185" opacity="0.55"/>
      `,
  },
  {
    name: "קשת וענן",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#dbeafe",
    wash2: "#fce7f3",
    ring: "#3b82f6",
    tint: "#eff6ff",
    art: `
        <path d="M26 74 A34 34 0 0 1 94 74" fill="none" stroke="#fb7185" stroke-width="7" stroke-linecap="round"/>
        <path d="M33 74 A27 27 0 0 1 87 74" fill="none" stroke="#fbbf24" stroke-width="7" stroke-linecap="round"/>
        <path d="M40 74 A20 20 0 0 1 80 74" fill="none" stroke="#34d399" stroke-width="7" stroke-linecap="round"/>
        <path d="M47 74 A13 13 0 0 1 73 74" fill="none" stroke="#60a5fa" stroke-width="7" stroke-linecap="round"/>
        <path d="M26 84 C19 84 16 76 22 72 C24 65 34 65 38 71 C43 70 48 75 46 82 Z" fill="#ffffff" stroke="#93c5fd" stroke-width="2.4"/>
        <path d="M74 84 C69 84 68 75 74 72 C78 65 89 65 92 72 C98 74 96 84 89 84 Z" fill="#ffffff" stroke="#93c5fd" stroke-width="2.4"/>
      `,
  },
  {
    name: "חתלתול ישן",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#ffedd5",
    wash2: "#fecdd3",
    ring: "#fb7185",
    tint: "#fff5f5",
    art: `
        <path d="M36 48 L32 28 L50 38 Z" fill="#fdba74" stroke="#9a3412" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M84 48 L88 28 L70 38 Z" fill="#fdba74" stroke="#9a3412" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="60" cy="62" rx="28" ry="24" fill="#fed7aa" stroke="#9a3412" stroke-width="2.8"/>
        <path d="M44 58 Q49 63 54 58 M66 58 Q71 63 76 58" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>
        <polygon points="57,64 63,64 60,68" fill="#fb7185"/>
        <path d="M54 71 Q60 75 66 71" fill="none" stroke="#7c2d12" stroke-width="2" stroke-linecap="round"/>
        <path d="M24 62 L35 64 M24 69 L35 68 M96 62 L85 64 M96 69 L85 68" stroke="#9a3412" stroke-width="2" stroke-linecap="round"/>
      `,
  },
  {
    name: "פרח פורח",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fbcfe8",
    wash2: "#bbf7d0",
    ring: "#ec4899",
    tint: "#fdf2f8",
    art: `
        <path d="M60 66 Q58 84 60 96" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
        <path d="M60 82 Q44 78 42 70 Q54 70 60 82 Z" fill="#4ade80" stroke="#15803d" stroke-width="2.2"/>
        <path d="M60 80 Q76 74 78 66 Q66 68 60 80 Z" fill="#4ade80" stroke="#15803d" stroke-width="2.2"/>
        <circle cx="60" cy="34" r="12" fill="#f472b6" stroke="#be185d" stroke-width="2.2"/>
        <circle cx="76" cy="46" r="12" fill="#fb7185" stroke="#be185d" stroke-width="2.2"/>
        <circle cx="70" cy="64" r="12" fill="#f472b6" stroke="#be185d" stroke-width="2.2"/>
        <circle cx="50" cy="64" r="12" fill="#fb7185" stroke="#be185d" stroke-width="2.2"/>
        <circle cx="44" cy="46" r="12" fill="#f472b6" stroke="#be185d" stroke-width="2.2"/>
        <circle cx="60" cy="50" r="11" fill="#fde047" stroke="#ca8a04" stroke-width="2.4"/>
      `,
  },
  {
    name: "טיל חלל",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#c7d2fe",
    wash2: "#ddd6fe",
    ring: "#4f46e5",
    tint: "#eef2ff",
    art: `
        <path d="M52 82 Q60 100 68 82 Z" fill="#f97316" stroke="#ea580c" stroke-width="2"/>
        <path d="M40 72 L30 82 L44 80 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2.2"/>
        <path d="M80 72 L90 82 L76 80 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2.2"/>
        <path d="M60 22 C74 36 78 56 76 78 L44 78 C42 56 46 36 60 22 Z" fill="#f8fafc" stroke="#312e81" stroke-width="2.8"/>
        <path d="M50 34 Q60 30 70 34 L60 22 Z" fill="#ef4444"/>
        <circle cx="60" cy="54" r="9" fill="#38bdf8" stroke="#1e3a8a" stroke-width="2.6"/>
        <circle cx="28" cy="36" r="2.5" fill="#facc15"/><circle cx="90" cy="42" r="2.5" fill="#facc15"/>
      `,
  },
  {
    name: "צב ירוק",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#bbf7d0",
    wash2: "#fef08a",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <ellipse cx="42" cy="78" rx="7" ry="6" fill="#86efac" stroke="#166534" stroke-width="2.4"/>
        <ellipse cx="74" cy="78" rx="7" ry="6" fill="#86efac" stroke="#166534" stroke-width="2.4"/>
        <circle cx="88" cy="60" r="11" fill="#86efac" stroke="#166534" stroke-width="2.6"/>
        <circle cx="91" cy="58" r="2.2" fill="#14532d"/>
        <path d="M87 64 Q91 67 95 64" fill="none" stroke="#14532d" stroke-width="2" stroke-linecap="round"/>
        <path d="M28 74 C28 48 44 38 58 38 C72 38 82 50 82 74 Z" fill="#22c55e" stroke="#14532d" stroke-width="2.8"/>
        <path d="M44 48 L58 44 L70 50 L66 66 L44 66 Z" fill="#4ade80" stroke="#166534" stroke-width="2"/>
      `,
  },
  {
    name: "פרת משה רבנו",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fecaca",
    wash2: "#d9f99d",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <path d="M52 34 Q46 22 38 22 M68 34 Q74 22 82 22" fill="none" stroke="#1f2937" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="60" cy="40" r="13" fill="#1f2937"/>
        <circle cx="55" cy="38" r="2.3" fill="#fff"/><circle cx="65" cy="38" r="2.3" fill="#fff"/>
        <ellipse cx="60" cy="66" rx="25" ry="26" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.8"/>
        <line x1="60" y1="42" x2="60" y2="92" stroke="#1f2937" stroke-width="2.8"/>
        <circle cx="48" cy="56" r="4" fill="#1f2937"/><circle cx="72" cy="56" r="4" fill="#1f2937"/>
        <circle cx="46" cy="73" r="4.5" fill="#1f2937"/><circle cx="74" cy="73" r="4.5" fill="#1f2937"/>
      `,
  },
  {
    name: "גלידה מתוקה",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fbcfe8",
    wash2: "#a7f3d0",
    ring: "#ec4899",
    tint: "#fdf2f8",
    art: `
        <polygon points="42,60 78,60 60,98" fill="#f59e0b" stroke="#92400e" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M47 68 L72 68 M51 78 L69 78 M56 88 L64 88" stroke="#b45309" stroke-width="1.8"/>
        <circle cx="50" cy="50" r="14" fill="#6ee7b7" stroke="#047857" stroke-width="2.4"/>
        <circle cx="70" cy="50" r="14" fill="#fde047" stroke="#a16207" stroke-width="2.4"/>
        <circle cx="60" cy="36" r="15" fill="#f472b6" stroke="#9d174d" stroke-width="2.4"/>
        <circle cx="60" cy="20" r="5" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>
      `,
  },
  {
    name: "סירת מפרש",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#bae6fd",
    wash2: "#fde68a",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <line x1="58" y1="24" x2="58" y2="74" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="60,26 88,68 60,68" fill="#fb7185" stroke="#be123c" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="56,34 34,68 56,68" fill="#fde047" stroke="#ca8a04" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M28 74 L92 74 L82 88 L38 88 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M22 92 Q34 86 46 92 T70 92 T94 92" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>
      `,
  },
  {
    name: "כתר זהב",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fef08a",
    wash2: "#e9d5ff",
    ring: "#d97706",
    tint: "#fffbeb",
    art: `
        <path d="M26 78 L32 42 L48 56 L60 34 L72 56 L88 42 L94 78 Z" fill="#facc15" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>
        <rect x="28" y="78" width="64" height="10" rx="4" fill="#f59e0b" stroke="#b45309" stroke-width="2.6"/>
        <circle cx="60" cy="64" r="5" fill="#ec4899" stroke="#9d174d" stroke-width="2"/>
        <circle cx="42" cy="67" r="4" fill="#38bdf8" stroke="#0369a1" stroke-width="1.8"/>
        <circle cx="78" cy="67" r="4" fill="#34d399" stroke="#047857" stroke-width="1.8"/>
      `,
  },
  {
    name: "גביע האלופים",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fde68a",
    wash2: "#fed7aa",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <path d="M38 34 C24 36 24 56 40 58" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
        <path d="M82 34 C96 36 96 56 80 58" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
        <path d="M38 28 L82 28 L78 56 C76 68 68 74 60 74 C52 74 44 68 42 56 Z" fill="#fbbf24" stroke="#b45309" stroke-width="2.8"/>
        <rect x="55" y="74" width="10" height="12" fill="#f59e0b" stroke="#b45309" stroke-width="2.4"/>
        <rect x="42" y="86" width="36" height="9" rx="4" fill="#d97706" stroke="#92400e" stroke-width="2.4"/>
        <path d="M60 39 L63 46 L70 47 L65 51 L66 58 L60 54 L54 58 L55 51 L50 47 L57 46 Z" fill="#fffbeb"/>
      `,
  },

  // --- 100 additional hand-drawn stickers (animals, fruits, space, world places, original characters, fun) ---
  {
    name: "אריה מחייך",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fde68a",
    wash2: "#fdba74",
    ring: "#d97706",
    tint: "#fffbeb",
    art: `
        <circle cx="60" cy="58" r="28" fill="#ea580c" stroke="#9a3412" stroke-width="2.6"/>
        <circle cx="60" cy="58" r="21" fill="#fbbf24" stroke="#b45309" stroke-width="2.2"/>
        <circle cx="44" cy="40" r="6" fill="#fbbf24" stroke="#9a3412" stroke-width="2"/>
        <circle cx="76" cy="40" r="6" fill="#fbbf24" stroke="#9a3412" stroke-width="2"/>
        <circle cx="52" cy="54" r="2.6" fill="#451a03"/><circle cx="68" cy="54" r="2.6" fill="#451a03"/>
        <polygon points="56,61 64,61 60,65" fill="#78350f"/>
        <path d="M52 69 Q60 75 68 69" fill="none" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "פיל קטן",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#cbd5e1",
    wash2: "#93c5fd",
    ring: "#475569",
    tint: "#f1f5f9",
    art: `
        <ellipse cx="32" cy="56" rx="14" ry="18" fill="#94a3b8" stroke="#334155" stroke-width="2.4"/>
        <ellipse cx="88" cy="56" rx="14" ry="18" fill="#94a3b8" stroke="#334155" stroke-width="2.4"/>
        <circle cx="60" cy="56" r="24" fill="#cbd5e1" stroke="#334155" stroke-width="2.6"/>
        <path d="M54 62 Q52 84 66 86 Q72 86 70 80 Q62 78 64 62" fill="#cbd5e1" stroke="#334155" stroke-width="2.6"/>
        <circle cx="51" cy="52" r="2.8" fill="#0f172a"/><circle cx="69" cy="52" r="2.8" fill="#0f172a"/>
        <circle cx="44" cy="60" r="3" fill="#fda4af" opacity="0.6"/><circle cx="76" cy="60" r="3" fill="#fda4af" opacity="0.6"/>
      `,
  },
  {
    name: "ג׳ירפה",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fef08a",
    wash2: "#fdba74",
    ring: "#ca8a04",
    tint: "#fffbeb",
    art: `
        <rect x="52" y="54" width="16" height="38" rx="6" fill="#facc15" stroke="#a16207" stroke-width="2.4"/>
        <ellipse cx="60" cy="40" rx="18" ry="16" fill="#fde047" stroke="#a16207" stroke-width="2.6"/>
        <line x1="50" y1="26" x2="48" y2="18" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
        <line x1="70" y1="26" x2="72" y2="18" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
        <circle cx="48" cy="18" r="3" fill="#92400e"/><circle cx="72" cy="18" r="3" fill="#92400e"/>
        <ellipse cx="60" cy="46" rx="10" ry="6" fill="#fef08a"/>
        <circle cx="53" cy="37" r="2.6" fill="#451a03"/><circle cx="67" cy="37" r="2.6" fill="#451a03"/>
        <circle cx="56" cy="68" r="3.5" fill="#b45309"/><circle cx="64" cy="80" r="3.5" fill="#b45309"/>
      `,
  },
  {
    name: "זברה",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#e2e8f0",
    wash2: "#cbd5e1",
    ring: "#334155",
    tint: "#f8fafc",
    art: `
        <ellipse cx="60" cy="60" rx="26" ry="28" fill="#ffffff" stroke="#1e293b" stroke-width="2.8"/>
        <path d="M40 42 L54 48 M80 42 L66 48 M36 58 L50 60 M84 58 L70 60 M40 72 L52 69 M80 72 L68 69" stroke="#1e293b" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M48 30 L52 20 L60 28 L68 20 L72 30" fill="#1e293b"/>
        <ellipse cx="60" cy="70" rx="11" ry="8" fill="#334155"/>
        <circle cx="51" cy="52" r="2.6" fill="#0f172a"/><circle cx="69" cy="52" r="2.6" fill="#0f172a"/>
      `,
  },
  {
    name: "קופיף שובב",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fed7aa",
    wash2: "#bbf7d0",
    ring: "#9a3412",
    tint: "#fff7ed",
    art: `
        <circle cx="30" cy="56" r="10" fill="#b45309" stroke="#78350f" stroke-width="2.4"/>
        <circle cx="90" cy="56" r="10" fill="#b45309" stroke="#78350f" stroke-width="2.4"/>
        <circle cx="60" cy="58" r="26" fill="#b45309" stroke="#78350f" stroke-width="2.6"/>
        <ellipse cx="60" cy="62" rx="18" ry="15" fill="#fde68a"/>
        <circle cx="52" cy="54" r="3" fill="#451a03"/><circle cx="68" cy="54" r="3" fill="#451a03"/>
        <path d="M51 67 Q60 74 69 67" fill="none" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>
      `,
  },
  {
    name: "דוב פנדה",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#e2e8f0",
    wash2: "#bbf7d0",
    ring: "#1e293b",
    tint: "#f8fafc",
    art: `
        <circle cx="38" cy="36" r="10" fill="#1f2937"/><circle cx="82" cy="36" r="10" fill="#1f2937"/>
        <circle cx="60" cy="60" r="28" fill="#ffffff" stroke="#1f2937" stroke-width="2.8"/>
        <ellipse cx="48" cy="56" rx="8" ry="6" transform="rotate(-20 48 56)" fill="#1f2937"/>
        <ellipse cx="72" cy="56" rx="8" ry="6" transform="rotate(20 72 56)" fill="#1f2937"/>
        <circle cx="49" cy="55" r="2.2" fill="#ffffff"/><circle cx="71" cy="55" r="2.2" fill="#ffffff"/>
        <ellipse cx="60" cy="66" rx="4.5" ry="3" fill="#1f2937"/>
        <path d="M54 73 Q60 78 66 73" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "פינגווין",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#e0f2fe",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <ellipse cx="60" cy="64" rx="26" ry="30" fill="#1e293b" stroke="#0f172a" stroke-width="2.6"/>
        <ellipse cx="60" cy="68" rx="17" ry="22" fill="#f8fafc"/>
        <circle cx="51" cy="50" r="3" fill="#0f172a"/><circle cx="69" cy="50" r="3" fill="#0f172a"/>
        <polygon points="54,56 66,56 60,64" fill="#f59e0b" stroke="#b45309" stroke-width="1.8"/>
        <ellipse cx="46" cy="92" rx="9" ry="4" fill="#f59e0b"/><ellipse cx="74" cy="92" rx="9" ry="4" fill="#f59e0b"/>
      `,
  },
  {
    name: "שועל כתום",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fed7aa",
    wash2: "#fef08a",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <polygon points="34,54 30,26 52,40" fill="#ea580c" stroke="#9a3412" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="86,54 90,26 68,40" fill="#ea580c" stroke="#9a3412" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M28 56 Q60 36 92 56 Q78 86 60 90 Q42 86 28 56 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.6"/>
        <path d="M36 66 Q50 86 60 90 Q70 86 84 66 Q70 68 60 74 Q50 68 36 66 Z" fill="#fff7ed"/>
        <circle cx="48" cy="58" r="2.8" fill="#431407"/><circle cx="72" cy="58" r="2.8" fill="#431407"/>
        <circle cx="60" cy="83" r="4" fill="#1e293b"/>
      `,
  },
  {
    name: "ינשוף חכם",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#ddd6fe",
    wash2: "#fde68a",
    ring: "#6d28d9",
    tint: "#f5f3ff",
    art: `
        <ellipse cx="60" cy="64" rx="28" ry="30" fill="#7c3aed" stroke="#4c1d95" stroke-width="2.6"/>
        <ellipse cx="60" cy="70" rx="18" ry="20" fill="#ddd6fe"/>
        <circle cx="49" cy="50" r="10" fill="#fef9c3" stroke="#4c1d95" stroke-width="2.2"/>
        <circle cx="71" cy="50" r="10" fill="#fef9c3" stroke="#4c1d95" stroke-width="2.2"/>
        <circle cx="49" cy="50" r="4" fill="#1e1b4b"/><circle cx="71" cy="50" r="4" fill="#1e1b4b"/>
        <polygon points="56,57 64,57 60,65" fill="#f59e0b" stroke="#b45309" stroke-width="1.8"/>
      `,
  },
  {
    name: "צפרדע ירוקה",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#bbf7d0",
    wash2: "#fef08a",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <circle cx="42" cy="40" r="11" fill="#4ade80" stroke="#166534" stroke-width="2.4"/>
        <circle cx="78" cy="40" r="11" fill="#4ade80" stroke="#166534" stroke-width="2.4"/>
        <circle cx="42" cy="39" r="4" fill="#14532d"/><circle cx="78" cy="39" r="4" fill="#14532d"/>
        <ellipse cx="60" cy="64" rx="30" ry="22" fill="#4ade80" stroke="#166534" stroke-width="2.6"/>
        <path d="M44 68 Q60 79 76 68" fill="none" stroke="#14532d" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="42" cy="64" r="4" fill="#fb7185" opacity="0.5"/><circle cx="78" cy="64" r="4" fill="#fb7185" opacity="0.5"/>
      `,
  },
  {
    name: "ארנב לבן",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fce7f3",
    wash2: "#dbeafe",
    ring: "#db2777",
    tint: "#fdf2f8",
    art: `
        <ellipse cx="46" cy="36" rx="8" ry="20" fill="#ffffff" stroke="#64748b" stroke-width="2.4"/>
        <ellipse cx="74" cy="36" rx="8" ry="20" fill="#ffffff" stroke="#64748b" stroke-width="2.4"/>
        <ellipse cx="46" cy="38" rx="4" ry="13" fill="#fbcfe8"/><ellipse cx="74" cy="38" rx="4" ry="13" fill="#fbcfe8"/>
        <circle cx="60" cy="68" r="24" fill="#ffffff" stroke="#64748b" stroke-width="2.6"/>
        <circle cx="51" cy="64" r="2.6" fill="#0f172a"/><circle cx="69" cy="64" r="2.6" fill="#0f172a"/>
        <polygon points="57,70 63,70 60,74" fill="#f472b6"/>
      `,
  },
  {
    name: "דולפין",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#7dd3fc",
    wash2: "#a7f3d0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <path d="M24 72 Q42 30 78 44 Q94 50 92 64 Q80 62 72 68 Q56 76 34 78 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M62 42 L56 26 L72 42 Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="2.2"/>
        <circle cx="76" cy="54" r="2.6" fill="#0c4a6e"/>
        <path d="M22 86 Q40 78 58 86 T96 86" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>
      `,
  },
  {
    name: "תמנון סגול",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#e9d5ff",
    wash2: "#fbcfe8",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <path d="M36 74 Q26 88 38 92 M50 78 Q46 94 56 94 M70 78 Q74 94 64 94 M84 74 Q94 88 82 92" fill="none" stroke="#9333ea" stroke-width="6" stroke-linecap="round"/>
        <circle cx="60" cy="54" r="26" fill="#a855f7" stroke="#581c87" stroke-width="2.6"/>
        <circle cx="51" cy="54" r="3" fill="#ffffff"/><circle cx="69" cy="54" r="3" fill="#ffffff"/>
        <circle cx="51" cy="54" r="1.5" fill="#1e1b4b"/><circle cx="69" cy="54" r="1.5" fill="#1e1b4b"/>
        <path d="M54 64 Q60 69 66 64" fill="none" stroke="#3b0764" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "כריש חמוד",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#bae6fd",
    wash2: "#cbd5e1",
    ring: "#0369a1",
    tint: "#f0f9ff",
    art: `
        <path d="M24 66 Q44 36 86 52 Q98 58 88 70 Q58 82 24 66 Z" fill="#64748b" stroke="#334155" stroke-width="2.6"/>
        <path d="M54 44 L60 22 L70 46 Z" fill="#64748b" stroke="#334155" stroke-width="2.4"/>
        <path d="M34 66 Q58 76 82 64 Q64 78 34 66 Z" fill="#e2e8f0"/>
        <circle cx="76" cy="56" r="2.6" fill="#0f172a"/>
        <path d="M72 64 Q78 68 84 64" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
      `,
  },
  {
    name: "קיפוד",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fde68a",
    wash2: "#fed7aa",
    ring: "#92400e",
    tint: "#fffbeb",
    art: `
        <path d="M28 74 L30 48 L42 54 L48 36 L60 48 L72 36 L78 54 L90 48 L92 74 Z" fill="#78350f" stroke="#451a03" stroke-width="2.4" stroke-linejoin="round"/>
        <ellipse cx="60" cy="70" rx="26" ry="18" fill="#fde68a" stroke="#78350f" stroke-width="2.4"/>
        <circle cx="50" cy="68" r="2.4" fill="#451a03"/><circle cx="70" cy="68" r="2.4" fill="#451a03"/>
        <circle cx="60" cy="74" r="3" fill="#451a03"/>
      `,
  },
  {
    name: "דבורה עסוקה",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fef08a",
    wash2: "#bae6fd",
    ring: "#ca8a04",
    tint: "#fffbeb",
    art: `
        <ellipse cx="48" cy="40" rx="14" ry="10" transform="rotate(-20 48 40)" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
        <ellipse cx="72" cy="40" rx="14" ry="10" transform="rotate(20 72 40)" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
        <ellipse cx="60" cy="64" rx="26" ry="20" fill="#facc15" stroke="#713f12" stroke-width="2.6"/>
        <line x1="50" y1="45" x2="50" y2="83" stroke="#1f2937" stroke-width="6"/>
        <line x1="66" y1="45" x2="66" y2="83" stroke="#1f2937" stroke-width="6"/>
        <circle cx="78" cy="60" r="2.6" fill="#1f2937"/>
      `,
  },
  {
    name: "נמלה חרוצה",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fecaca",
    wash2: "#fef08a",
    ring: "#991b1b",
    tint: "#fef2f2",
    art: `
        <circle cx="40" cy="66" r="13" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.4"/>
        <circle cx="62" cy="64" r="10" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.4"/>
        <circle cx="80" cy="54" r="12" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.4"/>
        <path d="M84 42 Q90 30 96 32 M76 42 Q72 30 66 32" fill="none" stroke="#450a0a" stroke-width="2" stroke-linecap="round"/>
        <circle cx="84" cy="52" r="2.2" fill="#ffffff"/>
        <path d="M40 79 L34 90 M62 74 L58 88 M68 72 L76 86" stroke="#450a0a" stroke-width="2.4" stroke-linecap="round"/>
      `,
  },
  {
    name: "אייל קטן",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fed7aa",
    wash2: "#bbf7d0",
    ring: "#92400e",
    tint: "#fff7ed",
    art: `
        <path d="M44 38 L34 20 M38 28 L44 24 M76 38 L86 20 M82 28 L76 24" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="60" cy="62" rx="22" ry="26" fill="#d97706" stroke="#78350f" stroke-width="2.6"/>
        <ellipse cx="60" cy="70" rx="14" ry="12" fill="#fef3c7"/>
        <circle cx="51" cy="56" r="2.6" fill="#451a03"/><circle cx="69" cy="56" r="2.6" fill="#451a03"/>
        <circle cx="60" cy="68" r="4" fill="#451a03"/>
      `,
  },
  {
    name: "טוקאן צבעוני",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#bbf7d0",
    wash2: "#fde68a",
    ring: "#0f766e",
    tint: "#f0fdfa",
    art: `
        <ellipse cx="50" cy="66" rx="20" ry="24" fill="#1e293b" stroke="#0f172a" stroke-width="2.6"/>
        <ellipse cx="54" cy="64" rx="12" ry="14" fill="#fef08a"/>
        <path d="M62 46 Q98 44 96 58 Q78 62 62 56 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.4"/>
        <circle cx="54" cy="50" r="3" fill="#0f172a"/>
      `,
  },
  {
    name: "פלמינגו ורוד",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fbcfe8",
    wash2: "#bae6fd",
    ring: "#db2777",
    tint: "#fdf2f8",
    art: `
        <path d="M56 88 L56 64 M64 88 L64 70 L74 74" stroke="#be185d" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="56" cy="58" rx="18" ry="14" fill="#f472b6" stroke="#9d174d" stroke-width="2.4"/>
        <path d="M68 54 Q76 30 62 28" fill="none" stroke="#f472b6" stroke-width="7" stroke-linecap="round"/>
        <circle cx="62" cy="28" r="7" fill="#f472b6" stroke="#9d174d" stroke-width="2"/>
        <polygon points="56,28 46,32 56,34" fill="#1f2937"/>
      `,
  },
  {
    name: "תפוח אדום",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fecaca",
    wash2: "#bbf7d0",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <path d="M60 36 L60 22" stroke="#78350f" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M60 28 Q74 18 80 28 Q68 34 60 28 Z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
        <path d="M60 38 C36 30 28 54 34 74 C40 90 54 90 60 84 C66 90 80 90 86 74 C92 54 84 30 60 38 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2.6"/>
        <ellipse cx="46" cy="52" rx="4" ry="8" transform="rotate(-20 46 52)" fill="#fca5a5" opacity="0.7"/>
      `,
  },
  {
    name: "בננה צהובה",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fef08a",
    wash2: "#fed7aa",
    ring: "#ca8a04",
    tint: "#fffbeb",
    art: `
        <path d="M36 34 Q40 78 88 78 Q74 62 66 56 Q52 46 46 30 Z" fill="#fde047" stroke="#a16207" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M36 34 L42 26" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      `,
  },
  {
    name: "אבטיח",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fecaca",
    wash2: "#bbf7d0",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <path d="M24 54 A36 36 0 0 0 96 54 Z" fill="#22c55e" stroke="#14532d" stroke-width="2.8"/>
        <path d="M31 54 A29 29 0 0 0 89 54 Z" fill="#f87171"/>
        <circle cx="46" cy="64" r="2.4" fill="#1f2937"/><circle cx="60" cy="70" r="2.4" fill="#1f2937"/><circle cx="74" cy="64" r="2.4" fill="#1f2937"/>
      `,
  },
  {
    name: "אננס",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#bbf7d0",
    ring: "#d97706",
    tint: "#fffbeb",
    art: `
        <path d="M46 42 L42 20 L56 36 L60 16 L66 36 L80 22 L74 42 Z" fill="#22c55e" stroke="#15803d" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="60" cy="68" rx="22" ry="26" fill="#facc15" stroke="#a16207" stroke-width="2.6"/>
        <path d="M44 56 L76 80 M76 56 L44 80 M42 70 L78 70" stroke="#b45309" stroke-width="2"/>
      `,
  },
  {
    name: "דובדבנים",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fecdd3",
    wash2: "#dcfce7",
    ring: "#be123c",
    tint: "#fff1f2",
    art: `
        <path d="M62 24 Q48 42 42 62 M62 24 Q74 42 78 62" fill="none" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>
        <circle cx="42" cy="70" r="16" fill="#e11d48" stroke="#881337" stroke-width="2.4"/>
        <circle cx="78" cy="70" r="16" fill="#e11d48" stroke="#881337" stroke-width="2.4"/>
        <circle cx="37" cy="65" r="3.5" fill="#fda4af" opacity="0.7"/><circle cx="73" cy="65" r="3.5" fill="#fda4af" opacity="0.7"/>
      `,
  },
  {
    name: "ענבים סגולים",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#e9d5ff",
    wash2: "#bbf7d0",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <path d="M60 28 L60 18" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="46" cy="44" r="11" fill="#9333ea" stroke="#581c87" stroke-width="2"/>
        <circle cx="60" cy="44" r="11" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <circle cx="74" cy="44" r="11" fill="#9333ea" stroke="#581c87" stroke-width="2"/>
        <circle cx="53" cy="60" r="11" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <circle cx="67" cy="60" r="11" fill="#9333ea" stroke="#581c87" stroke-width="2"/>
        <circle cx="60" cy="76" r="11" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
      `,
  },
  {
    name: "תפוז מתוק",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fed7aa",
    wash2: "#fef08a",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <circle cx="60" cy="62" r="28" fill="#fb923c" stroke="#c2410c" stroke-width="2.6"/>
        <path d="M60 34 Q72 20 82 28 Q70 36 60 34 Z" fill="#22c55e" stroke="#15803d" stroke-width="2"/>
        <circle cx="48" cy="54" r="2" fill="#ea580c"/><circle cx="70" cy="58" r="2" fill="#ea580c"/><circle cx="56" cy="72" r="2" fill="#ea580c"/>
      `,
  },
  {
    name: "לימון חמוץ",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fef9c3",
    wash2: "#d9f99d",
    ring: "#ca8a04",
    tint: "#fefce8",
    art: `
        <ellipse cx="60" cy="60" rx="32" ry="22" transform="rotate(-15 60 60)" fill="#fde047" stroke="#a16207" stroke-width="2.6"/>
        <circle cx="30" cy="68" r="4" fill="#fde047" stroke="#a16207" stroke-width="2"/>
        <circle cx="90" cy="52" r="4" fill="#fde047" stroke="#a16207" stroke-width="2"/>
      `,
  },
  {
    name: "אגס ירוק",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#d9f99d",
    wash2: "#fef08a",
    ring: "#65a30d",
    tint: "#f7fee7",
    art: `
        <path d="M60 30 L60 20" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 32 C48 32 46 48 40 60 C34 74 44 90 60 90 C76 90 86 74 80 60 C74 48 72 32 60 32 Z" fill="#a3e635" stroke="#4d7c0f" stroke-width="2.6"/>
      `,
  },
  {
    name: "אפרסק",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fed7aa",
    wash2: "#fbcfe8",
    ring: "#f97316",
    tint: "#fff7ed",
    art: `
        <circle cx="60" cy="62" r="27" fill="#fdba74" stroke="#c2410c" stroke-width="2.6"/>
        <path d="M60 36 Q52 54 60 88" fill="none" stroke="#ea580c" stroke-width="2.2" opacity="0.5"/>
        <path d="M60 36 Q72 22 80 30 Q68 38 60 36 Z" fill="#4ade80" stroke="#15803d" stroke-width="2"/>
      `,
  },
  {
    name: "קיווי",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#d9f99d",
    wash2: "#fde68a",
    ring: "#65a30d",
    tint: "#f7fee7",
    art: `
        <circle cx="60" cy="60" r="28" fill="#84cc16" stroke="#78350f" stroke-width="5"/>
        <ellipse cx="60" cy="60" rx="10" ry="12" fill="#ecfccb"/>
        <circle cx="46" cy="54" r="2" fill="#1f2937"/><circle cx="74" cy="54" r="2" fill="#1f2937"/>
        <circle cx="48" cy="68" r="2" fill="#1f2937"/><circle cx="72" cy="68" r="2" fill="#1f2937"/>
      `,
  },
  {
    name: "מנגו",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fde68a",
    wash2: "#fca5a5",
    ring: "#ea580c",
    tint: "#fffbeb",
    art: `
        <path d="M40 76 C28 54 44 28 70 34 C90 40 88 74 66 84 C54 90 46 84 40 76 Z" fill="#fbbf24" stroke="#b45309" stroke-width="2.6"/>
        <path d="M68 34 L72 22" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
      `,
  },
  {
    name: "אבוקדו",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#bbf7d0",
    wash2: "#fef08a",
    ring: "#166534",
    tint: "#f0fdf4",
    art: `
        <path d="M60 28 C44 28 38 52 36 68 C34 86 46 92 60 92 C74 92 86 86 84 68 C82 52 76 28 60 28 Z" fill="#15803d" stroke="#14532d" stroke-width="2.6"/>
        <path d="M60 35 C48 35 44 54 42 68 C40 80 48 86 60 86 C72 86 80 80 78 68 C76 54 72 35 60 35 Z" fill="#bef264"/>
        <circle cx="60" cy="68" r="13" fill="#92400e" stroke="#78350f" stroke-width="2"/>
      `,
  },
  {
    name: "גזר כתום",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fed7aa",
    wash2: "#bbf7d0",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <path d="M54 32 L46 18 M60 30 L60 16 M66 32 L74 18" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
        <polygon points="44,36 76,36 60,94" fill="#f97316" stroke="#9a3412" stroke-width="2.6" stroke-linejoin="round"/>
        <line x1="52" y1="52" x2="64" y2="52" stroke="#c2410c" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="56" y1="68" x2="66" y2="68" stroke="#c2410c" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "עגבנייה",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fecaca",
    wash2: "#bbf7d0",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <circle cx="60" cy="62" r="28" fill="#ef4444" stroke="#991b1b" stroke-width="2.6"/>
        <path d="M60 34 L50 28 L56 36 L44 38 L58 40 L60 48 L64 40 L76 38 L64 36 L70 28 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.8"/>
      `,
  },
  {
    name: "קאפקייק",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fbcfe8",
    wash2: "#fef08a",
    ring: "#db2777",
    tint: "#fdf2f8",
    art: `
        <polygon points="36,64 84,64 76,92 44,92" fill="#f59e0b" stroke="#92400e" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M32 64 C32 42 88 42 88 64 Z" fill="#f472b6" stroke="#9d174d" stroke-width="2.4"/>
        <circle cx="60" cy="38" r="6" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>
        <circle cx="48" cy="54" r="2.2" fill="#fde047"/><circle cx="70" cy="52" r="2.2" fill="#38bdf8"/><circle cx="60" cy="58" r="2.2" fill="#ffffff"/>
      `,
  },
  {
    name: "דונאט צבעוני",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fbcfe8",
    wash2: "#fde68a",
    ring: "#ec4899",
    tint: "#fdf2f8",
    art: `
        <circle cx="60" cy="60" r="30" fill="#fbbf24" stroke="#b45309" stroke-width="2.6"/>
        <path d="M30 60 A30 30 0 0 1 90 60 Q78 68 68 60 Q60 68 50 60 Q40 68 30 60 Z" fill="#f472b6"/>
        <circle cx="60" cy="60" r="10" fill="#fffdf7" stroke="#b45309" stroke-width="2.2"/>
        <line x1="46" y1="42" x2="50" y2="46" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="68" y1="40" x2="72" y2="44" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
      `,
  },
  {
    name: "פיצה חמה",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fef08a",
    wash2: "#fecaca",
    ring: "#ea580c",
    tint: "#fffbeb",
    art: `
        <polygon points="30,36 90,36 60,94" fill="#fde047" stroke="#b45309" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M28 36 L92 36" stroke="#d97706" stroke-width="9" stroke-linecap="round"/>
        <circle cx="50" cy="52" r="6" fill="#ef4444"/><circle cx="68" cy="54" r="6" fill="#ef4444"/><circle cx="60" cy="72" r="5" fill="#ef4444"/>
      `,
  },
  {
    name: "כוכב שבתאי",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#c7d2fe",
    wash2: "#fde68a",
    ring: "#4f46e5",
    tint: "#eef2ff",
    art: `
        <ellipse cx="60" cy="60" rx="44" ry="12" transform="rotate(-18 60 60)" fill="none" stroke="#f59e0b" stroke-width="6"/>
        <circle cx="60" cy="60" r="22" fill="#fbbf24" stroke="#b45309" stroke-width="2.6"/>
        <path d="M22 72 Q60 76 98 48" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/>
      `,
  },
  {
    name: "כדור הארץ",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#bae6fd",
    wash2: "#bbf7d0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <circle cx="60" cy="60" r="30" fill="#38bdf8" stroke="#0369a1" stroke-width="2.8"/>
        <path d="M40 50 Q52 38 62 48 Q56 62 44 64 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.6"/>
        <path d="M68 62 Q80 56 84 72 Q70 80 64 70 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.6"/>
      `,
  },
  {
    name: "ירח מחייך",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fef9c3",
    wash2: "#c7d2fe",
    ring: "#6366f1",
    tint: "#eef2ff",
    art: `
        <path d="M72 28 A32 32 0 1 0 86 78 A24 24 0 1 1 72 28 Z" fill="#fde047" stroke="#b45309" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="50" cy="56" r="2.6" fill="#451a03"/>
        <path d="M48 66 Q56 72 62 66" fill="none" stroke="#451a03" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "אסטרונאוט",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#e0e7ff",
    wash2: "#bae6fd",
    ring: "#3730a3",
    tint: "#eef2ff",
    art: `
        <rect x="38" y="64" width="44" height="30" rx="10" fill="#f8fafc" stroke="#334155" stroke-width="2.6"/>
        <circle cx="60" cy="46" r="22" fill="#f8fafc" stroke="#334155" stroke-width="2.6"/>
        <ellipse cx="60" cy="46" rx="14" ry="11" fill="#38bdf8" stroke="#1e3a8a" stroke-width="2.2"/>
        <rect x="52" y="72" width="16" height="10" rx="3" fill="#ef4444"/>
      `,
  },
  {
    name: "חללית עב״ם",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#ddd6fe",
    wash2: "#a7f3d0",
    ring: "#7c3aed",
    tint: "#f5f3ff",
    art: `
        <polygon points="48,66 72,66 86,96 34,96" fill="#fde047" opacity="0.4"/>
        <path d="M40 54 A20 18 0 0 1 80 54 Z" fill="#67e8f9" stroke="#0e7490" stroke-width="2.4"/>
        <ellipse cx="60" cy="58" rx="36" ry="12" fill="#94a3b8" stroke="#334155" stroke-width="2.6"/>
        <circle cx="40" cy="58" r="3" fill="#fde047"/><circle cx="60" cy="60" r="3" fill="#f472b6"/><circle cx="80" cy="58" r="3" fill="#fde047"/>
      `,
  },
  {
    name: "טלסקופ",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#c7d2fe",
    wash2: "#fde68a",
    ring: "#4338ca",
    tint: "#eef2ff",
    art: `
        <line x1="56" y1="60" x2="40" y2="92" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
        <line x1="60" y1="60" x2="76" y2="92" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
        <rect x="34" y="42" width="54" height="16" rx="4" transform="rotate(-24 60 50)" fill="#6366f1" stroke="#312e81" stroke-width="2.6"/>
        <circle cx="92" cy="28" r="3.5" fill="#fde047"/>
      `,
  },
  {
    name: "אסטרואיד",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#e2e8f0",
    wash2: "#cbd5e1",
    ring: "#475569",
    tint: "#f8fafc",
    art: `
        <polygon points="34,44 58,28 84,38 92,66 72,88 40,86 28,64" fill="#94a3b8" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="52" cy="52" r="7" fill="#64748b"/><circle cx="72" cy="68" r="5" fill="#64748b"/>
      `,
  },
  {
    name: "כוכב כחול",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#e0e7ff",
    ring: "#2563eb",
    tint: "#eff6ff",
    art: `
        <path d="M60 22 L70 46 L96 48 L76 64 L82 90 L60 76 L38 90 L44 64 L24 48 L50 46 Z" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="53" cy="56" r="2.4" fill="#1e3a8a"/><circle cx="67" cy="56" r="2.4" fill="#1e3a8a"/>
      `,
  },
  {
    name: "גלקסיה",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#ddd6fe",
    wash2: "#fbcfe8",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <path d="M60 60 m-26 0 a26 14 -20 1 0 52 0 a26 14 -20 1 0 -52 0" fill="none" stroke="#a855f7" stroke-width="5"/>
        <path d="M60 60 m-16 0 a16 9 -20 1 0 32 0 a16 9 -20 1 0 -32 0" fill="none" stroke="#f472b6" stroke-width="4"/>
        <circle cx="60" cy="60" r="8" fill="#fde047"/>
      `,
  },
  {
    name: "מטאור",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fed7aa",
    wash2: "#c7d2fe",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <path d="M22 30 L68 58 M34 24 L72 52 M24 42 L66 64" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
        <circle cx="76" cy="68" r="16" fill="#fb923c" stroke="#9a3412" stroke-width="2.6"/>
        <circle cx="72" cy="64" r="4" fill="#fde047"/>
      `,
  },
  {
    name: "לוויין",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#e2e8f0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <rect x="18" y="48" width="28" height="24" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
        <rect x="74" y="48" width="28" height="24" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="2.2"/>
        <rect x="46" y="44" width="28" height="32" rx="6" fill="#cbd5e1" stroke="#334155" stroke-width="2.6"/>
        <circle cx="60" cy="60" r="5" fill="#fde047"/>
      `,
  },
  {
    name: "מאדים האדום",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#fecaca",
    wash2: "#fed7aa",
    ring: "#b91c1c",
    tint: "#fef2f2",
    art: `
        <circle cx="60" cy="60" r="29" fill="#ea580c" stroke="#7c2d12" stroke-width="2.8"/>
        <circle cx="48" cy="48" r="7" fill="#c2410c" opacity="0.6"/><circle cx="74" cy="68" r="9" fill="#9a3412" opacity="0.5"/>
      `,
  },
  {
    name: "ענן ערפילית",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#f5d0fe",
    wash2: "#bae6fd",
    ring: "#a21caf",
    tint: "#fdf4ff",
    art: `
        <circle cx="46" cy="60" r="22" fill="#e879f9" opacity="0.7"/><circle cx="72" cy="56" r="20" fill="#38bdf8" opacity="0.7"/>
        <circle cx="60" cy="44" r="2" fill="#fef08a"/><circle cx="40" cy="50" r="2.5" fill="#ffffff"/><circle cx="80" cy="68" r="2" fill="#fef08a"/>
      `,
  },
  {
    name: "כוכבים וירח",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#c7d2fe",
    wash2: "#fef08a",
    ring: "#4338ca",
    tint: "#eef2ff",
    art: `
        <circle cx="44" cy="44" r="5" fill="#facc15"/><circle cx="82" cy="40" r="4" fill="#fde047"/>
        <circle cx="78" cy="76" r="3.5" fill="#facc15"/>
        <path d="M58 34 A24 24 0 1 0 70 76 A18 18 0 1 1 58 34 Z" fill="#fbbf24" stroke="#b45309" stroke-width="2.2"/>
      `,
  },
  {
    name: "קפסולת חלל",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#e2e8f0",
    wash2: "#fed7aa",
    ring: "#475569",
    tint: "#f8fafc",
    art: `
        <polygon points="36,78 84,78 70,34 50,34" fill="#f1f5f9" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="48" y="24" width="24" height="10" rx="3" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>
        <circle cx="60" cy="56" r="8" fill="#38bdf8" stroke="#1e3a8a" stroke-width="2"/>
      `,
  },
  {
    name: "כוכב שביט סגול",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#ddd6fe",
    wash2: "#fef08a",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <path d="M22 86 Q44 68 62 56" stroke="#c084fc" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
        <circle cx="70" cy="50" r="18" fill="#fde047" stroke="#b45309" stroke-width="2.6"/>
        <circle cx="66" cy="46" r="4" fill="#ffffff" opacity="0.8"/>
      `,
  },
  {
    name: "מגדל אייפל",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fde68a",
    wash2: "#fbcfe8",
    ring: "#b45309",
    tint: "#fffbeb",
    art: `
        <path d="M60 18 L54 50 L40 94 M60 18 L66 50 L80 94 M46 72 L74 72 M52 50 L68 50" fill="none" stroke="#92400e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M48 94 A12 12 0 0 1 72 94" fill="none" stroke="#92400e" stroke-width="3.5"/>
      `,
  },
  {
    name: "פירמידה במצרים",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fef08a",
    wash2: "#fed7aa",
    ring: "#d97706",
    tint: "#fffbeb",
    art: `
        <polygon points="60,26 22,88 98,88" fill="#f59e0b" stroke="#92400e" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="60,26 60,88 98,88" fill="#fbbf24" opacity="0.7"/>
        <circle cx="34" cy="34" r="9" fill="#fde047"/>
      `,
  },
  {
    name: "איגלו בקוטב",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#bae6fd",
    wash2: "#e0f2fe",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <path d="M22 82 A38 36 0 0 1 98 82 Z" fill="#ffffff" stroke="#0369a1" stroke-width="2.6"/>
        <path d="M48 82 A12 16 0 0 1 72 82 Z" fill="#7dd3fc" stroke="#0369a1" stroke-width="2.4"/>
        <line x1="28" y1="62" x2="92" y2="62" stroke="#bae6fd" stroke-width="2"/>
      `,
  },
  {
    name: "אי טרופי",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#a7f3d0",
    wash2: "#bae6fd",
    ring: "#059669",
    tint: "#ecfdf5",
    art: `
        <path d="M24 80 Q60 66 96 80 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2.4"/>
        <path d="M58 72 Q56 48 66 36" fill="none" stroke="#92400e" stroke-width="6" stroke-linecap="round"/>
        <path d="M66 36 Q48 26 42 40 M66 36 Q84 26 88 42 M66 36 Q60 18 76 22" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>
      `,
  },
  {
    name: "מגדלור בים",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fecaca",
    wash2: "#bae6fd",
    ring: "#dc2626",
    tint: "#f0f9ff",
    art: `
        <polygon points="48,34 72,34 78,88 42,88" fill="#ffffff" stroke="#334155" stroke-width="2.6"/>
        <rect x="46" y="48" width="28" height="10" fill="#ef4444"/><rect x="44" y="68" width="32" height="10" fill="#ef4444"/>
        <rect x="50" y="24" width="20" height="10" fill="#fde047" stroke="#b45309" stroke-width="2"/>
        <path d="M24 90 Q42 84 60 90 T96 90" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>
      `,
  },
  {
    name: "קקטוס במדבר",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#bbf7d0",
    wash2: "#fde68a",
    ring: "#15803d",
    tint: "#f0fdf4",
    art: `
        <rect x="50" y="28" width="20" height="60" rx="10" fill="#22c55e" stroke="#14532d" stroke-width="2.6"/>
        <path d="M50 58 L36 58 Q32 58 32 52 L32 42" fill="none" stroke="#22c55e" stroke-width="11" stroke-linecap="round"/>
        <path d="M70 50 L84 50 Q88 50 88 44 L88 36" fill="none" stroke="#22c55e" stroke-width="11" stroke-linecap="round"/>
      `,
  },
  {
    name: "שער יפני",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fecaca",
    wash2: "#fde68a",
    ring: "#b91c1c",
    tint: "#fef2f2",
    art: `
        <path d="M24 34 Q60 24 96 34" fill="none" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <line x1="30" y1="48" x2="90" y2="48" stroke="#dc2626" stroke-width="5"/>
        <line x1="40" y1="34" x2="40" y2="92" stroke="#b91c1c" stroke-width="7"/>
        <line x1="80" y1="34" x2="80" y2="92" stroke="#b91c1c" stroke-width="7"/>
      `,
  },
  {
    name: "הר געש",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fed7aa",
    wash2: "#cbd5e1",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <polygon points="22,88 48,38 72,38 98,88" fill="#64748b" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M48 38 Q60 20 72 38" fill="#ef4444"/><circle cx="60" cy="24" r="5" fill="#fde047"/>
      `,
  },
  {
    name: "טירה קסומה",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#e9d5ff",
    wash2: "#bae6fd",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <rect x="34" y="48" width="52" height="42" fill="#e2e8f0" stroke="#475569" stroke-width="2.4"/>
        <rect x="28" y="34" width="14" height="56" fill="#cbd5e1" stroke="#475569" stroke-width="2.4"/>
        <rect x="78" y="34" width="14" height="56" fill="#cbd5e1" stroke="#475569" stroke-width="2.4"/>
        <polygon points="26,34 35,16 44,34" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <polygon points="76,34 85,16 94,34" fill="#a855f7" stroke="#581c87" stroke-width="2"/>
        <path d="M52 90 L52 72 A8 8 0 0 1 68 72 L68 90 Z" fill="#78350f"/>
      `,
  },
  {
    name: "גלגל ענק",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#bae6fd",
    wash2: "#fbcfe8",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <circle cx="60" cy="52" r="28" fill="none" stroke="#0284c7" stroke-width="3.5"/>
        <line x1="60" y1="52" x2="40" y2="94" stroke="#334155" stroke-width="3.5"/><line x1="60" y1="52" x2="80" y2="94" stroke="#334155" stroke-width="3.5"/>
        <circle cx="60" cy="24" r="5" fill="#f472b6"/><circle cx="88" cy="52" r="5" fill="#fde047"/>
        <circle cx="32" cy="52" r="5" fill="#34d399"/><circle cx="60" cy="80" r="5" fill="#fb923c"/>
      `,
  },
  {
    name: "מגדל פיזה",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fef9c3",
    wash2: "#bae6fd",
    ring: "#ca8a04",
    tint: "#fefce8",
    art: `
        <g transform="rotate(10 60 60)">
        <rect x="44" y="24" width="32" height="68" rx="3" fill="#fef3c7" stroke="#92400e" stroke-width="2.6"/>
        <line x1="44" y1="40" x2="76" y2="40" stroke="#b45309" stroke-width="2"/>
        <line x1="44" y1="56" x2="76" y2="56" stroke="#b45309" stroke-width="2"/>
        <line x1="44" y1="72" x2="76" y2="72" stroke="#b45309" stroke-width="2"/>
        </g>
      `,
  },
  {
    name: "בקתה בהרים",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#bbf7d0",
    wash2: "#fed7aa",
    ring: "#166534",
    tint: "#f0fdf4",
    art: `
        <polygon points="32,58 60,30 88,58" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="38" y="58" width="44" height="30" fill="#fde68a" stroke="#92400e" stroke-width="2.4"/>
        <rect x="54" y="70" width="12" height="18" fill="#78350f"/>
        <rect x="43" y="64" width="8" height="8" fill="#38bdf8"/>
      `,
  },
  {
    name: "גשר זהב",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fecaca",
    wash2: "#bae6fd",
    ring: "#dc2626",
    tint: "#f0f9ff",
    art: `
        <line x1="20" y1="68" x2="100" y2="68" stroke="#b91c1c" stroke-width="5"/>
        <line x1="36" y1="30" x2="36" y2="86" stroke="#dc2626" stroke-width="5"/>
        <line x1="84" y1="30" x2="84" y2="86" stroke="#dc2626" stroke-width="5"/>
        <path d="M20 56 Q36 32 36 32 Q60 72 84 32 Q100 56 100 56" fill="none" stroke="#ef4444" stroke-width="2.6"/>
      `,
  },
  {
    name: "חומות ירושלים",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#bae6fd",
    ring: "#b45309",
    tint: "#fffbeb",
    art: `
        <rect x="24" y="50" width="72" height="38" fill="#fde68a" stroke="#a16207" stroke-width="2.6"/>
        <path d="M24 50 V40 H36 V50 H48 V40 H60 V50 H72 V40 H84 V50 H96" fill="none" stroke="#a16207" stroke-width="3"/>
        <path d="M52 88 V68 A8 8 0 0 1 68 68 V88 Z" fill="#b45309"/>
      `,
  },
  {
    name: "הר מושלג",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#bae6fd",
    wash2: "#e0e7ff",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <polygon points="18,88 54,28 90,88" fill="#64748b" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="40,51 54,28 68,51 60,46 54,54 48,46" fill="#ffffff"/>
      `,
  },
  {
    name: "מפל מים",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#7dd3fc",
    wash2: "#bbf7d0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <rect x="38" y="34" width="44" height="52" rx="8" fill="#38bdf8" stroke="#0369a1" stroke-width="2.4"/>
        <line x1="50" y1="40" x2="50" y2="80" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round"/>
        <line x1="66" y1="40" x2="66" y2="80" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="60" cy="88" rx="28" ry="6" fill="#e0f2fe"/>
      `,
  },
  {
    name: "רובוט חמוד",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#e2e8f0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <line x1="60" y1="22" x2="60" y2="34" stroke="#334155" stroke-width="3"/><circle cx="60" cy="20" r="4" fill="#ef4444"/>
        <rect x="34" y="34" width="52" height="36" rx="10" fill="#e2e8f0" stroke="#334155" stroke-width="2.6"/>
        <circle cx="49" cy="50" r="5" fill="#38bdf8"/><circle cx="71" cy="50" r="5" fill="#38bdf8"/>
        <rect x="48" y="60" width="24" height="4" rx="2" fill="#334155"/>
        <rect x="42" y="72" width="36" height="20" rx="6" fill="#94a3b8" stroke="#334155" stroke-width="2.4"/>
      `,
  },
  {
    name: "גיבור עם גלימה",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fecaca",
    wash2: "#bae6fd",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <polygon points="34,54 86,54 94,94 26,94" fill="#ef4444" stroke="#991b1b" stroke-width="2.4"/>
        <circle cx="60" cy="46" r="18" fill="#fed7aa" stroke="#9a3412" stroke-width="2.4"/>
        <path d="M44 42 Q60 36 76 42 L74 50 Q60 46 46 50 Z" fill="#2563eb"/>
        <circle cx="52" cy="45" r="2.2" fill="#ffffff"/><circle cx="68" cy="45" r="2.2" fill="#ffffff"/>
        <polygon points="60,64 64,74 74,74 66,80 69,89 60,83 51,89 54,80 46,74 56,74" fill="#fde047"/>
      `,
  },
  {
    name: "דרקון ידידותי",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#bbf7d0",
    wash2: "#fde68a",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <path d="M42 46 L22 30 L32 62 Z" fill="#f97316" stroke="#9a3412" stroke-width="2.2"/>
        <ellipse cx="60" cy="60" rx="26" ry="22" fill="#22c55e" stroke="#14532d" stroke-width="2.6"/>
        <circle cx="52" cy="54" r="3" fill="#14532d"/><circle cx="68" cy="54" r="3" fill="#14532d"/>
        <path d="M52 68 Q60 73 68 68" fill="none" stroke="#14532d" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="88" cy="64" r="6" fill="#fb923c" opacity="0.8"/>
      `,
  },
  {
    name: "חד-קרן נוצץ",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fbcfe8",
    wash2: "#e9d5ff",
    ring: "#db2777",
    tint: "#fdf2f8",
    art: `
        <polygon points="56,36 60,14 66,36" fill="#fde047" stroke="#ca8a04" stroke-width="2.2"/>
        <path d="M36 48 Q46 32 60 36 Q48 48 40 66" fill="#f472b6"/>
        <ellipse cx="60" cy="62" rx="22" ry="24" fill="#ffffff" stroke="#64748b" stroke-width="2.4"/>
        <circle cx="53" cy="58" r="2.6" fill="#4c1d95"/><circle cx="69" cy="58" r="2.6" fill="#4c1d95"/>
      `,
  },
  {
    name: "פיה עם כנפיים",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#e9d5ff",
    wash2: "#fbcfe8",
    ring: "#9333ea",
    tint: "#faf5ff",
    art: `
        <ellipse cx="38" cy="56" rx="18" ry="12" transform="rotate(-25 38 56)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.2"/>
        <ellipse cx="82" cy="56" rx="18" ry="12" transform="rotate(25 82 56)" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.2"/>
        <polygon points="60,48 42,88 78,88" fill="#c084fc" stroke="#6b21a8" stroke-width="2.4"/>
        <circle cx="60" cy="40" r="13" fill="#fed7aa" stroke="#9a3412" stroke-width="2.2"/>
      `,
  },
  {
    name: "קוסם כוכבים",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#c7d2fe",
    wash2: "#fde68a",
    ring: "#4338ca",
    tint: "#eef2ff",
    art: `
        <polygon points="60,16 32,60 88,60" fill="#4f46e5" stroke="#1e1b4b" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="60" cy="60" rx="36" ry="8" fill="#4338ca" stroke="#1e1b4b" stroke-width="2.4"/>
        <circle cx="60" cy="42" r="4.5" fill="#fde047"/>
        <circle cx="60" cy="76" r="16" fill="#fed7aa" stroke="#9a3412" stroke-width="2.2"/>
      `,
  },
  {
    name: "פיראט חביב",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#fecaca",
    ring: "#78350f",
    tint: "#fffbeb",
    art: `
        <circle cx="60" cy="62" r="24" fill="#fed7aa" stroke="#9a3412" stroke-width="2.6"/>
        <path d="M36 48 Q60 28 84 48 Z" fill="#1e293b"/>
        <circle cx="51" cy="60" r="6" fill="#1e293b"/><line x1="36" y1="54" x2="84" y2="54" stroke="#1e293b" stroke-width="2"/>
        <circle cx="70" cy="60" r="2.6" fill="#1e293b"/>
        <path d="M52 72 Q60 77 68 72" fill="none" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "דינוזאור קטן",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#bbf7d0",
    wash2: "#a7f3d0",
    ring: "#15803d",
    tint: "#f0fdf4",
    art: `
        <path d="M32 76 C30 48 54 34 74 38 C86 42 90 54 84 68 C74 84 42 88 32 76 Z" fill="#4ade80" stroke="#166534" stroke-width="2.6"/>
        <polygon points="44,44 50,32 58,40 66,30 72,40" fill="#facc15"/>
        <circle cx="72" cy="52" r="3" fill="#14532d"/>
        <path d="M68 62 Q76 66 82 60" fill="none" stroke="#14532d" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "איש שלג",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#e0f2fe",
    wash2: "#bae6fd",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <circle cx="60" cy="74" r="22" fill="#ffffff" stroke="#64748b" stroke-width="2.4"/>
        <circle cx="60" cy="44" r="16" fill="#ffffff" stroke="#64748b" stroke-width="2.4"/>
        <polygon points="60,44 78,48 60,51" fill="#f97316"/>
        <rect x="44" y="56" width="32" height="7" rx="3" fill="#ef4444"/>
        <circle cx="54" cy="40" r="2.2" fill="#0f172a"/><circle cx="66" cy="40" r="2.2" fill="#0f172a"/>
      `,
  },
  {
    name: "חייזר חברותי",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#bbf7d0",
    wash2: "#ddd6fe",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <line x1="48" y1="36" x2="40" y2="20" stroke="#16a34a" stroke-width="3"/><circle cx="40" cy="20" r="4" fill="#fde047"/>
        <line x1="72" y1="36" x2="80" y2="20" stroke="#16a34a" stroke-width="3"/><circle cx="80" cy="20" r="4" fill="#fde047"/>
        <ellipse cx="60" cy="62" rx="26" ry="28" fill="#86efac" stroke="#166534" stroke-width="2.6"/>
        <circle cx="48" cy="56" r="5" fill="#14532d"/><circle cx="60" cy="50" r="5" fill="#14532d"/><circle cx="72" cy="56" r="5" fill="#14532d"/>
        <path d="M50 72 Q60 79 70 72" fill="none" stroke="#14532d" stroke-width="2.2" stroke-linecap="round"/>
      `,
  },
  {
    name: "נינג׳ה קטן",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#cbd5e1",
    wash2: "#fecaca",
    ring: "#1e293b",
    tint: "#f8fafc",
    art: `
        <circle cx="60" cy="60" r="28" fill="#1e293b" stroke="#0f172a" stroke-width="2.6"/>
        <rect x="34" y="46" width="52" height="16" rx="6" fill="#fed7aa"/>
        <circle cx="50" cy="54" r="3" fill="#0f172a"/><circle cx="70" cy="54" r="3" fill="#0f172a"/>
        <line x1="34" y1="40" x2="86" y2="40" stroke="#ef4444" stroke-width="5"/>
      `,
  },
  {
    name: "מכונית מרוץ",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fecaca",
    wash2: "#fde68a",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <path d="M24 72 L28 56 L46 44 L78 44 L96 58 L96 72 Z" fill="#ef4444" stroke="#991b1b" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="42" cy="76" r="10" fill="#1f2937"/><circle cx="78" cy="76" r="10" fill="#1f2937"/>
        <circle cx="42" cy="76" r="4" fill="#e2e8f0"/><circle cx="78" cy="76" r="4" fill="#e2e8f0"/>
      `,
  },
  {
    name: "רכבת צבעונית",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#fde68a",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <rect x="26" y="48" width="58" height="30" rx="6" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2.6"/>
        <rect x="64" y="32" width="14" height="16" fill="#ef4444" stroke="#991b1b" stroke-width="2"/>
        <circle cx="42" cy="82" r="9" fill="#1f2937"/><circle cx="72" cy="82" r="9" fill="#1f2937"/>
        <circle cx="78" cy="22" r="5" fill="#cbd5e1"/><circle cx="88" cy="16" r="4" fill="#e2e8f0"/>
      `,
  },
  {
    name: "נסיכת שלג",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#bae6fd",
    wash2: "#e9d5ff",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <polygon points="44,32 52,18 60,28 68,18 76,32" fill="#7dd3fc" stroke="#0284c7" stroke-width="2"/>
        <circle cx="60" cy="46" r="14" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/>
        <polygon points="60,60 32,94 88,94" fill="#38bdf8" stroke="#0369a1" stroke-width="2.4"/>
      `,
  },
  {
    name: "בת ים קסומה",
    defaultMedium: "pencil",
    shape: "cloud",
    wash1: "#a7f3d0",
    wash2: "#bae6fd",
    ring: "#0d9488",
    tint: "#f0fdfa",
    art: `
        <circle cx="60" cy="36" r="12" fill="#fed7aa" stroke="#9a3412" stroke-width="2"/>
        <path d="M52 48 Q60 66 48 84 L72 84 Q60 66 68 48 Z" fill="#14b8a6" stroke="#0f766e" stroke-width="2.4"/>
        <polygon points="48,84 36,96 60,90 84,96 72,84" fill="#2dd4bf" stroke="#0f766e" stroke-width="2"/>
      `,
  },
  {
    name: "גיבורת על",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fbcfe8",
    wash2: "#fde68a",
    ring: "#db2777",
    tint: "#fdf2f8",
    art: `
        <circle cx="60" cy="48" r="18" fill="#fed7aa" stroke="#9a3412" stroke-width="2.4"/>
        <path d="M44 44 L76 44 L74 52 L60 48 L46 52 Z" fill="#ec4899"/>
        <polygon points="60,66 44,94 76,94" fill="#a855f7" stroke="#6b21a8" stroke-width="2.4"/>
        <circle cx="60" cy="78" r="5" fill="#fde047"/>
      `,
  },
  {
    name: "כדורגל",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#dcfce7",
    wash2: "#e2e8f0",
    ring: "#16a34a",
    tint: "#f0fdf4",
    art: `
        <circle cx="60" cy="60" r="30" fill="#ffffff" stroke="#1e293b" stroke-width="2.8"/>
        <polygon points="60,44 74,54 68,70 52,70 46,54" fill="#1e293b"/>
      `,
  },
  {
    name: "כדורסל",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fed7aa",
    wash2: "#fde68a",
    ring: "#ea580c",
    tint: "#fff7ed",
    art: `
        <circle cx="60" cy="60" r="30" fill="#f97316" stroke="#7c2d12" stroke-width="2.8"/>
        <line x1="30" y1="60" x2="90" y2="60" stroke="#7c2d12" stroke-width="2.6"/>
        <line x1="60" y1="30" x2="60" y2="90" stroke="#7c2d12" stroke-width="2.6"/>
      `,
  },
  {
    name: "גיטרה",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fde68a",
    wash2: "#fed7aa",
    ring: "#b45309",
    tint: "#fffbeb",
    art: `
        <g transform="rotate(-35 60 60)">
        <rect x="55" y="18" width="10" height="40" fill="#78350f"/>
        <circle cx="60" cy="68" r="20" fill="#f59e0b" stroke="#92400e" stroke-width="2.6"/>
        <circle cx="60" cy="68" r="7" fill="#451a03"/>
        </g>
      `,
  },
  {
    name: "תופים",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fecaca",
    wash2: "#fde68a",
    ring: "#dc2626",
    tint: "#fef2f2",
    art: `
        <ellipse cx="60" cy="48" rx="30" ry="12" fill="#fef9c3" stroke="#991b1b" stroke-width="2.6"/>
        <rect x="30" y="48" width="60" height="30" fill="#ef4444" stroke="#991b1b" stroke-width="2.6"/>
        <line x1="34" y1="24" x2="64" y2="48" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
        <line x1="86" y1="24" x2="56" y2="48" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      `,
  },
  {
    name: "תו מוזיקלי",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#e9d5ff",
    wash2: "#fbcfe8",
    ring: "#7e22ce",
    tint: "#faf5ff",
    art: `
        <circle cx="44" cy="76" r="11" fill="#a855f7" stroke="#581c87" stroke-width="2.4"/>
        <circle cx="76" cy="70" r="11" fill="#ec4899" stroke="#9d174d" stroke-width="2.4"/>
        <path d="M54 76 V34 L86 28 V70" fill="none" stroke="#581c87" stroke-width="5" stroke-linejoin="round"/>
      `,
  },
  {
    name: "מצלמה",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#bae6fd",
    wash2: "#e2e8f0",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <rect x="26" y="42" width="68" height="44" rx="10" fill="#475569" stroke="#0f172a" stroke-width="2.6"/>
        <rect x="44" y="32" width="24" height="10" rx="3" fill="#64748b"/>
        <circle cx="60" cy="64" r="14" fill="#38bdf8" stroke="#f8fafc" stroke-width="3.5"/>
      `,
  },
  {
    name: "אופניים",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#bbf7d0",
    wash2: "#bae6fd",
    ring: "#059669",
    tint: "#f0fdf4",
    art: `
        <circle cx="36" cy="72" r="16" fill="none" stroke="#334155" stroke-width="4"/>
        <circle cx="84" cy="72" r="16" fill="none" stroke="#334155" stroke-width="4"/>
        <path d="M36 72 L56 50 L84 72 L56 72 Z" fill="none" stroke="#10b981" stroke-width="4" stroke-linejoin="round"/>
      `,
  },
  {
    name: "סקייטבורד",
    defaultMedium: "watercolor",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#bae6fd",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <rect x="20" y="54" width="80" height="12" rx="6" transform="rotate(-10 60 60)" fill="#f43f5e" stroke="#881337" stroke-width="2.4"/>
        <circle cx="38" cy="76" r="7" fill="#334155"/><circle cx="82" cy="68" r="7" fill="#334155"/>
      `,
  },
  {
    name: "ספר קסום",
    defaultMedium: "pencil",
    shape: "stamp",
    wash1: "#fde68a",
    wash2: "#c7d2fe",
    ring: "#4f46e5",
    tint: "#eef2ff",
    art: `
        <path d="M24 38 Q42 30 60 40 Q78 30 96 38 V84 Q78 76 60 86 Q42 76 24 84 Z" fill="#fef3c7" stroke="#4338ca" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="60" y1="40" x2="60" y2="86" stroke="#4338ca" stroke-width="2.6"/>
      `,
  },
  {
    name: "מכחול וצבעים",
    defaultMedium: "watercolor",
    shape: "cloud",
    wash1: "#fbcfe8",
    wash2: "#fde68a",
    ring: "#9333ea",
    tint: "#fdf2f8",
    art: `
        <ellipse cx="60" cy="62" rx="32" ry="24" fill="#fde68a" stroke="#92400e" stroke-width="2.6"/>
        <circle cx="44" cy="54" r="6" fill="#ef4444"/><circle cx="62" cy="48" r="6" fill="#3b82f6"/>
        <circle cx="76" cy="58" r="6" fill="#22c55e"/><circle cx="52" cy="72" r="5" fill="#a855f7"/>
      `,
  },
  {
    name: "בלון כחול",
    defaultMedium: "pencil",
    shape: "circle",
    wash1: "#bae6fd",
    wash2: "#dbeafe",
    ring: "#0284c7",
    tint: "#f0f9ff",
    art: `
        <ellipse cx="60" cy="48" rx="22" ry="26" fill="#38bdf8" stroke="#0369a1" stroke-width="2.6"/>
        <path d="M60 74 Q54 86 64 96" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="52" cy="38" rx="4" ry="8" fill="#e0f2fe" opacity="0.8"/>
      `,
  },
  {
    name: "מטרייה צבעונית",
    defaultMedium: "watercolor",
    shape: "stamp",
    wash1: "#fbcfe8",
    wash2: "#bae6fd",
    ring: "#ec4899",
    tint: "#fdf2f8",
    art: `
        <path d="M24 58 A36 30 0 0 1 96 58 Z" fill="#ec4899" stroke="#9d174d" stroke-width="2.6"/>
        <path d="M60 58 V86 Q60 94 52 94" fill="none" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      `,
  },
  {
    name: "שעון חול",
    defaultMedium: "pencil",
    shape: "tag",
    wash1: "#fde68a",
    wash2: "#e9d5ff",
    ring: "#b45309",
    tint: "#fffbeb",
    art: `
        <rect x="38" y="24" width="44" height="6" rx="3" fill="#78350f"/><rect x="38" y="90" width="44" height="6" rx="3" fill="#78350f"/>
        <polygon points="42,30 78,30 60,60" fill="#fde047" stroke="#92400e" stroke-width="2.4"/>
        <polygon points="42,90 78,90 60,60" fill="#fef3c7" stroke="#92400e" stroke-width="2.4"/>
      `,
  },
  {
    name: "לב נוצץ",
    defaultMedium: "watercolor",
    shape: "circle",
    wash1: "#fbcfe8",
    wash2: "#fecaca",
    ring: "#e11d48",
    tint: "#fff1f2",
    art: `
        <path d="M60 88 C32 68 24 44 40 32 C50 26 58 34 60 40 C62 34 70 26 80 32 C96 44 88 68 60 88 Z" fill="#fb7185" stroke="#be123c" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="46" cy="44" r="4" fill="#ffffff" opacity="0.7"/>
      `,
  },
];
