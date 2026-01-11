import { NextRequest, NextResponse } from 'next/server'

// AssemblyAI API key - using environment variable or fallback to the provided key
const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY || process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY || '1ff76fe2a0934521acaf134452963e7f'

export async function POST(request: NextRequest) {
  console.log('📥 Received transcription request')
  
  try {
    if (!ASSEMBLYAI_API_KEY) {
      console.error('❌ No API key configured')
      return NextResponse.json({ error: 'AssemblyAI API key not configured' }, { status: 500 })
    }

    const formData = await request.formData()
    const audioBlob = formData.get('audio') as Blob

    if (!audioBlob) {
      console.error('❌ No audio in request')
      return NextResponse.json({ error: 'No audio provided' }, { status: 400 })
    }

    console.log('📊 Audio blob:', { size: audioBlob.size, type: audioBlob.type })

    if (audioBlob.size === 0) {
      console.error('❌ Empty audio blob')
      return NextResponse.json({ error: 'Audio is empty' }, { status: 400 })
    }

    if (audioBlob.size < 1000) {
      console.error('❌ Audio too short')
      return NextResponse.json({ error: 'Audio too short - please speak for longer' }, { status: 400 })
    }

    // Convert Blob to Buffer
    const arrayBuffer = await audioBlob.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    console.log('📤 Uploading to AssemblyAI...')

    // Step 1: Upload audio to AssemblyAI
    const uploadResponse = await fetch('https://api.assemblyai.com/v2/upload', {
      method: 'POST',
      headers: {
        authorization: ASSEMBLYAI_API_KEY,
      },
      body: buffer,
    })

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text()
      console.error('❌ Upload failed:', uploadResponse.status, errorText)
      return NextResponse.json({ 
        error: 'Failed to upload audio',
        details: errorText 
      }, { status: uploadResponse.status })
    }

    const uploadData = await uploadResponse.json()
    const upload_url = uploadData.upload_url

    if (!upload_url) {
      console.error('❌ No upload_url in response:', uploadData)
      return NextResponse.json({ error: 'Upload failed - no URL returned' }, { status: 500 })
    }

    console.log('✅ Audio uploaded, starting transcription...')

    // Step 2: Start transcription
    const transcriptResponse = await fetch('https://api.assemblyai.com/v2/transcript', {
      method: 'POST',
      headers: {
        authorization: ASSEMBLYAI_API_KEY,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        audio_url: upload_url,
        language_code: 'en',
      }),
    })

    if (!transcriptResponse.ok) {
      const errorText = await transcriptResponse.text()
      console.error('❌ Transcription start failed:', transcriptResponse.status, errorText)
      return NextResponse.json({ error: 'Failed to start transcription' }, { status: transcriptResponse.status })
    }

    const transcriptData = await transcriptResponse.json()
    const transcriptId = transcriptData.id

    console.log('📝 Transcription started, ID:', transcriptId)

    // Step 3: Poll for results
    let attempts = 0
    const maxAttempts = 30 // 30 seconds max

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const pollResponse = await fetch(`https://api.assemblyai.com/v2/transcript/${transcriptId}`, {
        headers: {
          authorization: ASSEMBLYAI_API_KEY,
        },
      })

      const pollData = await pollResponse.json()
      console.log('🔄 Poll attempt', attempts + 1, '- Status:', pollData.status)

      if (pollData.status === 'completed') {
        console.log('✅ Transcription complete')
        console.log('📝 Full response:', JSON.stringify(pollData, null, 2))
        
        if (!pollData.text || pollData.text.trim() === '') {
          console.warn('⚠️ Empty transcription - possible reasons:')
          console.warn('  - Audio was too quiet')
          console.warn('  - No speech detected')
          console.warn('  - Audio format issues')
          console.warn('  - Audio too short')
        }
        
        return NextResponse.json({
          text: pollData.text || '',
          words: pollData.words || [],
          confidence: pollData.confidence,
          audio_duration: pollData.audio_duration,
        })
      }

      if (pollData.status === 'error') {
        console.error('❌ Transcription error:', pollData.error)
        return NextResponse.json({ error: pollData.error || 'Transcription failed' }, { status: 500 })
      }

      attempts++
    }

    console.error('❌ Transcription timeout after', maxAttempts, 'seconds')
    return NextResponse.json({ error: 'Transcription timeout - please try again' }, { status: 504 })

  } catch (error: any) {
    console.error('❌ Server error:', error)
    return NextResponse.json({ 
      error: error.message || 'Server error',
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 })
  }
}
