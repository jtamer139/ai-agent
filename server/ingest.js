import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { getEmbeddings, addChunks } from "./store.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BATCH_SIZE = 25;
const PAUSE_MS = 8000;

export const ingestData = async (filePath) => {
  const loader = new PDFLoader(filePath);
  const docs = await loader.load();

  const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 1000, chunkOverlap: 200 });
  const chunks = await splitter.splitDocuments(docs);
  const texts = chunks.map((c) => c.pageContent);

  const embeddings = getEmbeddings();
  const items = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    let vectors = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const got = await embeddings.embedDocuments(batch);
        if (got.length === batch.length && got.every((v) => v && v.length > 0)) {
          vectors = got;
          break;
        }
        console.log(`   batch ${i}: got ${got.length} of ${batch.length}, retrying`);
      } catch (err) {
        console.log(`   batch ${i} attempt ${attempt} failed: ${err.message}`);
      }
      await sleep(15000 * attempt);
    }

    if (!vectors) {
      throw new Error(`Embedding stopped at chunk ${i}. The free tier limit is still being hit.`);
    }

    batch.forEach((text, j) => items.push({ text, vector: vectors[j] }));
    console.log(`   embedded ${Math.min(i + BATCH_SIZE, texts.length)}/${texts.length} chunks`);
    await sleep(PAUSE_MS);
  }

  const total = await addChunks(items);
  console.log(`Ingestion complete. ${chunks.length} chunks added, ${total} in the store.`);
};
