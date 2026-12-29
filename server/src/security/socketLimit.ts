const hits = new Map<string, number[]>();

export function allowSocketMessage(userId: string, now = Date.now(), limit = 20, windowMs = 60_000) {
  const recent = (hits.get(userId) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(userId, recent);
    return false;
  }
  recent.push(now);
  hits.set(userId, recent);
  return true;
}

export function resetSocketLimits() {
  hits.clear();
}
