import { ZypherAgent } from "@corespeed/zypher";
import { handleAskAgent, type AskAgentBody } from "./handlers/askAgent.ts";
import { addCorsHeaders } from "./middleware/cors.ts";
import { serveStaticFile } from "./middleware/static.ts";
import { SERVER_PORT } from "./config.ts";

/**
 * Handle HTTP request
 */
async function handleRequest(req: Request, agent: ZypherAgent): Promise<Response> {
  const url = new URL(req.url);

  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return addCorsHeaders(new Response(null, { status: 204 }));
  }

  // POST /ask-agent
  if (url.pathname === "/ask-agent" && req.method === "POST") {
    try {
      const json = await req.json() as AskAgentBody;
      const reply = await handleAskAgent(agent, json);
      const response = new Response(JSON.stringify({ reply }), {
        headers: { "Content-Type": "application/json" },
      });
      return addCorsHeaders(response);
    } catch (error) {
      console.error("Error in askAgent:", error);
      const errorMessage = error instanceof Error
        ? error.message
        : "Internal server error";
      const response = new Response(
        JSON.stringify({ error: errorMessage }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        },
      );
      return addCorsHeaders(response);
    }
  }

  // Serve static files
  const staticResponse = await serveStaticFile(url.pathname);
  if (staticResponse) {
    return addCorsHeaders(staticResponse);
  }

  // 404 for unknown routes
  return addCorsHeaders(new Response("Not Found", { status: 404 }));
}

/**
 * Start server
 */
export async function startServer(agent: ZypherAgent): Promise<void> {
  console.log(`🚀 Server starting on port ${SERVER_PORT}`);
  
  Deno.serve({ port: SERVER_PORT }, (req: Request) => {
    return handleRequest(req, agent);
  });
}

