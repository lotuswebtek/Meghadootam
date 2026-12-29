import { api, type OwnUser } from "./api";
import { emptyState, skeletonList } from "./ui";

export const REPORT_CATEGORIES = [
  ["HARASSMENT", "Harassment"],
  ["INAPPROPRIATE", "Inappropriate content"],
  ["FAKE_PROFILE", "Fake profile"],
  ["ROMANTIC_PRESSURE", "Dating or romantic pressure"],
  ["OTHER", "Other"],
] as const;

export type SafetyState = {
  personaConfigured: boolean;
  verificationStatus: string;
  blocks: Array<{ handle: string; userId: string }>;
  reports: Array<{
    id: string;
    category: string;
    details: string | null;
    emergency: boolean;
    status: string;
    reporterHandle: string;
    targetHandle: string | null;
  }>;
  isAdmin: boolean;
};

export function emptySafety(): SafetyState {
  return {
    personaConfigured: false,
    verificationStatus: "UNVERIFIED",
    blocks: [],
    reports: [],
    isAdmin: false,
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function statusLabel(status: string, verified: boolean) {
  if (verified || status === "VERIFIED") return "Forest Sage · Verified";
  if (status === "PENDING") return "Waiting for Persona";
  if (status === "FAILED") return "Verification did not pass";
  return "Not verified yet";
}

export function reportButton(handle: string, loungeId = "") {
  return `<button class="ghost-btn compact-action" data-report-handle="${escapeHtml(handle)}" data-report-lounge="${escapeHtml(loungeId)}" type="button">Block & report</button>`;
}

export function reportDialogHtml() {
  return `
    <dialog id="reportDialog">
      <form method="dialog" id="reportForm" class="panel">
        <p class="eyebrow">Safety</p>
        <h3>Emergency block & report</h3>
        <p class="muted">This stays private. The other member is not told who reported them.</p>
        <label>Member handle
          <input name="targetHandle" minlength="3" maxlength="24" placeholder="megha.notes" />
        </label>
        <label>Category
          <select name="category" required>
            ${REPORT_CATEGORIES.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}
          </select>
        </label>
        <label>What happened
          <textarea name="details" maxlength="500" placeholder="Optional details for the safety team"></textarea>
        </label>
        <input type="hidden" name="loungeId" />
        <label class="toggle-row">
          <input type="checkbox" name="emergency" checked />
          Also block this member now
        </label>
        <div class="row">
          <button class="ghost-btn" value="cancel">Cancel</button>
          <button class="note-btn" value="submit">Send report</button>
        </div>
      </form>
    </dialog>
  `;
}

export function safetyView(user: OwnUser | null, safety: SafetyState, cities: string[], loading = false) {
  const verified = Boolean(user?.verified);
  const status = safety.verificationStatus || user?.verificationStatus || "UNVERIFIED";
  return `
    <div class="safety-stack">
      <article class="card status-card ${verified ? "verified-card" : ""}">
        <p class="eyebrow">Verified Member</p>
        <h3>${verified ? "Identity confirmed" : "Verify your identity"}</h3>
        <p class="muted">Meghadootam stores only your verification status, inquiry ID, and city. ID photos and document numbers are never kept.</p>
        <span class="verified">${statusLabel(status, verified)}</span>
        ${
          verified
            ? `<p class="muted">${user?.city ?? "City on file"} · used only for same-city in-person clouds.</p>`
            : `<button class="note-btn" id="verifyIdentity" type="button">Verify my identity</button>`
        }
        ${
          !verified && !safety.personaConfigured
            ? `<form id="sandboxVerify" class="sandbox-form">
                <p class="muted">Persona keys are not on the server yet. Use this sandbox confirmation to test the Verified Member badge.</p>
                <label>Verified city
                  <select name="city" required>
                    <option value="">Choose your city</option>
                    ${cities.map((city) => `<option value="${city}" ${city === user?.city ? "selected" : ""}>${city}</option>`).join("")}
                  </select>
                </label>
                <button class="primary-btn" type="submit">Confirm sandbox verification</button>
              </form>`
            : ""
        }
      </article>

      <article class="card">
        <p class="eyebrow">Privacy</p>
        <h3>What other members can see</h3>
        <p class="muted">Location stays coarse: neighborhood and city, or “Within 5 km”. Exact places are never shown.</p>
        <form id="privacyForm" class="privacy-form">
          <label>Neighborhood
            <input name="neighborhood" maxlength="60" value="${escapeHtml(user?.neighborhood ?? "")}" placeholder="Andheri" />
          </label>
          <label class="toggle-row"><input type="checkbox" name="showNeighborhood" ${user?.showNeighborhood ? "checked" : ""} /> Show neighborhood</label>
          <label class="toggle-row"><input type="checkbox" name="showPhoto" ${user?.showPhoto !== false ? "checked" : ""} /> Show avatar</label>
          <label>Who can request a direct connection
            <select name="connectionPolicy">
              <option value="SHARED_LOUNGE" ${user?.connectionPolicy !== "NOBODY" ? "selected" : ""}>People from a shared filled lounge</option>
              <option value="NOBODY" ${user?.connectionPolicy === "NOBODY" ? "selected" : ""}>Nobody</option>
            </select>
          </label>
          <button class="primary-btn" type="submit">Save privacy</button>
        </form>
      </article>

      <article class="card">
        <p class="eyebrow">Emergency</p>
        <h3>Block & report</h3>
        <p class="muted">Use this from Safety, a profile, a lounge, or a message. Blocking hides notes both ways and closes direct messages.</p>
        <button class="note-btn" id="openEmergency" type="button">Emergency block & report</button>
        <div class="chip-row wrap">
          ${
            safety.blocks.length
              ? safety.blocks.map((row) => `<span class="chip">${escapeHtml(row.handle)}</span>`).join("")
              : emptyState("Blocked members", "No blocked members.")
          }
        </div>
      </article>

      ${
        safety.isAdmin
          ? `<article class="card">
              <p class="eyebrow">Admin</p>
              <h3>Open reports</h3>
              ${
                loading
                  ? skeletonList(2)
                  : `<div class="feed">
                ${
                  safety.reports.length
                    ? safety.reports
                        .map(
                          (report) => `
                      <article class="card">
                        <div class="card-top">
                          <span class="pill">${escapeHtml(report.category)}</span>
                          <span class="muted">${report.emergency ? "Emergency" : "Standard"}</span>
                        </div>
                        <p>${escapeHtml(report.reporterHandle)} reported ${escapeHtml(report.targetHandle ?? "a lounge")}</p>
                        <p class="muted">${escapeHtml(report.details ?? "No extra details")}</p>
                        ${
                          report.targetHandle
                            ? `<button class="ghost-btn" data-suspend="${escapeHtml(report.targetHandle)}" type="button">Suspend ${escapeHtml(report.targetHandle)}</button>`
                            : ""
                        }
                      </article>`,
                        )
                        .join("")
                    : emptyState("Reports", "No reports yet.")
                }
              </div>`
              }
            </article>`
          : ""
      }
    </div>
  `;
}

export async function loadSafety(safety: SafetyState) {
  const [verification, blocks] = await Promise.all([api.verification(), api.blocks()]);
  safety.personaConfigured = verification.personaConfigured;
  safety.verificationStatus = verification.verificationStatus;
  safety.blocks = blocks;
  try {
    safety.reports = await api.adminReports();
    safety.isAdmin = true;
  } catch {
    safety.reports = [];
    safety.isAdmin = false;
  }
}

export function bindSafety(
  safety: SafetyState,
  rerender: () => void,
  setNotice: (message: string) => void,
  setError: (message: string) => void,
  refreshUser: () => Promise<void>,
) {
  document.querySelector<HTMLButtonElement>("#verifyIdentity")?.addEventListener("click", async () => {
    try {
      const started = await api.startVerification();
      if (started.mode === "persona" && started.flowUrl) {
        window.open(started.flowUrl, "_blank", "noopener,noreferrer");
        setNotice("Persona opened in a new tab. This page updates after verification finishes.");
        await loadSafety(safety);
        rerender();
        return;
      }
      setNotice(started.message ?? "Use the sandbox confirmation below until Persona keys are added.");
      rerender();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not start verification.");
      rerender();
    }
  });

  document.querySelector<HTMLFormElement>("#sandboxVerify")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const city = String(new FormData(event.currentTarget as HTMLFormElement).get("city") ?? "");
    try {
      await api.sandboxVerify(city);
      await refreshUser();
      await loadSafety(safety);
      setNotice("You are a Verified Member. The Forest Sage badge now appears with your handle.");
      rerender();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not complete sandbox verification.");
      rerender();
    }
  });

  document.querySelector<HTMLFormElement>("#privacyForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      await api.updateMe({
        neighborhood: String(data.get("neighborhood") ?? "").trim() || null,
        showNeighborhood: data.get("showNeighborhood") === "on",
        showPhoto: data.get("showPhoto") === "on",
        connectionPolicy: String(data.get("connectionPolicy") ?? "SHARED_LOUNGE"),
      });
      await refreshUser();
      setNotice("Privacy settings saved.");
      rerender();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save privacy settings.");
      rerender();
    }
  });

  document.querySelector<HTMLButtonElement>("#openEmergency")?.addEventListener("click", () => {
    openReportDialog();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-suspend]").forEach((button) => {
    button.onclick = async () => {
      try {
        await api.suspendHandle(button.dataset.suspend!);
        await loadSafety(safety);
        setNotice(`${button.dataset.suspend} is suspended.`);
        rerender();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not suspend that member.");
        rerender();
      }
    };
  });
}

export function openReportDialog(handle = "", loungeId = "") {
  const dialog = document.querySelector<HTMLDialogElement>("#reportDialog");
  const form = document.querySelector<HTMLFormElement>("#reportForm");
  if (!dialog || !form) return;
  const handleInput = form.querySelector<HTMLInputElement>("input[name=targetHandle]");
  const loungeInput = form.querySelector<HTMLInputElement>("input[name=loungeId]");
  if (handleInput) handleInput.value = handle;
  if (loungeInput) loungeInput.value = loungeId;
  dialog.showModal();
}

export function bindReportDialog(
  setNotice: (message: string) => void,
  setError: (message: string) => void,
  afterReport: () => Promise<void>,
) {
  document.querySelectorAll<HTMLButtonElement>("[data-report-handle]").forEach((button) => {
    button.onclick = () => openReportDialog(button.dataset.reportHandle ?? "", button.dataset.reportLounge ?? "");
  });

  document.querySelector<HTMLFormElement>("#reportForm")?.addEventListener("submit", async (event) => {
    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.value !== "submit") return;
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const targetHandle = String(data.get("targetHandle") ?? "").trim().toLowerCase();
    const loungeId = String(data.get("loungeId") ?? "").trim();
    try {
      await api.report({
        targetHandle: targetHandle || undefined,
        loungeId: loungeId || undefined,
        category: String(data.get("category")),
        details: String(data.get("details") ?? "").trim() || undefined,
        emergency: data.get("emergency") === "on",
      });
      document.querySelector<HTMLDialogElement>("#reportDialog")?.close();
      await afterReport();
      setNotice(data.get("emergency") === "on" ? "Report sent and member blocked." : "Report sent to the safety team.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not send that report.");
    }
  });
}
