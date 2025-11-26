import "@std/dotenv/load";
import { WORKSPACE } from "./config.ts";
import { createAgent, registerGoogleMapsMCP } from "./agent.ts";
import { startServer } from "./server.ts";

// Change to workspace directory
Deno.chdir(WORKSPACE);

// Create Agent
const agent = await createAgent();

// Register Google Maps MCP
await registerGoogleMapsMCP(agent);

// Start server
await startServer(agent);