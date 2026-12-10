// Loads every PDF in server/data/ into the local store.
//   npm run ingest:folder          -> add the PDFs to the store
//   npm run ingest:folder -- --fresh -> empty the store first (use when you re-run)
import dotenv from "dotenv";
import { readdir, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { ingestData } from "./ingest.js";
import { clearStore } from "./store.js";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)), quiet: true });

const dataDir = fileURLToPath(new URL("./data/", import.meta.url));
await mkdir(dataDir, { recursive: true });

if (process.argv.includes("--fresh")) {
  await clearStore();
  console.log("Store emptied.");
}

const files = (await readdir(dataDir))
  .filter((f) => f.toLowerCase().endsWith(".pdf"))
  .sort();

if (files.length === 0) {
  console.log(`No PDFs found in ${dataDir}`);
  process.exit(1);
}

console.log(`Found ${files.length} PDF(s) in ${dataDir}`);

for (const file of files) {
  console.log(`\n📄 Ingesting ${file} ...`);
  await ingestData(path.join(dataDir, file));
}

console.log(`\n✅ Done. ${files.length} PDF(s) are in server/data/store.json.`);
