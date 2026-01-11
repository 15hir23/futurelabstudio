// AssemblyAI Real-Time Streaming Configuration
// Note: AssemblyAI's real-time API requires WebSocket connections
// This is a server-side service, so we'll create an API route for it

export const ASSEMBLYAI_API_KEY = process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY || ''

export interface TranscriptionResult {
  text: string
  isFinal: boolean
  confidence?: number
}

// For browser-based real-time, we'll use MediaRecorder + API route
// The API route will handle AssemblyAI integration
