// English lessons: letters and very simple words. Every album card of an English mission is a lesson;
// finishing all its small games earns the card one unit (src/domain/awards.js).

import { EN_LESSONS, EN_LETTERS, EN_WORDS } from "../content.js";
import { startsStageLetters } from "../domain/english.js";
import { shuffleArray } from "../domain/random.js";
import { renderHandDrawnStickerSvg, resolveMedium } from "../stickers/render.js";
import { launchConfetti } from "../ui/confetti.js";
import { closeModal, openModal } from "../ui/modal.js";
import * as commands from "../state/commands.js";
import { html, raw, setHtml } from "../ui/dom.js";

export function createEnglish(app) {
  const { getActiveChild, getActiveMission, here, openBookModal, run } = app;

  function getEnglishLesson(itemId) {
    const n = Math.max(1, Number(itemId) || 1);
    if (n <= EN_LESSONS.length) return EN_LESSONS[n - 1];
    // Beyond the core lessons: review mixes of 10 three-letter words, fixed per card
    const pool = Object.keys(EN_WORDS).filter((w) => w.length === 3);
    let seed = n * 7919;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const picked = [...pool].sort(() => rand() - 0.5).slice(0, 10);
    if (picked.length === 0) return { kind: "letters", title: "האותיות A B C D", items: ["A", "B", "C", "D"].filter((k) => EN_LETTERS[k]) };
    return { kind: "words", title: `חזרה מעורבת ${n - EN_LESSONS.length}`, items: picked };
  }

  // Spoken English (built into the phone / browser); silent if not available
  let enVoice = null;

  function pickEnglishVoice() {
    if (!("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    enVoice =
      voices.find((v) => /en[-_]US/i.test(v.lang) && /samantha|google us|aria|jenny/i.test(v.name)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
  }

  if ("speechSynthesis" in window) {
    pickEnglishVoice();
    window.speechSynthesis.addEventListener?.("voiceschanged", pickEnglishVoice);
  }

  function speakEnglish(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    if (enVoice) u.voice = enVoice;
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  }

  const EN_STAGE_INFO = {
    learn: { icon: "👀", name: "מכירים" },
    hear: { icon: "👂", name: "איזו אות שמעת?" },
    starts: { icon: "🔍", name: "באיזו אות מתחילה?" },
    picture: { icon: "🖼️", name: "מילה ותמונה" },
    listen: { icon: "👂", name: "איזו מילה שמעת?" },
    memory: { icon: "🃏", name: "משחק זיכרון" },
    build: { icon: "🧩", name: "בונים מילה" },
  };

  let enLesson = null; // { bookId, lesson, stages, stageIdx, round, rounds, mistakes, memory, build }

  function enEntry(key, kind) {
    if (kind === "letters") {
      const L = EN_LETTERS[key];
      return { key, text: key, lower: key.toLowerCase(), say: L.name, emoji: L.e, word: L.w, he: L.he, sound: L.sound };
    }
    const [emoji, he] = EN_WORDS[key] || ["⭐", ""];
    return { key, text: key, say: key, emoji, he };
  }

  function enDistractors(correct, pool, n = 2) {
    return shuffleArray(pool.filter((k) => k !== correct)).slice(0, n);
  }

  function openEnglishLesson(bookId) {
    const mission = getActiveMission();
    const book = mission.items.find((b) => b.id === bookId);
    if (!book) return;
    const lesson = getEnglishLesson(book.id);
    let stages =
      lesson.kind === "letters" ? ["learn", "hear", "starts", "memory"] : ["learn", "picture", "listen", "memory", "build"];
    // No letter of this lesson fits the "starts" stage (e.g. only X, whose example is "box"): skip it
    if (lesson.kind === "letters" && !startsStageLetters(lesson.items, EN_LETTERS).length) stages = stages.filter((s) => s !== "starts");
    enLesson = { bookId, lesson, stages, stageIdx: 0, mistakes: 0 };
    startEnStage();
    openModal("english-modal");
  }

  function enPool() {
    // Letters: the lesson's letters plus the ones around them, so there are always 3 choices
    const { lesson } = enLesson;
    if (lesson.kind !== "letters") return lesson.items;
    const all = Object.keys(EN_LETTERS);
    const first = all.indexOf(lesson.items[0]);
    return all.slice(Math.max(0, first - 2), Math.min(all.length, first + lesson.items.length + 2));
  }

  function startEnStage() {
    const st = enLesson;
    const stage = st.stages[st.stageIdx];
    const items = st.lesson.items;
    st.round = 0;
    if (stage === "learn") st.rounds = [...items];
    else if (stage === "listen") st.rounds = shuffleArray(items).slice(0, Math.min(6, items.length));
    else if (stage === "build") st.rounds = shuffleArray(items.filter((w) => w.length <= 4)).slice(0, 4);
    else if (stage === "memory") st.rounds = [null];
    else if (stage === "starts") st.rounds = shuffleArray(startsStageLetters(items, EN_LETTERS));
    else st.rounds = shuffleArray(items);
    renderEnglishLesson();
  }

  function enNextRound() {
    const st = enLesson;
    st.round += 1;
    if (st.round < st.rounds.length) return renderEnglishLesson();
    st.stageIdx += 1;
    if (st.stageIdx < st.stages.length) {
      launchConfetti();
      return startEnStage();
    }
    finishEnglishLesson();
  }

  function enHeader() {
    const st = enLesson;
    const stage = st.stages[st.stageIdx];
    const info = EN_STAGE_INFO[stage] || { icon: "🏆", name: "סיום" };
    const steps = st.stages.map((s, i) => {
      const cls = i < st.stageIdx ? "done" : i === st.stageIdx ? "now" : "";
      const line = i ? html`<span class="en-step-line" aria-hidden="true"></span>` : "";
      return html`${line}<span class="en-step ${cls}" title="${EN_STAGE_INFO[s].name}">${i < st.stageIdx ? "✓" : EN_STAGE_INFO[s].icon}</span>`;
    });
    const total = st.rounds ? st.rounds.length : 0;
    return html`
      <div class="en-topic">${st.lesson.title}</div>
      <div class="en-progress">${steps}</div>
      <div class="en-stage-title">
        <span>${info.icon} ${info.name}</span>
        ${total > 1 ? html`<span class="en-round" dir="ltr">${Math.min(st.round + 1, total)} / ${total}</span>` : ""}
      </div>`;
  }

  function enSpeakBtn(say, label = "להקשיב") {
    return html`<button type="button" class="en-speak-btn" data-say="${say}" aria-label="${label}">🔊 <span>${label}</span></button>`;
  }

  function renderEnglishLesson() {
    const st = enLesson;
    const body = document.getElementById("english-body");
    document.getElementById("english-modal-title").textContent = `🔤 שיעור ${st.bookId}`;
    const stage = st.stages[st.stageIdx];
    const kind = st.lesson.kind;
    const key = st.rounds[st.round];
    const cur = key ? enEntry(key, kind) : null;
    const parts = [enHeader()];

    if (stage === "learn") {
      parts.push(html`
        <div class="en-card en-learn">
          ${
            kind === "letters"
              ? html`<div class="en-big-letter" dir="ltr">${cur.text}<span>${cur.lower}</span></div>
                 <div class="en-pic-line"><span class="en-emoji">${cur.emoji}</span><span class="en-word-small" dir="ltr"><b>${cur.text}</b>${cur.word.slice(1)}</span></div>
                 <div class="en-hint">נשמעת כמו <b>${cur.sound}</b> · ${cur.he}</div>`
              : html`<div class="en-emoji en-emoji-xl">${cur.emoji}</div>
                 <div class="en-big-word" dir="ltr">${cur.text}</div>
                 <div class="en-hint">${cur.he}</div>`
          }
          ${enSpeakBtn(kind === "letters" ? `${cur.say}. ${cur.word}` : cur.say)}
        </div>
        <p class="en-tip">${kind === "letters" ? "אומרים את שם האות בקול" : "קוראים את המילה בקול"}, ואז לוחצים:</p>
        <button type="button" class="pill-btn primary-pill en-next-btn" data-en-next>${
          kind === "letters" ? "אמרתי!" : "קראתי!"
        } הבא ←</button>`);
    } else if (stage === "hear" || stage === "starts" || stage === "picture" || stage === "listen") {
      const pool = stage === "hear" || stage === "starts" ? enPool() : st.lesson.items;
      const options = shuffleArray([key, ...enDistractors(key, pool)]);
      let prompt = "";
      let optHtml = "";
      if (stage === "hear") {
        prompt = html`<div class="en-prompt">${enSpeakBtn(cur.say, "לשמוע שוב")}</div>`;
        optHtml = options.map((o) => html`<button type="button" class="en-opt en-opt-letter" dir="ltr" data-en-opt="${o}">${o}</button>`);
      } else if (stage === "starts") {
        prompt = html`<div class="en-prompt"><div class="en-emoji en-emoji-xl">${cur.emoji}</div>
          <div class="en-word-small" dir="ltr">_${cur.word.slice(1)}</div>${enSpeakBtn(cur.word, "לשמוע")}
          <p>באיזו אות מתחילה המילה?</p></div>`;
        optHtml = options.map((o) => html`<button type="button" class="en-opt en-opt-letter" dir="ltr" data-en-opt="${o}">${o}</button>`);
      } else if (stage === "picture") {
        prompt = html`<div class="en-prompt"><div class="en-big-word" dir="ltr">${cur.text}</div><p>קוראים את המילה — איזו תמונה מתאימה?</p></div>`;
        optHtml = options
          .map((o) => html`<button type="button" class="en-opt en-opt-pic" data-en-opt="${o}" aria-label="תמונה">${enEntry(o, kind).emoji}</button>`);
      } else {
        prompt = html`<div class="en-prompt">${enSpeakBtn(cur.say, "לשמוע שוב")}</div>`;
        optHtml = options.map((o) => html`<button type="button" class="en-opt en-opt-word" dir="ltr" data-en-opt="${o}">${o}</button>`);
      }
      parts.push(html`<div class="en-card">${prompt}<div class="en-options">${optHtml}</div></div>`);
    } else if (stage === "memory") {
      if (!st.memory) {
        const keys = shuffleArray(st.lesson.items).slice(0, 6);
        const cards = [];
        keys.forEach((k) => {
          const e = enEntry(k, kind);
          cards.push({ pair: k, face: kind === "letters" ? e.text : e.emoji, cls: kind === "letters" ? "letter" : "pic" });
          cards.push({ pair: k, face: kind === "letters" ? e.lower : e.text, cls: kind === "letters" ? "letter" : "word" });
        });
        st.memory = { cards: shuffleArray(cards), open: [], matched: new Set(), busy: false };
      }
      const m = st.memory;
      parts.push(html`
        <p class="en-tip">${kind === "letters" ? "מוצאים זוגות: אות גדולה + אות קטנה" : "מוצאים זוגות: מילה + תמונה"}</p>
        <div class="en-memory-grid" data-count="${m.cards.length}">
          ${m.cards
            .map((c, i) => {
              const shown = m.open.includes(i) || m.matched.has(c.pair);
              return html`<button type="button" class="en-mem ${shown ? "flipped" : ""} ${m.matched.has(c.pair) ? "matched" : ""}" data-en-mem="${i}" aria-label="קלף">
                <span class="en-mem-back" aria-hidden="true">?</span>
                <span class="en-mem-face en-mem-${c.cls}" dir="ltr">${shown ? c.face : ""}</span>
              </button>`;
            })}
        </div>`);
    } else if (stage === "build") {
      if (!st.build || st.build.word !== key) {
        const tiles = shuffleArray([...key].map((ch, i) => ({ ch, id: i })));
        st.build = { word: key, tiles, placed: [] };
      }
      const b = st.build;
      parts.push(html`
        <div class="en-card">
          <div class="en-prompt"><div class="en-emoji en-emoji-xl">${cur.emoji}</div>${enSpeakBtn(cur.say, "לשמוע")}<p>לוחצים על האותיות לפי הסדר</p></div>
          <div class="en-slots" dir="ltr">${[...key]
            .map((_, i) => html`<span class="en-slot ${b.placed[i] !== undefined ? "filled" : ""}">${b.placed[i] !== undefined ? key[i] : ""}</span>`)}</div>
          <div class="en-tiles" dir="ltr">${b.tiles
            .map((t) => html`<button type="button" class="en-tile" data-en-tile="${t.id}" ${b.placed.includes(t.id) ? "disabled" : ""}>${t.ch}</button>`)}</div>
        </div>`);
    }

    setHtml(body, html`${parts}`);
    // Say it out loud once when a new card / question appears (not on every re-draw)
    const roundId = `${st.stageIdx}-${st.round}`;
    if (cur && st.spokenFor !== roundId && ["learn", "hear", "listen", "build"].includes(stage)) {
      st.spokenFor = roundId;
      speakEnglish(stage === "learn" && kind === "letters" ? `${cur.say}. ${cur.word}` : cur.say);
    }
    body.querySelectorAll("[data-say]").forEach((btn) => btn.addEventListener("click", () => speakEnglish(btn.dataset.say)));
    body.querySelector("[data-en-next]")?.addEventListener("click", enNextRound);
    body.querySelectorAll("[data-en-opt]").forEach((btn) => btn.addEventListener("click", () => enAnswer(btn, key)));
    body.querySelectorAll("[data-en-mem]").forEach((btn) => btn.addEventListener("click", () => enMemoryFlip(Number(btn.dataset.enMem))));
    body.querySelectorAll("[data-en-tile]").forEach((btn) => btn.addEventListener("click", () => enBuildTap(btn)));
  }

  function enAnswer(btn, key) {
    const st = enLesson;
    if (st.locked) return;
    const stage = st.stages[st.stageIdx];
    if (btn.dataset.enOpt === key) {
      st.locked = true;
      btn.classList.add("correct");
      const e = enEntry(key, st.lesson.kind);
      speakEnglish(stage === "starts" ? e.word : e.say);
      setTimeout(() => {
        st.locked = false;
        enNextRound();
      }, 900);
    } else {
      st.mistakes += 1;
      btn.classList.remove("wrong");
      void btn.offsetWidth;
      btn.classList.add("wrong");
      btn.disabled = true;
    }
  }

  function enMemoryFlip(i) {
    const st = enLesson;
    const m = st.memory;
    const card = m.cards[i];
    if (m.busy || m.open.includes(i) || m.matched.has(card.pair)) return;
    m.open.push(i);
    if (m.open.length === 2) {
      const [a, b] = m.open.map((j) => m.cards[j]);
      if (a.pair === b.pair) {
        m.matched.add(a.pair);
        m.open = [];
        speakEnglish(enEntry(a.pair, st.lesson.kind).say);
        renderEnglishLesson();
        if (m.matched.size * 2 === m.cards.length) {
          m.busy = true;
          setTimeout(() => {
            st.memory = null;
            enNextRound();
          }, 900);
        }
        return;
      }
      m.busy = true;
      renderEnglishLesson();
      setTimeout(() => {
        m.open = [];
        m.busy = false;
        renderEnglishLesson();
      }, 1000);
      return;
    }
    renderEnglishLesson();
  }

  function enBuildTap(btn) {
    const st = enLesson;
    const b = st.build;
    const tile = b.tiles.find((t) => t.id === Number(btn.dataset.enTile));
    const need = b.word[b.placed.length];
    if (tile.ch !== need) {
      st.mistakes += 1;
      btn.classList.remove("wrong");
      void btn.offsetWidth;
      btn.classList.add("wrong");
      return;
    }
    b.placed.push(tile.id);
    renderEnglishLesson();
    if (b.placed.length === b.word.length) {
      speakEnglish(b.word);
      document.querySelector(".en-slots")?.classList.add("complete");
      setTimeout(enNextRound, 1000);
    }
  }

  // Gives the lesson's sticker (or one round of it), by the award rule (src/domain/awards.js).
  function awardEnglishLesson(parentOverride = false) {
    const child = getActiveChild();
    const result = run(commands.completeUnit, { ...here(), itemId: enLesson.bookId, override: parentOverride });
    const book = getActiveMission().items.find((b) => b.id === enLesson.bookId);
    return { ...result, status: result.status || "missing", book, child };
  }

  function finishEnglishLesson(parentOverride = false) {
    const st = enLesson;
    st.stageIdx = st.stages.length;
    st.rounds = null;
    const result = awardEnglishLesson(parentOverride);
    const body = document.getElementById("english-body");
    const mission = getActiveMission();
    const book = result.book;
    const stIdx = book ? (typeof book.stickerIndex === "number" ? book.stickerIndex : book.id - 1) : 0;
    const sticker = book ? raw(renderHandDrawnStickerSvg(stIdx, resolveMedium(book, mission), book.rarity || "normal", !book.read)) : "";
    // Always encouraging: 3 stars for (almost) no mistakes, otherwise 2
    const stars = st.mistakes <= 2 ? "⭐⭐⭐" : "⭐⭐";
    let msg = "";
    if (result.status === "earned") {
      msg = html`<h4>יש! מדבקה חדשה!</h4><p>${result.newToken ? "וגם זכות פרס חדשה 🎁" : "המדבקה נכנסה לאלבום"}</p>`;
    } else if (result.status === "progress") {
      msg = html`<h4>כל הכבוד!</h4><p>זה שיעור מתקדם: עשית ${result.done} מתוך ${result.required} פעמים. עוד ${result.required - result.done} ומקבלים את המדבקה!</p>`;
    } else if (result.status === "limit") {
      msg = html`<h4>כל הכבוד!</h4><p>כבר התקבלו כל המדבקות של היום — המדבקה הזו מחכה למחר.</p>
        <button type="button" class="pill-btn secondary-pill en-override-btn" data-en-override>אישור הורה: לתת אותה כבר היום</button>`;
    } else {
      msg = html`<h4>שיעור חוזר — מעולה!</h4><p>המדבקה הזו כבר באלבום. תרגול נוסף תמיד עוזר 💪</p>`;
    }
    setHtml(body, html`
      ${enHeader()}
      <div class="en-finish">
        <div class="en-stars" aria-label="כוכבים">${stars}</div>
        <div class="en-finish-sticker ${book && book.read ? "earned" : "locked"}">${sticker}</div>
        ${msg}
        <div class="en-finish-actions">
          <button type="button" class="pill-btn secondary-pill" data-en-again>🔁 עוד פעם</button>
          <button type="button" class="pill-btn primary-pill" data-en-done>חזרה לאלבום</button>
        </div>
      </div>`);
    if (result.status === "earned" || result.status === "progress") launchConfetti();
    body.querySelector("[data-en-override]")?.addEventListener("click", () => finishEnglishLesson(true));
    body.querySelector("[data-en-again]").addEventListener("click", () => {
      enLesson.stageIdx = 0;
      enLesson.mistakes = 0;
      startEnStage();
    });
    body.querySelector("[data-en-done]").addEventListener("click", () => closeModal("english-modal"));
  }

  document.getElementById("english-parent-btn").addEventListener("click", () => {
    if (enLesson) openBookModal(enLesson.bookId);
  });

  return { getEnglishLesson, openEnglishLesson };
}
