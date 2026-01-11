import { NextRequest, NextResponse } from 'next/server'

const ASSEMBLYAI_API_KEY = process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY || ''

// For real-time transcription, we need to set up WebSocket connection
// This is a simplified endpoint - AssemblyAI real-time requires WebSocket setup
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const audioFile = formData.get('audio') as File

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 })
    }

    if (!ASSEMBLYAI_API_KEY) {
      return NextResponse.json({ error: 'AssemblyAI API key not configured' }, { status: 500 })
    }

    // Convert File to base64 or upload to AssemblyAI
    const arrayBuffer = await audioFile.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload audio to AssemblyAI
    const uploadResponse = await fetch('https://api.assemblyai.com/v2/upload', {
      method: 'POST',
      headers: {
        authorization: ASSEMBLYAI_API_KEY,
      },
      body: buffer,
    })

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload audio')
    }

    const { upload_url } = await uploadResponse.json()

    // Start transcription
    const transcriptResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        authorization: ASSEMBLYAI_API_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: upload_url,
      }),
    })

    const transcriptData = await transcriptResponse.json()
    const transcriptId = transcriptData.id

    // Poll for results
    let transcriptText = ''
    while (transcriptData.status !== 'completed' && transcriptData.status !== 'error') {
      await new Promise(resolve => setTimeout(resolve, 1000))
      const pollResponse = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: {
          authorization: ASSEMBLYAI_API_KEY,
        },
      })
      const pollData = await pollResponse.json()
      transcriptText = pollData.text || ''
      if (pollData.status === 'completed' || pollData.status === 'error') {
        break
      }
    }

    return NextResponse.json({ text: transcriptText })
  } catch (error: any) {
    console.error('Transcription error:', error)
    return NextResponse.json({ error: error.message || 'Transcription failed' }, { status: 500 })
  }
}
