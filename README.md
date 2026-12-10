# Agentic Personal Assistant

A full-stack agentic RAG app: load PDFs into a knowledge base, then chat with them. The agent decides by itself when to search the knowledge base, and it remembers the conversation between questions.

This repo is a rebuild of the course project with different data and a different stack.

## What changed from the original

| Piece | Original | Here |
| --- | --- | --- |
| Chat model | OpenAI GPT-4o | Google Gemini, gemini-3.5-flash-lite |
| Embeddings | Pinecone llama-text-embed-v2 | Gemini gemini-embedding-001 |
| Vector store | Pinecone, hosted | one local JSON file, cosine similarity |

The agent itself is unchanged: LangChain createAgent, one tool, a MemorySaver checkpointer.

Why: Pinecone was not reachable from our network, and both Pinecone and OpenAI need paid accounts. Gemini has a free tier, and the vector store is a plain file, so the project runs with one free key and no external database.

## Data

Three published Elsewedy Electric investor reports are in server/data/, split into 222 chunks and stored in server/data/store.json. That file is committed, so no re-ingest is needed to run the project.

## Run it

    npm run install:all

Copy server/.env.example to server/.env and fill both variables with one Google AI Studio key from https://aistudio.google.com/apikey

Then:

    npm run dev

Open http://localhost:5173 and ask: What were Elsewedy Electric revenues in FY2025?

To re-ingest the PDFs after changing them:

    cd server
    node ingest-folder.js --fresh

## Files

- server/agent.js the agent and the chat model
- server/tools.js the search tool the agent calls
- server/store.js the local vector store and cosine search
- server/ingest.js PDF to chunks to vectors
- server/ingest-folder.js ingest every PDF in server/data
- client/ the React chat UI
