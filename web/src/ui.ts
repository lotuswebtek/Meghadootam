export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function emptyState(title: string, body: string) {
  return `<div class="empty"><p class="eyebrow">${escapeHtml(title)}</p><p>${escapeHtml(body)}</p></div>`;
}

export function skeletonList(count = 3) {
  return `<div class="feed" aria-busy="true" aria-live="polite">
    ${Array.from({ length: count }, () => `<article class="card skeleton" aria-hidden="true"><span></span><span></span><span></span></article>`).join("")}
  </div>`;
}

export function celebrationHtml(show: boolean) {
  if (!show) return "";
  return `
    <div class="celebrate" role="status">
      <article class="card celebrate-card">
        <div class="celebrate-cloud" aria-hidden="true"></div>
        <p class="eyebrow">3 + 3</p>
        <h3>This cloud is full</h3>
        <p class="muted">A private lounge is ready for the six of you.</p>
        <button class="note-btn" id="dismissCelebrate" type="button">Open Circles</button>
      </article>
    </div>
  `;
}
