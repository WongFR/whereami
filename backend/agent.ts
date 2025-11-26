import {
  AnthropicModelProvider,
  ZypherAgent,
} from "@corespeed/zypher";
import { getRequiredEnv } from "./config.ts";

/**
 * Create and configure ZypherAgent
 */
export async function createAgent(): Promise<ZypherAgent> {
  const prompt = await Deno.readTextFile("./prompt.md");
  
  const agent = new ZypherAgent(
    new AnthropicModelProvider({
      apiKey: getRequiredEnv("ANTHROPIC_API_KEY"),
    }),
    {
      customInstructions: prompt,
      persistHistory: false,
    },
  );

  return agent;
}

/**
 * Register Google Maps MCP server
 */
export async function registerGoogleMapsMCP(agent: ZypherAgent): Promise<void> {
  await agent.mcpServerManager.registerServer({
    id: "google-maps",
    type: "command",
    command: {
      command: "npx",
      args: ["-y", "@modelcontextprotocol/server-google-maps"],
      env: {
        GOOGLE_MAPS_API_KEY: getRequiredEnv("GOOGLE_MAPS_API_KEY"),
      },
    },
  });

  console.log("🔥 Google Maps MCP registered");
}

