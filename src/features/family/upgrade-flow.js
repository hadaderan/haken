// The one-time upgrade of a family still in the old single-document structure (schema v2): the
// parent's yes, the backup download, then src/storage/migration.js. Until then the family is read-only.

import { copyToV3, verifyMigration } from "../../storage/migration.js";
import { confirmAction } from "../../ui/dialogs.js";
import { downloadJsonFile } from "../../ui/share.js";
import { showToast } from "../../ui/toast.js";

export function createUpgradeFlow(app) {
  const { getTodayLocalIso, renderSyncStatus } = app;

  // ---------- One-time upgrade from the old single document (version 2 → 3) ----------
  let migrationPromptShown = false;

  function offerMigration(fromEdit = false) {
    if (app.sync.mode !== "v2" || !app.currentUser) return;
    if (migrationPromptShown && !fromEdit) return;
    migrationPromptShown = true;
    setTimeout(
      () => {
        if (app.sync.mode !== "v2") return;
        const ok = confirmAction(
          "שדרוג חד-פעמי של שמירת הנתונים\n" +
            "הנתונים של המשפחה עוברים למבנה חדש ומסודר: הסנכרון מהיר יותר, ועדכונים של שני הורים באותו זמן לא ידרסו זה את זה.\n\n" +
            "קודם יורד קובץ גיבוי מלא, ושום מידע לא נמחק. עד השדרוג אפשר רק לצפות.\n\n" +
            "לשדרג עכשיו?"
        );
        if (ok) runMigration();
        else showToast("אפשר לשדרג בכל רגע מחלון השיתוף");
      },
      fromEdit ? 0 : 700
    );
  }

  async function runMigration() {
    if (app.sync.mode !== "v2" || !app.sync.ref || !app.currentUser || !app.sync.familyData) return;
    const ref = app.sync.ref;
    const email = (app.currentUser.email || "").toLowerCase();

    // 1. A backup of the old document first. It can be loaded back with "ייבוא קובץ גיבוי".
    //    Without the invite code, like the regular export: a file in Downloads must not let anyone join.
    const { invite: _invite, ...oldDoc } = app.sync.familyData;
    downloadJsonFile(`family-backup-before-upgrade-${getTodayLocalIso()}.json`, {
      ...oldDoc,
      backupOfFamily: ref.id,
      backupAt: new Date().toISOString(),
    });

    app.sync.disconnect();
    app.sync.setRef(ref);
    app.sync.markUpgrading();
    app.firebaseMode = "syncing";
    renderSyncStatus();
    showToast("משדרגים את שמירת הנתונים…");

    let message;
    try {
      // 2. One transaction (src/storage/migration.js): all or nothing
      const outcome = await copyToV3(ref, email, app.normalizeCloud);

      if (outcome === "migrated") {
        // 3. Check, then remove the old copy from the family document (the archive stays).
        //    The data is already in the new structure here; a failed check is retried on the next load.
        let verified = null;
        try {
          verified = await verifyMigration(ref, app.normalizeCloud);
        } catch (err) {
          console.warn("Upgrade check postponed", err && err.code);
        }
        message =
          verified === true
            ? "✨ השדרוג הושלם! הכול נשמר במבנה החדש"
            : verified === false
              ? "השדרוג הושלם, אבל הבדיקה מצאה הבדל — העותק הישן נשמר בענן ובקובץ הגיבוי"
              : "השדרוג הושלם! הבדיקה האחרונה תושלם אוטומטית";
      } else {
        message = "המשפחה כבר שודרגה במכשיר אחר";
      }
    } catch (err) {
      console.error("Upgrade failed", err);
      message = "השדרוג לא הצליח ושום דבר לא השתנה — אפשר לנסות שוב מחלון השיתוף";
      migrationPromptShown = false;
    }
    await app.sync.connect(ref);
    showToast(message);
  }

  return { offerMigration };
}
