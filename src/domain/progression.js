// How difficulty, required units and sticker rarity grow along an album. Pure.

// Progressive difficulty & rarity rules across an album (e.g. 16 steps = ~3-4 weeks)
export function getStepProgression(stepNumber, totalSteps, perToken = 4) {
  const ratio = stepNumber / Math.max(1, totalSteps);
  let difficulty = 1;
  let requiredUnits = 1;
  if (ratio > 0.68) {
    difficulty = 3;
    requiredUnits = 2; // Final stretch requires 2 booklets/exercises per sticker!
  } else if (ratio > 0.32) {
    difficulty = 2;
    requiredUnits = 1;
  }

  let rarity = "normal";
  if (stepNumber === totalSteps) {
    rarity = "gold";
  } else if (perToken > 0 && stepNumber % perToken === 0) {
    rarity = "silver";
  }

  return { difficulty, requiredUnits, rarity };
}

export function getDifficultyLabel(level) {
  if (level === 3) return "רמה 3 • אתגר";
  if (level === 2) return "רמה 2 • מתקדם";
  return "רמה 1 • התחלה";
}
