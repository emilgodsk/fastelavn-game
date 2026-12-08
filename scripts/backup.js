import { DatabaseSync, backup } from "node:sqlite";
import { resolve, dirname } from "node:path";
import { mkdirSync, existsSync, chmodSync } from "node:fs";
const dir = resolve(process.env.DATA_DIR || "data"),
  source = resolve(dir, "festival.sqlite");
if (!existsSync(source)) throw Error("Start Fastelavn once before backing up.");
const destination = resolve(
  process.argv[2] ||
    resolve(
      dir,
      "backups",
      "festival-" + new Date().toISOString().replaceAll(":", "-") + ".sqlite",
    ),
);
if (existsSync(destination)) throw Error("Choose a new backup filename.");
mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(source, { readOnly: true });
try {
  await backup(db, destination);
  chmodSync(destination, 0o600);
  const check = new DatabaseSync(destination);
  check.exec("PRAGMA journal_mode=DELETE");
  try {
    if (check.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
      throw Error("Backup integrity check failed.");
    const state = JSON.parse(
      check.prepare("SELECT body FROM game WHERE id=1").get().body,
    );
    console.log(
      "Verified backup · " +
        destination +
        "\n" +
        state.phase +
        " · " +
        state.queue.length +
        " in queue · " +
        state.hits +
        " strikes",
    );
  } finally {
    check.close();
  }
} finally {
  db.close();
}
