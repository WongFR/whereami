/**
 * Configuration and environment variable management
 */

export function getRequiredEnv(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Environment variable ${name} is not set`);
  return v;
}

export function getEnv(name: string, defaultValue: string = ""): string {
  return Deno.env.get(name) ?? defaultValue;
}

export const WORKSPACE = "./";
export const PUBLIC_DIR = "./public";
export const SERVER_PORT = 8000;

