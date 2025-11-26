# Where am I? - AI Map Agent

An intelligent map assistant that helps you explore locations, find places, and get location-based recommendations using AI and Google Maps.

## Tech Stack

- **Backend**: Deno with TypeScript
- **AI Agent**: ZypherAgent with Anthropic Claude
- **Maps**: Google Maps API with Places integration
- **Frontend**: Vanilla JavaScript, HTML, CSS
- **MCP**: Google Maps MCP Server for location services

## Prerequisites

- [Deno](https://deno.com/) (v1.40 or later)
- Google Maps API Key
- Anthropic API Key

## Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd whereami
   ```

2. **Install dependencies**
   Dependencies are managed by Deno and will be automatically downloaded on first run.

3. **Configure environment variables**
   Create a `.env` file in the `backend` directory:
   ```env
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
   ```

4. **Start the development server**
   ```bash
   cd backend
   deno run -A main.ts
   ```

5. **Open in browser**
   Navigate to `http://localhost:8000`


