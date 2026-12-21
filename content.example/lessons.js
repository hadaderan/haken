// Public SAMPLE learning content, so the site works right after cloning.
// Put your own content in content/lessons.js (same shape). That file is ignored by git and,
// when present, is loaded after this one and replaces it.
window.APP_CONTENT = (function () {
  // Reading stories: each page is a list of lines (with nikud).
  const DEFAULT_STORIES = [
    {
      id: "story_sample_cat",
      title: "חָתוּל בַּגַּן",
      emoji: "🐱",
      difficulty: 1,
      level: "רמה 1 • קמץ-פתח פשוט",
      readCount: 0,
      lastReadDate: "",
      pages: [
        ["חָתוּל בָּא לַגַּן.", "הֶחָתוּל רָץ, הֶחָתוּל קָפַץ!"],
        ["הֶחָתוּל רָאָה פַּרְפַּר.", "הַפַּרְפַּר עָף, וְהֶחָתוּל צָחַק."],
      ],
    },
  ];

  // Reading mini-games: q = question, a = right answer, opts = choices (including a).
  const READING_GAMES = {
    opposites: {
      prompt: "מה ההפך מהמילה הזו?",
      items: [{ q: "גָּדוֹל", a: "קָטָן", opts: ["קָטָן", "חָדָשׁ", "חַם"] }],
    },
    gender: {
      prompt: "איך אומרים את המילה הזו בנקבה / בזכר?",
      items: [{ q: "יֶלֶד 👦 ←", a: "יַלְדָּה", opts: ["יַלְדָּה", "יְלָדִים", "אַבָּא"] }],
    },
    wordpic: {
      prompt: "קראו את המילה ובחרו את התמונה המתאימה!",
      items: [{ q: "יָם", a: "🌊", opts: ["🌊", "🌳", "☀️"] }],
    },
  };

  // English: letters, words (word -> [emoji, Hebrew]) and lessons.
  const EN_LETTERS = {
    A: { name: "ay", sound: "אַ", w: "apple", e: "🍎", he: "תפוח" },
    B: { name: "bee", sound: "בּ", w: "ball", e: "⚽", he: "כדור" },
    C: { name: "see", sound: "ק", w: "cat", e: "🐱", he: "חתול" },
    D: { name: "dee", sound: "ד", w: "dog", e: "🐶", he: "כלב" },
  };
  const EN_WORDS = {
    cat: ["🐱", "חתול"], hat: ["🎩", "כובע"], dog: ["🐶", "כלב"], sun: ["☀️", "שמש"],
    bed: ["🛏️", "מיטה"], pig: ["🐷", "חזיר"],
  };
  const EN_LESSONS = [
    { kind: "letters", title: "האותיות A B C D", items: ["A", "B", "C", "D"] },
    { kind: "words", title: "מילים ראשונות", items: ["cat", "hat", "dog", "sun", "bed", "pig"] },
  ];

  return { DEFAULT_STORIES, READING_GAMES, EN_LETTERS, EN_WORDS, EN_LESSONS };
})();
