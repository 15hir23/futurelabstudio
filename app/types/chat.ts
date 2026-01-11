export type OrganizationType = 'Company' | 'NGO' | 'School' | 'Individual'
export type Offering = 'Workshop' | 'Tool' | 'Strategy'

export interface ChatMessage {
  id: string
  role: 'assistant' | 'user'
  content: string
  timestamp: Date
}

export interface ConversationState {
  step: 'greeting' | 'organization' | 'offering' | 'clarifying' | 'summary' | 'lead_collection' | 'complete'
  organizationType?: OrganizationType
  offering?: Offering
  clarifyingAnswers: string[]
  currentClarifyingQuestion?: number
  summary?: string
  leadData?: {
    name?: string
    email?: string
    phone?: string
    company?: string
  }
}
