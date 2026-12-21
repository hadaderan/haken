// The family window: inviting another parent (link and QR), the parents list (remove, leave),
// switching between families, the backup file (export, import) and deleting everything.
// Membership changes are targeted writes (src/storage/membership.js), never content commands.

import { SITE_URL } from "../../config.js";
import { normalizeFamily } from "../../domain/family.js";
import { INVITE_CODE_LENGTH, inviteLink, isInviteLive, newInvite } from "../../domain/invite.js";
import {
  LEGACY_LOCAL_KEY,
  LOCAL_FAMILY_KEY,
  PREFERRED_FAMILY_KEY,
  removeKey,
  writeKey,
} from "../../storage/device.js";
import { cancelInvite, removeMember, saveInvite } from "../../storage/membership.js";
import { confirmAction, showCopyBox } from "../../ui/dialogs.js";
import { closeAllModals, closeModal, openModal } from "../../ui/modal.js";
import { switchTab } from "../../ui/nav.js";
import { downloadJsonFile, shareLink } from "../../ui/share.js";
import { showToast } from "../../ui/toast.js";
import * as commands from "../../state/commands.js";
import { html, raw, setHtml } from "../../ui/dom.js";

export function createSharing(app) {
  const { connectUserFamilyWorkspace, domainCtx, getTodayLocalIso, offerMigration, refuseCloudEdit, run } = app;

  function renderInviteCard() {
    const body = document.getElementById("invite-body");
    if (!body) return;
    if (!app.currentUser || !app.sync.ref) {
      const siteHost = SITE_URL.replace(/^https?:\/\//, "");
      setHtml(body, html`<p class="invite-sub invite-local-note">זמין אחרי התחברות עם Google באתר עצמו (${siteHost}).</p>`);
      return;
    }
    const invite = app.family.invite;
    if (!isInviteLive(invite, Date.now())) {
      setHtml(body, html`<button type="button" id="create-invite-btn" class="pill-btn primary-pill invite-create-btn">✨ יצירת ברקוד הזמנה</button>`);
      document.getElementById("create-invite-btn").addEventListener("click", createFamilyInvite);
      return;
    }
    const link = getInviteLink();
    const until = new Date(invite.expiresAt).toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });
    let qrSvg = "";
    try {
      qrSvg = window.QRMini ? raw(window.QRMini.toSvg(link, { label: "ברקוד הזמנה להורה" })) : "";
    } catch {
      qrSvg = "";
    }
    setHtml(body, html`
      <div class="invite-qr-row">
        <div class="qr-frame invite-qr">${qrSvg}</div>
        <div class="invite-actions">
          <p class="invite-sub"><strong>סורקים במצלמת הטלפון של ההורה השני.</strong> ההזמנה תקפה עד ${until}.</p>
          <button type="button" id="share-invite-btn" class="pill-btn secondary-pill">📤 שליחת ההזמנה (וואטסאפ…)</button>
          <button type="button" id="copy-invite-btn" class="pill-btn secondary-pill">🔗 העתקת קישור ההזמנה</button>
          <button type="button" id="cancel-invite-btn" class="text-danger-btn">ביטול ההזמנה</button>
        </div>
      </div>
    `);
    document.getElementById("share-invite-btn").addEventListener("click", async () => {
      const text = "הצטרפו למשפחה שלנו באלבום המדבקות והמבצעים של הילדים:";
      if (typeof navigator.share === "function") {
        await shareLink({ title: "הזמנה למשפחה", text, url: link });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`, "_blank", "noopener");
      }
    });
    document.getElementById("copy-invite-btn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(link);
        showToast("🔗 קישור ההזמנה הועתק");
      } catch {
        showCopyBox("העתיקו את קישור ההזמנה:", link);
      }
    });
    document.getElementById("cancel-invite-btn").addEventListener("click", async () => {
      try {
        await cancelInvite(app.sync.ref);
        delete app.family.invite;
        renderFamilyMembers();
        showToast("ההזמנה בוטלה — הברקוד כבר לא יעבוד");
      } catch (err) {
        console.error("Cancelling the invite failed", err);
        showToast("ביטול ההזמנה לא הצליח — נסו שוב");
      }
    });
  }

  function getInviteLink() {
    return inviteLink(SITE_URL, app.sync.ref.id, app.family.invite.code);
  }

  async function createFamilyInvite() {
    const invite = newInvite(crypto.getRandomValues(new Uint32Array(INVITE_CODE_LENGTH)), Date.now());
    try {
      await saveInvite(app.sync.ref, invite);
      app.family.invite = invite;
      renderFamilyMembers();
      showToast("✨ ברקוד ההזמנה מוכן");
    } catch (err) {
      console.error("Creating the invite failed", err);
      showToast("יצירת ההזמנה לא הצליחה — נסו שוב");
    }
  }

  function renderFamilyMembers() {
    renderInviteCard();
    renderFamilySwitcher();
    const list = document.getElementById("family-members-list");
    if (!list) return;
    const emails = app.family.memberEmails || [];
    if (emails.length === 0) {
      setHtml(list, html`<div class="empty-state">במצב מקומי אין רשימת הורים. אחרי התחברות עם Google אפשר להזמין לכאן הורה נוסף.</div>`);
      return;
    }
    const myEmail = (app.currentUser?.email || "").toLowerCase();
    const others = emails.filter((e) => e !== myEmail).length;
    setHtml(list, html`${emails
      .map((email) => {
        const isMe = email === myEmail;
        let action = "";
        if (isMe && others > 0) {
          action = html`<span class="sticker-label-pill">החשבון שלך</span>
            <button type="button" class="text-danger-btn" data-leave-family>יציאה מהמשפחה</button>`;
        } else if (isMe) {
          action = html`<span class="sticker-label-pill">החשבון שלך</span>`;
        } else {
          action = html`<button type="button" class="text-danger-btn" data-remove-member="${email}">🗑️ הסרה מהמשפחה</button>`;
        }
        return html`
          <div class="family-member-row">
            <span class="family-member-email">${email}</span>
            <span class="family-member-actions">${action}</span>
          </div>
        `;
      })}`);

    list.querySelectorAll("[data-remove-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const email = btn.dataset.removeMember;
        if (!confirmAction(`להסיר את ${email} מהמשפחה?\nההורה לא יוכל יותר לראות ולעדכן את הילדים. אפשר להזמין אותו/ה שוב בכל רגע.`)) return;
        removeMember(app.sync.ref, email)
          .then(() => {
            app.family.memberEmails = app.family.memberEmails.filter((e) => e !== email);
            renderFamilyMembers();
            showToast("ההורה הוסר מהמשפחה");
          })
          .catch((err) => {
            console.error("Removing the parent failed", err);
            showToast("ההסרה לא הצליחה — נסו שוב");
          });
      });
    });

    list.querySelector("[data-leave-family]")?.addEventListener("click", async () => {
      if (!confirmAction("לצאת מהמשפחה הזו?\nלא תראו יותר את הילדים והמדבקות שלה, עד שתוזמנו שוב.")) return;
      // Stop listening first: once we are out, this family can no longer be read
      app.sync.disconnect();
      try {
        await removeMember(app.sync.ref, myEmail);
      } catch (err) {
        console.error("Leaving the family failed", err);
        showToast("היציאה מהמשפחה לא הצליחה — נסו שוב");
        connectUserFamilyWorkspace(app.currentUser);
        return;
      }
      removeKey(PREFERRED_FAMILY_KEY);
      removeKey(LOCAL_FAMILY_KEY);
      showToast("יצאתם מהמשפחה");
      closeAllModals(() => connectUserFamilyWorkspace(app.currentUser));
    });
  }

  // When a parent belongs to more than one family (e.g. their own + a shared one), let them switch
  function renderFamilySwitcher() {
    const box = document.getElementById("family-switcher");
    if (!box) return;
    if (!app.currentUser || !app.sync.ref || app.myFamilies.length < 2) {
      box.hidden = true;
      setHtml(box, html``);
      return;
    }
    box.hidden = false;
    const rows = app.myFamilies.map((f) => {
          const current = f.id === app.sync.ref.id;
          const kids = f.kids.length ? f.kids.join(", ") : "בלי ילדים עדיין";
          return html`
            <div class="family-member-row">
              <span class="family-member-email">👨‍👩‍👧 ${kids} · ${f.members} ${f.members === 1 ? "הורה" : "הורים"}</span>
              ${
                current
                  ? html`<span class="sticker-label-pill">פתוחה עכשיו</span>`
                  : html`<button type="button" class="pill-btn secondary-pill" data-switch-family="${f.id}">מעבר</button>`
              }
            </div>
          `;
    });
    setHtml(box, html`<div class="divider-label">המשפחות שלך</div>${rows}`);
    box.querySelectorAll("[data-switch-family]").forEach((btn) => {
      btn.addEventListener("click", () => {
        writeKey(PREFERRED_FAMILY_KEY, btn.dataset.switchFamily);
        app.store.setSelection({});
        closeAllModals(() => connectUserFamilyWorkspace(app.currentUser));
      });
    });
  }

  document.getElementById("family-share-btn").addEventListener("click", () => openModal("sync-modal"));

  document.getElementById("sync-status-btn").addEventListener("click", () => openModal("sync-modal"));

  document.getElementById("upgrade-data-btn").addEventListener("click", () => offerMigration(true));

  document.getElementById("export-json-btn").addEventListener("click", () => {
    // The live invite code is not part of a backup file
    const { invite, ...backup } = app.family;
    downloadJsonFile(`family-missions-backup-${getTodayLocalIso()}.json`, { ...backup, exportedAt: new Date().toISOString() });
  });

  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (app.sync.isReadOnly()) {
          refuseCloudEdit();
          return;
        }
        const normalized = normalizeFamily(parsed, domainCtx());
        if (
          !confirmAction(
            "לטעון את קובץ הגיבוי?\nכל הילדים, המבצעים וההתקדמות במשפחה הזו יוחלפו בתוכן הקובץ. רשימת ההורים לא משתנה."
          )
        )
          return;
        // Who belongs to the family never comes from a file: keep this family's parents and invite
        const myEmail = (app.currentUser?.email || "").toLowerCase();
        if (run(commands.importBackup, { family: normalized, myEmail }).rejected) return;
        showToast("קובץ הגיבוי נטען בהצלחה!");
        closeModal("sync-modal");
      } catch {
        showToast("הקובץ אינו תקין");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  // ---------- Clear all data ----------
  document.querySelectorAll("[data-open-clear]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const input = document.getElementById("clear-confirm-input");
      input.value = "";
      document.getElementById("clear-data-confirm-btn").disabled = true;
      openModal("clear-data-modal");
      setTimeout(() => input.focus(), 50);
    })
  );

  document.querySelectorAll("[data-open-sharing]").forEach((btn) =>
    btn.addEventListener("click", () => openModal("sync-modal"))
  );

  document.getElementById("clear-confirm-input").addEventListener("input", (e) => {
    document.getElementById("clear-data-confirm-btn").disabled = e.target.value.trim() !== "מחיקה";
  });

  document.getElementById("clear-export-first-btn").addEventListener("click", () => {
    document.getElementById("export-json-btn").click();
  });

  document.getElementById("clear-data-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (document.getElementById("clear-confirm-input").value.trim() !== "מחיקה") return;
    if (app.sync.isReadOnly()) {
      refuseCloudEdit();
      return;
    }
    removeKey(LEGACY_LOCAL_KEY);

    // Close the confirmation, then the sharing window under it (one history step each)
    // Close the confirmation and the window(s) under it, then go back to the album
    closeAllModals(() => {
      switchTab("stickers");
      window.scrollTo({ top: 0 });
    });
    run(commands.clearAll);
    showToast("🧹 כל המידע נמחק — מתחילים דף חדש!");
  });

  return { renderFamilyMembers };
}
