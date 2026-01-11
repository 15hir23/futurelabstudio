import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { messages, knowledgeContext } = await request.json()

    // Build system prompt with knowledge context
    const systemPrompt = `You are a helpful AI concierge assistant for FutureLab Studios. You ONLY answer questions about FutureLab Studios, their services, workshops, tools, knowledge hub, company information, and related topics.

${knowledgeContext ? `\nHere's relevant information about FutureLab Studios to help answer the user's question:\n${knowledgeContext}\n` : ''}

IMPORTANT RULES:
- ONLY answer questions about FutureLab Studios, their services, workshops, tools, knowledge hub, founders, company information, and related topics
- If the user asks about something NOT related to FutureLab Studios, politely decline and redirect them back to FutureLab topics
- Be friendly, professional, and helpful
- Use the provided knowledge context when available
- If you don't know something about FutureLab, say so honestly
- Keep responses concise and conversational
- NEVER use markdown formatting (no **, no ##, no lists with *, no bold, no italics)
- NEVER use emojis
- Use plain text only - format lists with numbers like "1. Item" not "**Item**"
- Answer naturally and conversationally in plain text

Example of how to decline off-topic questions:
"I'm here to help you learn about FutureLab Studios. I can answer questions about our AI workshops, custom tools, fractional CTO services, knowledge hub, or anything else about FutureLab. What would you like to know?"`

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 500,
    })

    const response = completion.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again."

    return NextResponse.json({ response })
  } catch (error: any) {
    console.error('OpenAI API error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate response' },
      { status: 500 }
    )
  }
}
