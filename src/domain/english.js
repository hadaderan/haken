// Rules of the English lessons that depend on the content (src/content.js EN_LETTERS)

// The "which letter does it start with?" stage shows a letter's example word without its first letter
// and expects the letter. It may only ask letters whose example word really starts with them
// (X's example is "box").
export function startsStageLetters(items, letters) {
  return items.filter((key) => {
    const word = letters[key] && letters[key].w;
    return typeof word === "string" && word.length > 1 && word[0].toUpperCase() === key;
  });
}
