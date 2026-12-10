import { tool } from "langchain";
import { z } from "zod";
import { getEmbeddings, searchChunks } from "./store.js";

export const searchKnowledgeBase = tool(
  async ({ query }) => {
    console.log(`🔍 Agent is searching the local store for: "${query}"`);

    const vector = await getEmbeddings().embedQuery(query);

    // The 10 chunks whose vectors point most in the same direction as the question.
    const results = await searchChunks(vector, 10);

    // For demo purposes
    results.forEach((r, i) => {
      console.log(`Result ${i + 1} (score ${r.score.toFixed(3)}):`, r.text.slice(0, 200));
    });

    if (results.length === 0) {
      return "No relevant information found in the knowledge base.";
    }

    // Join the chunks so the LLM can read them as one context block
    return results.map((r) => r.text).join("\n\n---\n\n");
  },
  {
    name: "search_knowledge_base",
    description:
      "Searches the internal knowledge base for technical info and documentation. Use this when you need to find information from uploaded PDF documents.",
    schema: z.object({
      query: z.string().describe("The search query to look up in the knowledge base"),
    }),
  }
);
