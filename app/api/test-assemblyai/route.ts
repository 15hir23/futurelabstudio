import { NextResponse } from 'next/server'

const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY || process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY || '1ff76fe2a0934521acaf134452963e7f'

export async function GET() {
  try {
    // Test 1: Check user/account info
    const userResponse = await fetch('https://api.assemblyai.com/v2/user', {
      headers: { authorization: ASSEMBLYAI_API_KEY },
    })
    
    // Read response as text first (we can only read once)
    const responseText = await userResponse.text()
    
    let userData
    try {
      userData = JSON.parse(responseText)
    } catch (e) {
      // Response is not JSON - likely an error
      return NextResponse.json({
        success: false,
        status: userResponse.status,
        error: `API key invalid or expired. AssemblyAI returned: ${responseText}`,
        message: `The API key is not valid. Response: ${responseText}. Get a new API key from https://www.assemblyai.com/dashboard`,
      }, { status: 401 })
    }
    
    // Check if the key starts with the expected AssemblyAI format
    const keyPreview = ASSEMBLYAI_API_KEY.substring(0, 8) + '...' + ASSEMBLYAI_API_KEY.substring(ASSEMBLYAI_API_KEY.length - 8)
    
    return NextResponse.json({
      success: userResponse.ok,
      user: userData,
      keyPreview: keyPreview, // Show first/last 8 chars for debugging
      message: userResponse.ok 
        ? `✅ API key is valid! (Key: ${keyPreview})` 
        : '❌ API key validation failed',
    })
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
      message: 'Error testing API key. Please check your API key.',
    }, { status: 500 })
  }
}
