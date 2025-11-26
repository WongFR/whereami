import "@std/dotenv/load";
import {
  AnthropicModelProvider,
  ZypherAgent,
} from "@corespeed/zypher";
import { eachValueFrom } from "rxjs-for-await";

// ---------------- Helper ---------------- //
function getRequiredEnv(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Environment variable ${name} is not set`);
  return v;
}


const WORKSPACE = "./";
Deno.chdir(WORKSPACE);
// ===============
//  Create Agent
// ===============
const prompt = await Deno.readTextFile("./prompt.md");
// const agent = new ZypherAgent(
//   zypherContext,
//   new AnthropicModelProvider({
//     apiKey: getRequiredEnv("ANTHROPIC_API_KEY"),
//   }),
//   {
//     customInstructions: prompt,
//   }
// );
const agent = new ZypherAgent(
  new AnthropicModelProvider({
    apiKey: getRequiredEnv("ANTHROPIC_API_KEY"),
  }),
  {
    customInstructions: prompt,
    persistHistory: false,
  },
);

// ===============
// Register Google Maps MCP
// ===============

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

// ==================================================
// HTTP Endpoint: POST /ask-agent
// ==================================================
interface AskAgentBody {
  message?: string;
  coordinate?: { lat: number; lng: number };
  userLocation?: { lat: number; lng: number };
  placeId?: string;
}

async function askAgent(body: AskAgentBody) {
  const message = body.message ?? "";
  const coord = body.coordinate;
  const userLoc = body.userLocation;
  const placeId = body.placeId;

  let userInput = "";

  // Add user's current location if available
  if (userLoc) {
    userInput += `User's current location is at (${userLoc.lat}, ${userLoc.lng}). `;
  }

  // Add place ID if available (priority over coordinate)
  if (placeId) {
    userInput += `User clicked on a place with Google Places ID: ${placeId}. When answering location-related questions, prioritize using this place ID to get detailed information. `;
    if (coord) {
      userInput += `The place is located at coordinate (${coord.lat}, ${coord.lng}). `;
    }
  } else if (coord) {
    // Add clicked coordinate if no place ID
    userInput += `User clicked coordinate (${coord.lat}, ${coord.lng}). `;
  }
  
  userInput += message;

  // Run the task
  const event$ = agent.runTask(
    userInput,
    "claude-sonnet-4-20250514",
  );

  let finalText = "";

  for await (const ev of eachValueFrom(event$)) {
    if (ev.type === "text") {
      finalText += ev.content;
    }
  }

  return finalText;
}

// ==================================================
// Helper: Add CORS headers
// ==================================================
function addCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// ==================================================
// Helper: Serve static files
// ==================================================
async function serveStaticFile(pathname: string): Promise<Response | null> {
  const publicDir = "./public";
  
  // Handle root path and remove leading slash
  let filePath = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!filePath) filePath = "index.html";
  
  // Security: prevent directory traversal
  if (filePath.includes("..")) {
    return null;
  }
  
  const fullPath = `${publicDir}/${filePath}`;
  
  try {
    // Check if file exists
    const stat = await Deno.stat(fullPath);
    if (!stat.isFile) {
      return null;
    }
    
    // Determine content type
    let contentType = "text/plain";
    if (filePath.endsWith(".html")) contentType = "text/html";
    else if (filePath.endsWith(".js")) contentType = "application/javascript";
    else if (filePath.endsWith(".css")) contentType = "text/css";
    else if (filePath.endsWith(".png")) contentType = "image/png";
    else if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) contentType = "image/jpeg";
    else if (filePath.endsWith(".json")) contentType = "application/json";
    else if (filePath.endsWith(".svg")) contentType = "image/svg+xml";
    else if (filePath.endsWith(".ico")) contentType = "image/x-icon";
    
    let fileContent = await Deno.readFile(fullPath);
    
    // If it's index.html, replace environment variable placeholders
    if (filePath === "index.html") {
      const text = new TextDecoder().decode(fileContent);
      const googleMapsKey = Deno.env.get("GOOGLE_MAPS_API_KEY") || "";
      const processedText = text.replace(/\{\{GOOGLE_MAPS_API_KEY\}\}/g, googleMapsKey);
      fileContent = new TextEncoder().encode(processedText);
    }
    
    return new Response(fileContent, {
      headers: { "Content-Type": contentType },
    });
  } catch (error) {
    // Log error for debugging (only in development)
    if (Deno.env.get("DENO_ENV") === "development") {
      console.error(`Failed to serve static file: ${fullPath}`, error);
    }
    return null;
  }
}

// ===============
// Start server
// ===============
Deno.serve({ port: 8000 }, async (req: Request) => {
  const url = new URL(req.url);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return addCorsHeaders(new Response(null, { status: 204 }));
  }

  // POST /ask-agent
  if (url.pathname === "/ask-agent" && req.method === "POST") {
    try {
      const json = await req.json();
      const reply = await askAgent(json);
      const response = new Response(JSON.stringify({ reply }), {
        headers: { "Content-Type": "application/json" },
      });
      return addCorsHeaders(response);
    } catch (error) {
      console.error("Error in askAgent:", error);
      const errorMessage = error instanceof Error ? error.message : "Internal server error";
      const response = new Response(
        JSON.stringify({ error: errorMessage }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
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
});