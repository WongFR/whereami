import { eachValueFrom } from "rxjs-for-await";
import { ZypherAgent } from "@corespeed/zypher";

/**
 * AskAgent request body interface
 */
export interface AskAgentBody {
  message?: string;
  coordinate?: { lat: number; lng: number };
  userLocation?: { lat: number; lng: number };
  placeId?: string;
}

/**
 * Build user input message
 */
function buildUserInput(body: AskAgentBody): string {
  const { message = "", coordinate, userLocation, placeId } = body;
  let userInput = "";

  // Add user's current location
  if (userLocation) {
    userInput += `User's current location is at (${userLocation.lat}, ${userLocation.lng}). `;
  }

  // Add place ID (priority over coordinate)
  if (placeId) {
    userInput += `User clicked on a place with Google Places ID: ${placeId}. When answering location-related questions, prioritize using this place ID to get detailed information. `;
    if (coordinate) {
      userInput += `The place is located at coordinate (${coordinate.lat}, ${coordinate.lng}). `;
    }
  } else if (coordinate) {
    // If no place ID, add clicked coordinate
    userInput += `User clicked coordinate (${coordinate.lat}, ${coordinate.lng}). `;
  }

  userInput += message;
  return userInput;
}

/**
 * Handle askAgent request
 */
export async function handleAskAgent(
  agent: ZypherAgent,
  body: AskAgentBody,
): Promise<string> {
  const userInput = buildUserInput(body);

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

