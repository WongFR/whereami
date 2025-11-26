import { PUBLIC_DIR, getEnv } from "../config.ts";

/**
 * Get Content-Type based on file extension
 */
function getContentType(filePath: string): string {
  if (filePath.endsWith(".html")) return "text/html";
  if (filePath.endsWith(".js")) return "application/javascript";
  if (filePath.endsWith(".css")) return "text/css";
  if (filePath.endsWith(".png")) return "image/png";
  if (filePath.endsWith(".jpg") || filePath.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (filePath.endsWith(".json")) return "application/json";
  if (filePath.endsWith(".svg")) return "image/svg+xml";
  if (filePath.endsWith(".ico")) return "image/x-icon";
  return "text/plain";
}

/**
 * Process environment variable replacement in index.html
 */
function processIndexHtml(content: Uint8Array): Uint8Array {
  const text = new TextDecoder().decode(content);
  const googleMapsKey = getEnv("GOOGLE_MAPS_API_KEY", "");
  const processedText = text.replace(/\{\{GOOGLE_MAPS_API_KEY\}\}/g, googleMapsKey);
  return new TextEncoder().encode(processedText);
}

/**
 * Serve static files
 */
export async function serveStaticFile(pathname: string): Promise<Response | null> {
  // Handle root path and remove leading slash
  let filePath = pathname === "/" ? "index.html" : pathname.slice(1);
  if (!filePath) filePath = "index.html";

  // Security: prevent directory traversal attack
  if (filePath.includes("..")) {
    return null;
  }

  const fullPath = `${PUBLIC_DIR}/${filePath}`;

  try {
    // Check if file exists
    const stat = await Deno.stat(fullPath);
    if (!stat.isFile) {
      return null;
    }

    // Read file content
    let fileContent = await Deno.readFile(fullPath);

    // If it's index.html, replace environment variable placeholders
    if (filePath === "index.html") {
      fileContent = processIndexHtml(fileContent);
    }

    const contentType = getContentType(filePath);

    return new Response(fileContent, {
      headers: { "Content-Type": contentType },
    });
  } catch (error) {
    // Log error only in development environment
    if (getEnv("DENO_ENV") === "development") {
      console.error(`Failed to serve static file: ${fullPath}`, error);
    }
    return null;
  }
}

