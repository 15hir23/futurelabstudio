import { NextRequest, NextResponse } from 'next/server'
import { saveLead, getLeads } from '@/lib/leads'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('Received lead data:', body)
    
    const lead = await saveLead({
      organizationType: body.organizationType,
      offering: body.offering,
      clarifyingAnswers: body.clarifyingAnswers || [],
      summary: body.summary || '',
      name: body.name,
      email: body.email,
      phone: body.phone,
      company: body.company,
      status: 'new',
    })
    
    console.log('Lead saved successfully:', lead.id)
    return NextResponse.json(lead, { status: 201 })
  } catch (error) {
    console.error('Error saving lead:', error)
    return NextResponse.json(
      { error: 'Failed to save lead', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const leads = await getLeads()
    console.log(`Fetched ${leads.length} leads`)
    return NextResponse.json(leads)
  } catch (error) {
    console.error('Error fetching leads:', error)
    return NextResponse.json(
      { error: 'Failed to fetch leads', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
