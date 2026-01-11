# AssemblyAI API Key Setup

## The Current API Key is Invalid

The API key `49a3422f376740a9841e2d4db3f20f71` is **not valid** or has expired. This is why you're getting empty transcriptions.

## How to Get a New Free API Key

1. **Go to AssemblyAI Dashboard**: https://www.assemblyai.com/dashboard
2. **Sign up or Log in** (free account)
3. **Copy your API key** from the dashboard
4. **Add it to your project**:

### Option 1: Environment Variable (Recommended)

Create a `.env.local` file in the project root:

```env
ASSEMBLYAI_API_KEY=your_new_api_key_here
```

### Option 2: Update the Code Directly

Edit `app/api/transcribe-stream/route.ts` and replace the API key on line 4.

## Free Tier Limits

AssemblyAI's free tier typically includes:
- ✅ 5 hours of transcription per month
- ✅ Real-time transcription
- ✅ Support for multiple audio formats

## Alternative: Use Web Speech API (No API Key Needed)

The app already supports **Web Speech API** which works without any API key. It uses your browser's built-in speech recognition. 

To use Web Speech API instead:
- The app will automatically fall back to Web Speech if AssemblyAI fails
- Works in Chrome, Edge, Safari
- No API key or costs
- Instant results

However, Web Speech API might not detect speech if:
- Microphone volume is too low
- Wrong microphone selected
- Browser permissions not granted
- Speaking too quietly

## Current Status

- ❌ AssemblyAI API key: **INVALID** (needs replacement)
- ✅ Web Speech API: **Available** (but not detecting speech - check mic volume/settings)
- ✅ MediaRecorder: **Working** (audio is being recorded)

## Next Steps

1. Get a new AssemblyAI API key (see above)
2. OR: Fix microphone settings and use Web Speech API
3. OR: Both (use AssemblyAI as fallback)
