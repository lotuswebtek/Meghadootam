import type { InstanceConfig, Note } from "./api";
import { reportButton } from "./safety";
import { emptyState, escapeHtml, skeletonList } from "./ui";

export type EventsState = {
  items: Note[];
  view: "list" | "map";
  mode: "ALL" | "ONLINE" | "IN_PERSON";
  tag: string;
  date: string;
};

export function emptyEvents(): EventsState {
  return { items: [], view: "list", mode: "ALL", tag: "All", date: "" };
}

function hoursLeft(expiresAt: string) {
  return Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 36e5));
}

function eventCard(note: Note, ownHandle: string) {
  const when = note.scheduledFor ? new Date(note.scheduledFor).toLocaleString() : `${hoursLeft(note.expiresAt)}h left`;
  return `
    <article class="card drift-card">
      <div class="card-top">
        <span class="pill">${note.mode === "ONLINE" ? "Online" : "In person"}</span>
        <span class="muted">${when}</span>
      </div>
      <h3>${escapeHtml(note.title)}</h3>
      <p class="muted">${escapeHtml(note.description)}</p>
      <p class="muted">Host · ${escapeHtml(note.hostLabel ?? note.author.handle)} ${
        note.author.verified ? `<span class="verified">Verified</span>` : ""
      }</p>
      <p class="muted">${escapeHtml(note.venueArea ?? note.city ?? "Worldwide")} · approximate area only</p>
      ${note.exactVenue ? `<p class="notice">Exact venue: ${escapeHtml(note.exactVenue)}</p>` : ""}
      <div class="chip-row">${note.interestTags.map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("")}</div>
      <div class="meter"><span class="men" style="width:${(note.balance.men / 3) * 100}%"></span><span class="women" style="width:${(note.balance.women / 3) * 100}%"></span></div>
      <p class="muted">${note.balance.men}/3 Men, ${note.balance.women}/3 Women</p>
      <div class="row">
        <button class="${note.joined ? "ghost-btn" : "note-btn"}" data-join="${note.id}" data-joined="${note.joined}" type="button">
          ${note.joined ? "Leave this event" : "Join this event"}
        </button>
        ${note.author.handle === ownHandle ? "" : reportButton(note.author.handle)}
      </div>
    </article>
  `;
}

export function eventsView(events: EventsState, config: InstanceConfig | null, ownHandle: string, loading = false) {
  const pins = new Map<string, number>();
  for (const note of events.items) {
    const area = note.venueArea ?? note.city ?? "Worldwide";
    pins.set(area, (pins.get(area) ?? 0) + 1);
  }

  return `
    <div class="chip-row">
      <button class="chip ${events.view === "list" ? "active" : ""}" data-event-view="list" type="button">List</button>
      <button class="chip ${events.view === "map" ? "active" : ""}" data-event-view="map" type="button">Map</button>
      <button class="chip ${events.mode === "ALL" ? "active" : ""}" data-event-mode="ALL" type="button">All</button>
      <button class="chip ${events.mode === "ONLINE" ? "active" : ""}" data-event-mode="ONLINE" type="button">Online</button>
      <button class="chip ${events.mode === "IN_PERSON" ? "active" : ""}" data-event-mode="IN_PERSON" type="button">In person</button>
    </div>
    <div class="chip-row">
      ${["All", ...(config?.interestTags ?? [])]
        .map((tag) => `<button class="chip ${events.tag === tag ? "active" : ""}" data-event-tag="${tag}" type="button">${tag}</button>`)
        .join("")}
    </div>
    <label>Date <input id="eventDate" type="date" value="${events.date}" /></label>
    <button class="note-btn compact" id="hostEvent" type="button">Host an event</button>
    ${
      events.view === "map"
        ? `<div class="event-map">
            ${
              loading
                ? skeletonList(2)
                : pins.size
                ? [...pins.entries()]
                    .map(
                      ([area, count]) => `
                  <article class="card event-pin">
                    <p class="eyebrow">Approximate area</p>
                    <h3>${escapeHtml(area)}</h3>
                    <p class="muted">${count} gathering${count === 1 ? "" : "s"}</p>
                  </article>`,
                    )
                    .join("")
                : emptyState("Event map", "No hosted events in this filter yet.")
            }
          </div>`
        : loading
          ? skeletonList()
          : `<div class="feed">
            ${
              events.items.length
                ? events.items.map((note) => eventCard(note, ownHandle)).join("")
                : emptyState("Community events", "No hosted events yet. Open one for your city or an online circle.")
            }
          </div>`
    }
  `;
}

export function eventDialogHtml(config: InstanceConfig | null) {
  return `
    <dialog id="eventDialog">
      <form method="dialog" id="eventForm" class="panel">
        <h3>Host a community event</h3>
        <label>Title<input name="title" required maxlength="80" /></label>
        <label>Invitation<textarea name="description" required maxlength="280"></textarea></label>
        <label>Mode
          <select name="mode">
            <option value="ONLINE">Online · worldwide</option>
            <option value="IN_PERSON">In person · same city</option>
          </select>
        </label>
        <label>Starts at<input name="scheduledFor" type="datetime-local" required /></label>
        <label>Approximate area<input name="venueArea" maxlength="80" placeholder="Andheri, Mumbai" /></label>
        <label>Exact venue, shown only after the lounge fills<input name="exactVenue" maxlength="120" /></label>
        <fieldset>
          <legend>Interest tags</legend>
          <div class="chip-row wrap">
            ${(config?.interestTags ?? [])
              .map((tag) => `<label class="chip"><input type="checkbox" name="tags" value="${tag}" /> ${tag}</label>`)
              .join("")}
          </div>
        </fieldset>
        <div class="row">
          <button class="ghost-btn" value="cancel">Cancel</button>
          <button class="note-btn" value="submit">Publish event</button>
        </div>
      </form>
    </dialog>
  `;
}
