import { DatabaseSync } from "node:sqlite";
import {
  existsSync,
  mkdirSync,
  chmodSync,
  copyFileSync,
  constants,
  renameSync,
  unlinkSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { SCHEMA_VERSION } from "../../server/db.mjs";
import { randomUUID } from "node:crypto";
import { assertSqliteHistory } from "../../server/migrations/sqlite.mjs";
import { sqliteTeamStore } from "../../server/storage/sqlite.mjs";
import { project } from "../../server/sync/core/reducer.mjs";
import { activeImageReferences } from "../../server/sync/core/retention.mjs";
import {
  databaseImageUrls,
  documentImagesDirectory,
  readDocumentImage,
  writeDocumentImage,
} from "../../server/documents/document-images.mjs";
import { slideFilesDirectory } from "../../server/storage/slides/sqlite-slide-files.mjs";
import {
  assertEmptySlideTarget,
  restoreSlideStore,
  verifySlideBackup,
} from "../../server/storage/slides/slide-file-backup.mjs";

// Restore into a NEW destination. Switching DB_PATH is a separate operator action.
export function restoreDatabase(
  backup,
  destination,
  {
    documentImagesDir = documentImagesDirectory(),
    slideFilesDir = slideFilesDirectory(),
  } = {},
) {
  backup = resolve(backup);
  destination = resolve(destination);
  if (existsSync(destination))
    throw new Error("복구 경로에 파일이 있습니다. 새로운 경로를 사용하세요.");
  // The restored database starts with the slide files of the same backup, or
  // with none when the backup predates slides. Files left in the slide
  // directory belong to another point in time and are never mixed in.
  const slides = backup + ".slides";
  assertEmptySlideTarget(slideFilesDir);
  // Every slide file is hashed here, before anything is written, and once
  // more while it is copied below.
  const slideBlobs = existsSync(slides) ? verifySlideBackup(slides) : null;
  const source = new DatabaseSync(backup, { readOnly: true });
  try {
    if (
      source.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
      ![29, 30, 31, 32, 33, 34, 35, SCHEMA_VERSION].includes(
        source.prepare("PRAGMA user_version").get().user_version,
      )
    )
      throw new Error("지원하는 정상 백업 파일이 아닙니다.");
    if (source.prepare("PRAGMA user_version").get().user_version >= 30)
      assertSqliteHistory(source, {
        version: source.prepare("PRAGMA user_version").get().user_version,
      });
    if (source.prepare("PRAGMA foreign_key_check").all().length)
      throw new Error("백업 외래 키 검사에 실패했습니다.");
    source.prepare("SELECT id FROM tasks LIMIT 1").all();
    const urls = databaseImageUrls(source);
    const activeByTeam = new Map();
    if (source.prepare("PRAGMA user_version").get().user_version >= 30)
      for (const link of source
        .prepare("SELECT team_id FROM team_sync_links")
        .all()) {
        const store = sqliteTeamStore(source, link.team_id),
          state = store.readState(),
          pending = store.readPending();
        activeByTeam.set(
          link.team_id,
          activeImageReferences(
            state,
            pending,
            store.readExclusions(),
            project(state, pending).entities,
            link.team_id,
          ),
        );
      }
    // Validate the entire bundle before publishing a database or any assets.
    for (const url of urls) readDocumentImage(backup + ".images", url);
    if (slideBlobs) restoreSlideStore(slides, slideFilesDir, slideBlobs);
    for (const url of urls.filter(
      (url) =>
        !activeByTeam.has(url.split("/")[3]) ||
        activeByTeam.get(url.split("/")[3]).has(url),
    ))
      writeDocumentImage(
        documentImagesDir,
        url,
        readDocumentImage(backup + ".images", url),
      );
  } finally {
    source.close();
  }
  mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
  const temporary = destination + ".partial";
  copyFileSync(backup, temporary, constants.COPYFILE_EXCL);
  chmodSync(temporary, 0o600);
  try {
    const restored = new DatabaseSync(temporary);
    try {
      restored.exec("DELETE FROM sessions");
      if (restored.prepare("PRAGMA user_version").get().user_version >= 33)
        restored.exec("DELETE FROM access_tokens");
      if (restored.prepare("PRAGMA user_version").get().user_version >= 31)
        restored
          .prepare(
            "UPDATE external_setup_keys SET revoked_at=COALESCE(revoked_at,?),published_head=NULL,published_at=NULL,applied_at=NULL",
          )
          .run(new Date().toISOString());
      if (restored.prepare("PRAGMA user_version").get().user_version >= 30) {
        restored
          .prepare(
            "UPDATE team_sync_links SET mode='recovery',writer_epoch=?,lease_owner=NULL,lease_until=NULL,remote_status=NULL,last_error='Backup restored; reconcile remote receipts before resuming'",
          )
          .run(randomUUID());
      }
    } finally {
      restored.close();
    }
    renameSync(temporary, destination);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
  return destination;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    if (![4, 5].includes(process.argv.length))
      throw new Error(
        "사용법: npm run restore -- 백업.sqlite 새경로.sqlite [새-슬라이드-폴더]",
      );
    const slideFilesDir = process.argv[4]
      ? resolve(process.argv[4])
      : slideFilesDirectory();
    console.log(
      `복구 검증 완료: ${restoreDatabase(process.argv[2], process.argv[3], { slideFilesDir })}\n서버 중지 후 DB_PATH를 이 파일로, SLIDE_FILES_DIR를 ${slideFilesDir}로 지정하여 재시작하세요. 기존 로그인은 해제됩니다.`,
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
