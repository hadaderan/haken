// What a child sees after an award (domain/awards.js): the toast text, and whether confetti flies.
// PURE: the caller shows them.

/**
 * @param {object} result   saveItem's or awardUnit's result
 * @param {{ source: "card"|"story", childName: string, storyTitle?: string }} context
 * @returns {{ message: string, confetti: boolean }}
 */
export function awardFeedback(result, { source, childName, storyTitle = "" }) {
  const status = result.status || (result.earned ? "earned" : "saved");
  if (source === "card") {
    if (status !== "earned") return { message: "הפרטים, המדבקה והמשוב נשמרו", confetti: false };
    if (result.rarity === "gold") return { message: `🥇 וואו! מדבקת זהב נדירה ל${childName}!`, confetti: true };
    if (result.rarity === "silver") return { message: `🥈 אלוף/ה! נפתחה מדבקת כסף + זכות פרס ל${childName}!`, confetti: true };
    if (result.newToken) return { message: `יש! מדבקה חדשה + זכות פרס חדשה ל${childName}!`, confetti: true };
    return { message: `כל הכבוד ל${childName}! נוספה מדבקה מצוירת`, confetti: true };
  }
  // A story read to the end is always worth confetti
  const title = `"${storyTitle}"`;
  if (status === "earned") {
    if (result.rarity === "gold") return { message: `🥇 אלוף/ה! סיימת את ${title} וזכית במדבקת זהב נדירה!`, confetti: true };
    if (result.rarity === "silver") return { message: `🥈 יש! סיימת את ${title} וזכית במדבקת כסף!`, confetti: true };
    return { message: `כל הכבוד ל${childName}! סיימת את ${title} וקיבלת מדבקה #${result.itemId}!`, confetti: true };
  }
  if (status === "progress") {
    return { message: `מעולה! התקדמת (${result.done}/${result.required}) בדרך למדבקה #${result.itemId}!`, confetti: true };
  }
  if (status === "limit") {
    return { message: `כל הכבוד! סיימת את ${title} 🌟 כבר התקבלו כל המדבקות של היום — המדבקה מחכה למחר!`, confetti: true };
  }
  return { message: `כל הכבוד ל${childName}! סיימת לקרוא את ${title}`, confetti: true };
}
