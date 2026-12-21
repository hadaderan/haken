// Randomness for the games, with the random source passed in (tests use a fixed one)

// A shuffled copy (Fisher–Yates)
export function shuffleArray(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// One element at random
export function pick(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}
