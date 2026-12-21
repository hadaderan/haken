// Public SAMPLE learning content, so the site works right after cloning. Copy this folder to content/
// (your own, not in git) and change it; when content/ exists, the site uses it instead of this one.
// Everything the app shows is listed here. To add a story: create stories/<name>.js (copy one), import it
// below and add it to DEFAULT_STORIES. The app checks the shape (tests/contracts/content.test.js).

import storySampleCat from "./stories/sample-cat.js";
import gameOpposites from "./games/opposites.js";
import gameGender from "./games/gender.js";
import gameWordpic from "./games/wordpic.js";
import enLetters from "./english/letters.js";
import enWords from "./english/words.js";
import enLessons from "./english/lessons.js";

export default {
  // Built-in stories, in the order the library shows them
  DEFAULT_STORIES: [storySampleCat],
  READING_GAMES: { opposites: gameOpposites, gender: gameGender, wordpic: gameWordpic },
  EN_LETTERS: enLetters,
  EN_WORDS: enWords,
  EN_LESSONS: enLessons,
};
