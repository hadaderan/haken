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
];
