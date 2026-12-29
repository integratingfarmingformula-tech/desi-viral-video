
const adCompletions = new Map();

function makeKey(userId, videoId) {
  return `${userId}:${videoId}`;
}

export function recordAdCompletion(userId, videoId) {
  const key = makeKey(userId, videoId);
  const current = adCompletions.get(key) || 0;

  const updated = current + 1;
  adCompletions.set(key, updated);

  return updated;
}

export function getAdCompletionCount(userId, videoId) {
  return adCompletions.get(makeKey(userId, videoId)) || 0;
}
