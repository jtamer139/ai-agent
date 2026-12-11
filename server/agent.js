import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent } from "langchain";
import { MemorySaver } from "@langchain/langgraph-checkpoint";
import { searchKnowledgeBase } from "./tools.js";

const checkpointer = new MemorySaver();

export async function runAgent({ sessionId = "default", message }) {
  try {
    const model = new ChatGoogleGenerativeAI({
      model: "gemini-3.5-flash-lite",
      temperature: 0,
      apiKey: process.env.GEMINI_API_KEY,
    });

    const agent = createAgent({
      model,
      tools: [searchKnowledgeBase],
      checkpointer,
      systemPrompt:
        `You are a helpful AI assistant with access to a knowledge base. When users ask questions,
         search the knowledge base using the available tools to find relevant information. Be concise and accurate.`,
    });

    console.log(`Running agent for: "${message}"`);

    const response = await agent.invoke(
      {
        messages: [{ role: "user", content: message }],
      },
      {
        configurable: {
          thread_id: sessionId,
        },
      }
    );

    const lastMessage = response.messages[response.messages.length - 1];
    let output = lastMessage?.content ?? "";
    if (Array.isArray(output)) {
      output = output
        .map((p) => (typeof p === "string" ? p : (p?.text ?? "")))
        .join("");
    }
    output = String(output);

    console.log(`Agent response: ${output.slice(0, 100)}...`);

    return { output };
  } catch (error) {
    console.error("Error in runAgent:", error);
    throw error;
  }
}