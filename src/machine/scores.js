// The high score table: the top 5 scores for each cart, kept on the device.
export const TABLE_SIZE = 5;

export const scoresKey = (cartName) => `gloam:scores:${cartName || 'untitled'}`;

export function readScores(storage, cartName) {
  try {
    const t = JSON.parse(storage.get(scoresKey(cartName)) || '[]');
    return Array.isArray(t) ? t.filter((n) => typeof n === 'number' && n > 0).sort((a, b) => b - a).slice(0, TABLE_SIZE) : [];
  } catch {
    return [];
  }
}

// Adds a score. place is where it landed (1 is the top), or 0 if it didn't make the table.
export function addScore(storage, cartName, score) {
  const table = readScores(storage, cartName);
  let place = table.findIndex((s) => score > s) + 1;
  if (!place && table.length < TABLE_SIZE) place = table.length + 1;
  if (place) {
    table.splice(place - 1, 0, score);
    table.length = Math.min(table.length, TABLE_SIZE);
    storage.set(scoresKey(cartName), JSON.stringify(table));
  }
  return { table, place };
}
