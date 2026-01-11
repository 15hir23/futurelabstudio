'use client'

import { useState, useRef } from 'react'

export default function VoiceTestPage() {
  const [status, setStatus] = useState('Ready')
  const [transcript, setTranscript] = useState('')
  const [logs, setLogs] = useState<string[]>([])
  const recognitionRef = useRef<any>(null)

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString()
    setLogs(prev => [...prev, `[${time}] ${msg}`])
    console.log(msg)
  }

  const testWebSpeech = () => {
    addLog('Testing Web Speech API...')
    
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
    
    if (!SpeechRecognition) {
      addLog('❌ Web Speech API NOT supported in this browser')
      setStatus('Not Supported')
      return
    }
    
    addLog('✅ Web Speech API is available')
    
    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = 'en-US'
      
      recognition.onstart = () => {
        addLog('🎤 Recognition started - SPEAK NOW!')
        setStatus('Listening...')
      }
      
      recognition.onresult = (event: any) => {
        let text = ''
        for (let i = 0; i < event.results.length; i++) {
          text += event.results[i][0].transcript
          addLog(`📝 Result ${i}: "${event.results[i][0].transcript}" (final: ${event.results[i].isFinal}, confidence: ${event.results[i][0].confidence.toFixed(2)})`)
        }
        setTranscript(text)
      }
      
      recognition.onerror = (event: any) => {
        addLog(`❌ Error: ${event.error}`)
        setStatus(`Error: ${event.error}`)
      }
      
      recognition.onend = () => {
        addLog('🔴 Recognition ended')
        setStatus('Ended')
      }
      
      recognition.onspeechstart = () => {
        addLog('🗣️ Speech detected!')
      }
      
      recognition.onspeechend = () => {
        addLog('🤫 Speech ended')
      }
      
      recognition.onaudiostart = () => {
        addLog('🔊 Audio capture started')
      }
      
      recognition.onaudioend = () => {
        addLog('🔇 Audio capture ended')
      }
      
      recognitionRef.current = recognition
      recognition.start()
      addLog('📢 Called recognition.start()')
      
    } catch (error: any) {
      addLog(`❌ Exception: ${error.message}`)
      setStatus(`Exception: ${error.message}`)
    }
  }

  const stopRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      addLog('⏹️ Stopped recognition')
    }
  }

  const testMicrophone = async () => {
    addLog('Testing microphone access...')
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      addLog('✅ Microphone access granted!')
      
      // Check audio tracks
      const tracks = stream.getAudioTracks()
      tracks.forEach((track, i) => {
        addLog(`🎙️ Audio track ${i}: ${track.label} (${track.readyState})`)
      })
      
      // Stop the stream
      stream.getTracks().forEach(track => track.stop())
      addLog('Microphone test complete')
      setStatus('Microphone OK')
      
    } catch (error: any) {
      addLog(`❌ Microphone error: ${error.name} - ${error.message}`)
      setStatus(`Microphone Error: ${error.name}`)
    }
  }

  const testMediaRecorder = async () => {
    addLog('Testing MediaRecorder + AssemblyAI...')
    setStatus('Recording...')
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      addLog('✅ Got audio stream')
      
      const mediaRecorder = new MediaRecorder(stream)
      const chunks: Blob[] = []
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
          addLog(`📊 Got audio chunk: ${e.data.size} bytes`)
        }
      }
      
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        
        const blob = new Blob(chunks, { type: 'audio/webm' })
        addLog(`📦 Total audio: ${blob.size} bytes`)
        
        if (blob.size < 1000) {
          addLog('❌ Audio too small, skipping transcription')
          setStatus('Audio too short')
          return
        }
        
        setStatus('Transcribing...')
        addLog('📤 Sending to /api/transcribe-stream...')
        
        const formData = new FormData()
        formData.append('audio', blob, 'test.webm')
        
        try {
          const res = await fetch('/api/transcribe-stream', {
            method: 'POST',
            body: formData,
          })
          
          const data = await res.json()
          addLog(`📥 Response: ${JSON.stringify(data)}`)
          
          if (data.text) {
            setTranscript(data.text)
            setStatus('Success!')
          } else if (data.error) {
            setStatus(`Error: ${data.error}`)
          }
        } catch (err: any) {
          addLog(`❌ Fetch error: ${err.message}`)
          setStatus('Network Error')
        }
      }
      
      mediaRecorder.start()
      addLog('🎙️ Recording for 5 seconds... SPEAK NOW!')
      
      setTimeout(() => {
        mediaRecorder.stop()
        addLog('⏹️ Stopped recording')
      }, 5000)
      
    } catch (error: any) {
      addLog(`❌ Error: ${error.message}`)
      setStatus(`Error: ${error.message}`)
    }
  }

  const clearLogs = () => {
    setLogs([])
    setTranscript('')
    setStatus('Ready')
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-3xl font-bold mb-6">🎤 Voice Input Test Page</h1>
      
      <div className="mb-6 flex gap-4 flex-wrap">
        <button
          onClick={testMicrophone}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium"
        >
          1. Test Microphone
        </button>
        
        <button
          onClick={testWebSpeech}
          className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-medium"
        >
          2. Test Web Speech API
        </button>
        
        <button
          onClick={stopRecognition}
          className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg font-medium"
        >
          Stop Recognition
        </button>
        
        <button
          onClick={testMediaRecorder}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg font-medium"
        >
          3. Test MediaRecorder + AssemblyAI (5s)
        </button>
        
        <button
          onClick={clearLogs}
          className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg font-medium"
        >
          Clear
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-xl p-4">
          <h2 className="text-xl font-semibold mb-2">Status</h2>
          <div className="text-2xl font-bold text-yellow-400">{status}</div>
        </div>
        
        <div className="bg-gray-800 rounded-xl p-4">
          <h2 className="text-xl font-semibold mb-2">Transcript</h2>
          <div className="text-lg text-green-400 min-h-[60px]">
            {transcript || '(no transcript yet)'}
          </div>
        </div>
      </div>
      
      <div className="mt-6 bg-gray-800 rounded-xl p-4">
        <h2 className="text-xl font-semibold mb-2">Logs</h2>
        <div className="font-mono text-sm space-y-1 max-h-[400px] overflow-y-auto">
          {logs.length === 0 ? (
            <div className="text-gray-500">Click a test button to see logs...</div>
          ) : (
            logs.map((log, i) => (
              <div key={i} className={
                log.includes('❌') ? 'text-red-400' :
                log.includes('✅') ? 'text-green-400' :
                log.includes('📝') ? 'text-blue-400' :
                'text-gray-300'
              }>
                {log}
              </div>
            ))
          )}
        </div>
      </div>
      
      <div className="mt-6 bg-gray-800 rounded-xl p-4">
        <h2 className="text-xl font-semibold mb-2">Browser Info</h2>
        <div className="font-mono text-sm text-gray-400">
          <div>User Agent: {typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A'}</div>
          <div className="mt-2">
            Web Speech API: {typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) ? '✅ Supported' : '❌ Not Supported'}
          </div>
          <div>
            MediaDevices: {typeof navigator !== 'undefined' && navigator.mediaDevices ? '✅ Supported' : '❌ Not Supported'}
          </div>
          <div>
            MediaRecorder: {typeof MediaRecorder !== 'undefined' ? '✅ Supported' : '❌ Not Supported'}
          </div>
        </div>
      </div>
      
      <div className="mt-6 text-gray-500 text-sm">
        <p><strong>Instructions:</strong></p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Click "Test Microphone" to verify browser can access your microphone</li>
          <li>Click "Test Web Speech API" and speak - words should appear in real-time</li>
          <li>If Web Speech doesn't work, click "Test MediaRecorder + AssemblyAI" - speak for 5 seconds</li>
          <li>Check the logs for any errors</li>
        </ol>
      </div>
    </div>
  )
}
