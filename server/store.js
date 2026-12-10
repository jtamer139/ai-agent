// A small local vector store: the chunks and their embedding vectors live in
// one JSON file, and search is plain cosine similarity in JavaScript.
// No database, no account, no network. server/data/store.json is the whole store.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

const STORE_FILE = fileURLToPath(new URL("./data/store.json", import.meta.url));

let embeddings = null;
let cache = null;

// Built on first use so a missing key shows up as a clear error, not a crash at boot.
export function getEmbeddings() {
  if (embeddings) return embeddings;
  embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-embedding-001",
  });
  return embeddings;
}

async function loadStore() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await readFile(STORE_FILE, "utf8"));
  } catch (err) {
    if (err.code !== "ENOENT") throw err; // a real problem, do not hide it
    cache = { chunks: [] }; // first run, no file yet
  }
  return cache;
}

// items: [{ text, vector }]
export async function addChunks(items) {
  const store = await loadStore();
  for (const item of items) {
    // round to 5 decimals: same ranking, a much smaller file
    store.chunks.push({
      text: item.text,
      vector: item.vector.map((v) => Math.round(v * 100000) / 100000),
    });
  }
  await writeFile(STORE_FILE, JSON.stringify(store));
  return store.chunks.length;
}

export async function clearStore() {
  cache = { chunks: [] };
  await writeFile(STORE_FILE, JSON.stringify(cache));
}

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export async function searchChunks(queryVector, k = 10) {
  const store = await loadStore();
  return store.chunks
    .map((chunk) => ({ text: chunk.text, score: cosine(queryVector, chunk.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
