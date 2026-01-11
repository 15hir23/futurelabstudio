import { promises as fs } from 'fs'
import path from 'path'

export interface Lead {
  id: string
  timestamp: string
  organizationType?: string
  offering?: string
  clarifyingAnswers: string[]
  summary?: string
  name?: string
  email?: string
  phone?: string
  company?: string
  status: 'new' | 'contacted' | 'qualified'
}

const LEADS_FILE = path.join(process.cwd(), 'data', 'leads.json')

async function ensureDataDir() {
  const dataDir = path.join(process.cwd(), 'data')
  try {
    await fs.access(dataDir)
  } catch {
    await fs.mkdir(dataDir, { recursive: true })
  }
}

async function ensureLeadsFile() {
  await ensureDataDir()
  try {
    await fs.access(LEADS_FILE)
  } catch {
    await fs.writeFile(LEADS_FILE, JSON.stringify([], null, 2))
  }
}

export async function saveLead(lead: Omit<Lead, 'id' | 'timestamp'>): Promise<Lead> {
  try {
    await ensureLeadsFile()
    const fileContent = await fs.readFile(LEADS_FILE, 'utf-8')
    const leads: Lead[] = JSON.parse(fileContent || '[]')
    
    const newLead: Lead = {
      ...lead,
      id: `lead-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    }
    
    leads.push(newLead)
    await fs.writeFile(LEADS_FILE, JSON.stringify(leads, null, 2), 'utf-8')
    
    console.log(`Lead saved to ${LEADS_FILE}:`, newLead.id)
    return newLead
  } catch (error) {
    console.error('Error in saveLead:', error)
    throw error
  }
}

export async function getLeads(): Promise<Lead[]> {
  try {
    await ensureLeadsFile()
    const fileContent = await fs.readFile(LEADS_FILE, 'utf-8')
    const leads = JSON.parse(fileContent || '[]')
    return Array.isArray(leads) ? leads : []
  } catch (error) {
    console.error('Error in getLeads:', error)
    return []
  }
}
