'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Send, X, Minimize2, Maximize2, Check, Loader2, Square, Phone, PhoneOff, MicOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { VoiceWaveform } from '@/components/voice-waveform'
import { ChatMessage, ConversationState, OrganizationType, Offering } from '@/app/types/chat'
import { cn } from '@/lib/utils'
import waveIcon from './wave.png'

// Text-to-speech helper
function speakText(text: string, onEnd?: () => void): SpeechSynthesisUtterance | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  
  // Cancel any ongoing speech
  window.speechSynthesis.cancel()
  
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 1.0
  utterance.pitch = 1.0
  utterance.volume = 1.0
  
  // Try to get a natural voice
  const voices = window.speechSynthesis.getVoices()
  const preferredVoice = voices.find(v => 
    v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Samantha')
  ) || voices.find(v => v.lang.startsWith('en'))
  
  if (preferredVoice) {
    utterance.voice = preferredVoice
  }
  
  if (onEnd) {
    utterance.onend = onEnd
    utterance.onerror = onEnd
  }
  
  window.speechSynthesis.speak(utterance)
  return utterance
}

interface ChatWidgetProps {
  fullScreen?: boolean
  onClose?: () => void
}

const CLARIFYING_QUESTIONS: Record<string, Record<string, string[]>> = {
  Workshop: {
    Company: ["What's the size of your team?", "What's your primary goal with AI adoption?"],
    NGO: ["What's the focus area of your organization?", "How many people would participate?"],
    School: ["What level of education? (Primary/Secondary/Higher)", "Are you looking to train educators or students?"],
    Individual: ["What's your background?", "What do you hope to achieve with AI?"],
  },
  Tool: {
    Company: ["What business problem are you trying to solve?", "Do you have existing technical infrastructure?"],
    NGO: ["What operational challenge needs automation?", "What's your technical capacity?"],
    School: ["What educational tool are you envisioning?", "Who are the primary users?"],
    Individual: ["What personal project are you building?", "What's your technical experience level?"],
  },
  Strategy: {
    Company: ["What's your current AI maturity level?", "What's your timeline for implementation?"],
    NGO: ["What strategic decisions need AI insights?", "What's your budget range?"],
    School: ["Are you planning institution-wide adoption?", "What's your implementation timeline?"],
    Individual: ["What strategic guidance do you need?", "What's your primary objective?"],
  },
}

const SMART_PROMPTS = {
  greeting: "Hello! I'm your AI concierge for FutureLab Studios. We help organizations adopt AI through targeted training, custom-built tools, and structured adoption planning. Are you here to explore our AI workshops, custom AI tools, or fractional CTO services?",
  askOrganization: "Which type of organization are you from? (Company, NGO, School, or Individual)",
  askGoal: "Can you tell me your primary goal today?",
}

// FutureLab Studios Knowledge Base
const FUTURELAB_KNOWLEDGE = {
  company: {
    description: "FutureLab Studios is a team of builders, educators, and operators helping organizations and communities adopt AI with clarity, confidence, and real outcomes.",
    tagline: "Enabling Abundance",
    industry: "Technology, Information & Media",
    founded: "2024",
    headquarters: "Gurugram, India",
    companySize: "Small team (2-10 employees)",
    whatTheyDo: [
      "Create custom AI training programs for teams",
      "Build workflow-aligned software & tools",
      "Provide fractional CTO services"
    ],
    impact: {
      workshops: "150+ workshops conducted",
      organizations: "60+ organizations worked with",
      communityMembers: "40K+ community members engaged",
      peopleImpacted: "150K+ people impacted",
      regions: "India, Middle East, Africa, South East Asia"
    },
    founders: [
      {
        name: "Kuntal Sharma",
        role: "Co-Founder",
        bio: "Marketing and growth leader with 13+ years of experience with leading brands like Google, Paytm, Airtel & Amul. Also runs Everything Boho, a modern bohemian lifestyle D2C brand. Alumna of IRMA and Lady Shri Ram College, cohort member at The Network School (Singapore)."
      },
      {
        name: "Shabbir Haider",
        role: "Co-Founder",
        bio: "Founder of FutureLab Studios with 13+ years of experience across business strategy and technology transformation at firms like Amul, Wipro, PepsiCo, and Mondelez. Leads AI workshops that make complex tools accessible and actionable. Engineer from Jadavpur University and MBA from IRMA, part of the first cohort at The Network School (Singapore)."
      }
    ]
  },
  offerings: {
    workshops: {
      title: "AI Enablement Workshops",
      description: "Hands-on AI literacy programs for teams and communities. From corporate boardrooms to rural communities, we build genuine confidence and practical skills.",
      programs: [
        {
          name: "AI Essentials",
          for: "All Team Members",
          duration: "3 Sessions • 2 Hours Each",
          outcome: "Confidence & safe everyday AI use",
          topics: ["Landscape & Trends", "Everyday Productivity Tool Walkthrough", "Cross-department use cases", "Data Privacy & Responsible AI", "Knowledge Handouts & Prompt Libraries"]
        },
        {
          name: "AI Deep Dive",
          for: "Specific Teams (Marketing, Finance, Sales, etc.)",
          duration: "4 Sessions • 90 Mins Each",
          outcome: "Team-level adoption & efficiency",
          topics: ["Department-specific demos", "Quick wins for immediate adoption", "Advanced prompt engineering", "Essential tools identification", "Guided practice by Participants"]
        },
        {
          name: "AI Builders",
          for: "AI Natives (teams who completed programs 1 & 2)",
          duration: "Enabled Workshop + Build Sprint",
          outcome: "Working AI tools",
          topics: ["Hackathon-style sessions", "Prototype real solutions", "Custom builds for unique problems", "API integrations & automation", "AI Safety and Security best practices"]
        }
      ]
    },
    customTools: {
      title: "Custom AI Tools",
      description: "Production-ready AI solutions tailored to your workflows. We build tools that solve real-world problems.",
      tools: [
        "AI Voice Agents - Intelligent voice-enabled assistants for customer service, support, and automation",
        "Knowledge Chatbots - AI-powered chatbots that understand your organization's knowledge base",
        "RAG-indexed Tools - Retrieval-Augmented Generation systems that combine your data with AI for intelligent insights",
        "Learning Management Systems - AI-enhanced learning platforms with personalized content delivery",
        "Sales Agents - Intelligent sales assistants that qualify leads, schedule meetings, and provide product information",
        "AI Coach for Teams - AI-powered coaching tools that help teams improve collaboration, productivity, and performance"
      ]
    },
    fractionalCTO: {
      title: "Fractional CTO as a Service",
      description: "Strategic technology leadership on-demand. Get expert guidance for AI adoption, architecture decisions, and technology roadmaps without the full-time commitment.",
      services: [
        {
          category: "Strategy & Planning",
          items: ["AI Strategy & Adoption Planning: Comprehensive roadmaps for integrating AI into your organization", "Technology Architecture & Roadmaps: Design scalable AI infrastructure and plan technology evolution"]
        },
        {
          category: "Team & Operations",
          items: ["Team Enablement & Technical Mentorship: Build internal AI capabilities through coaching and training", "Vendor Evaluation & Technology Selection: Make informed decisions about AI tools and platforms"]
        },
        {
          category: "Risk & Growth",
          items: ["Risk Assessment & Security Guidance: Ensure AI implementations are secure and compliant", "Scalable Growth Planning: Plan for AI expansion as your organization grows"]
        }
      ]
    }
  },
  knowledgeHub: {
    description: "A curated library of AI resources, from fundamental concepts to advanced research papers and practical tools.",
    categories: ["Fundamentals", "Tools", "Courses", "Videos", "Advanced", "Articles", "Books"],
    topics: [
      "What is AI? - Essential knowledge for understanding artificial intelligence",
      "What can AI do? - Real-world applications and capabilities across industries",
      "Best ways to talk to AI - Effective communication with AI systems (prompt engineering)",
      "What problems can AI solve? - AI applications addressing humanity's pressing challenges",
      "Future of AI - Predictions, trends, and long-term implications"
    ]
  },
  website: {
    sections: ["Home", "About Us", "Our Offerings", "Knowledge Hub", "Meet Our Team"]
  }
}

// Load CSV knowledge (client-side cache)
let csvKnowledgeCache: any[] | null = null

async function loadCSVKnowledgeClient() {
  if (csvKnowledgeCache) return csvKnowledgeCache
  
  try {
    const response = await fetch('/api/csv-knowledge')
    if (response.ok) {
      csvKnowledgeCache = await response.json()
      return csvKnowledgeCache
    }
  } catch (error) {
    console.error('Error loading CSV knowledge:', error)
  }
  return []
}

// Comprehensive topic mapping for better search
const TOPIC_KEYWORDS: Record<string, string[]> = {
  // Main Site Pages
  'home': ['home', 'landing', 'intro', 'mission', 'enabling abundance'],
  'about': ['about', 'who are you', 'who is futurelab', 'team', 'founders'],
  'offerings': ['offerings', 'services', 'what do you do', 'what services', 'what offerings'],
  'contact': ['contact', 'get in touch', 'reach out', 'connect', 'join'],
  'workshops': ['workshop', 'training', 'ai enablement', 'practical ai', 'upskilling'],
  'our-work': ['our work', 'case study', 'case studies', 'projects', 'examples', 'portfolio'],
  'knowledge-hub': ['knowledge hub', 'resources', 'tutorials', 'learning', 'free resources'],
  'book-call': ['book', 'schedule', 'discovery', 'call', 'discussion', 'readiness'],
  
  // Knowledge Hub Content Types
  'beginner': ['beginner', 'intro', 'getting started', 'basics', 'fundamentals'],
  'intermediate': ['intermediate', 'next level', 'advanced basics'],
  'expert': ['expert', 'advanced', 'deep', 'master'],
  'tutorials': ['tutorial', 'how to', 'guide', 'walkthrough'],
  'prompt-engineering': ['prompt engineering', 'prompts', 'prompt library', 'better prompts'],
  'automation': ['automation', 'workflow automation', 'streamline', 'productivity'],
  'adoption': ['adoption', 'implement', 'implementation', 'rollout'],
  
  // Workshops & Training
  'readiness-assessment': ['readiness', 'assessment', 'evaluate', 'maturity', 'ai maturity'],
  'team-upskilling': ['team training', 'team education', 'upskilling', 'team learning'],
  'industry-specific': ['industry', 'sector', 'specific', 'tailored'],
  'use-cases': ['use case', 'use cases', 'applications', 'examples', 'real world'],
  'custom-training': ['custom training', 'custom program', 'tailored training'],
  
  // Tools & Tech
  'custom-tools': ['custom tool', 'custom ai', 'built tools', 'workflow tools'],
  'automation-tools': ['automation tool', 'productivity tool', 'ai utility'],
  
  // Business Enablement
  'adoption-strategy': ['adoption strategy', 'ai strategy', 'implementation strategy'],
  'organizational-growth': ['growth', 'scaling', 'scale', 'organizational'],
  'community': ['community', 'engagement', 'ai community'],
  'case-studies': ['case study', 'impact', 'success story', 'client work'],
  'productivity': ['productivity', 'collaboration', 'team productivity'],
  
  // Broader Themes
  'trends': ['trends', 'insights', 'thought leadership', 'latest'],
  'prompt-libraries': ['prompt library', 'prompt repository', 'prompt collection'],
  'tool-reviews': ['tool review', 'comparison', 'tools comparison', 'framework'],
  
  // Secondary Areas
  'consulting': ['consulting', 'consultant', 'advisory', 'advice'],
  'transformation': ['transformation', 'digital transformation', 'tech transformation'],
  'development': ['development', 'building', 'create', 'build tools']
}

// Helper function to expand query based on topic keywords
function expandQueryForTopic(query: string): string {
  const lowerQuery = query.toLowerCase()
  const expandedTerms: string[] = [query]
  
  // Find matching topics and add related keywords
  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    if (keywords.some(keyword => lowerQuery.includes(keyword))) {
      expandedTerms.push(...keywords.slice(0, 3)) // Add first 3 related keywords
    }
  }
  
  return expandedTerms.join(' ')
}

// Helper function to search knowledge base (prioritizes live website, then CSV, then hardcoded)
async function searchKnowledge(query: string): Promise<string | null> {
  const lowerQuery = query.toLowerCase().trim()
  
  // Skip search for generic greetings and very short queries
  const genericGreetings = ['hi', 'hey', 'hello', 'hi there', 'hey there', 'hello there', 'hii', 'heyy']
  if (genericGreetings.includes(lowerQuery) || lowerQuery.length < 3) {
    return null
  }

  // Company stats & impact (check FIRST for "how many" questions)
  // Match queries asking about numbers, statistics, or counts
  if (lowerQuery.includes('how many') || lowerQuery.includes('statistics') || lowerQuery.includes('stats') || 
      (lowerQuery.includes('workshop') && (lowerQuery.includes('how many') || lowerQuery.includes('conducted') || lowerQuery.includes('done') || lowerQuery.includes('have they'))) ||
      (lowerQuery.includes('organization') && (lowerQuery.includes('how many') || lowerQuery.includes('worked'))) ||
      (lowerQuery.includes('people') && (lowerQuery.includes('impacted') || lowerQuery.includes('reached'))) ||
      (lowerQuery.includes('their') && lowerQuery.includes('workshop') && (lowerQuery.includes('how many') || lowerQuery.includes('done')))) {
    return `FutureLab Studios Impact & Scale:\n\n• ${FUTURELAB_KNOWLEDGE.company.impact.workshops}\n• ${FUTURELAB_KNOWLEDGE.company.impact.organizations}\n• ${FUTURELAB_KNOWLEDGE.company.impact.communityMembers}\n• ${FUTURELAB_KNOWLEDGE.company.impact.peopleImpacted}\n\nWe've conducted workshops and delivered services across ${FUTURELAB_KNOWLEDGE.company.impact.regions}.\n\nSee our work at https://futurelabstudios.com/our-work`
  }
  
  // Workshops (check FIRST for workshop-specific queries)
  // Match any query that mentions workshops/training, including "tell me about", "what are", etc.
  if (lowerQuery.includes('workshop') || lowerQuery.includes('training') || lowerQuery.includes('essentials') || 
      lowerQuery.includes('deep dive') || lowerQuery.includes('builder') || lowerQuery.includes('enablement') || 
      (lowerQuery.includes('what') && (lowerQuery.includes('training') || lowerQuery.includes('can i get'))) ||
      (lowerQuery.includes('training') && (lowerQuery.includes('site') || lowerQuery.includes('through'))) ||
      (lowerQuery.includes('tell me') && (lowerQuery.includes('workshop') || lowerQuery.includes('training'))) ||
      (lowerQuery.includes('about') && (lowerQuery.includes('workshop') || lowerQuery.includes('training'))) ||
      (lowerQuery.includes('their') && (lowerQuery.includes('workshop') || lowerQuery.includes('training')))) {
    const workshopInfo = FUTURELAB_KNOWLEDGE.offerings.workshops.programs.map(p => 
      `${p.name} - ${p.for}\n${p.duration}\nOutcome: ${p.outcome}\nTopics: ${p.topics.join(', ')}`
    ).join('\n\n')
    return `${FUTURELAB_KNOWLEDGE.offerings.workshops.description}\n\nOur programs:\n\n${workshopInfo}\n\nWe also offer free resources in our Knowledge Hub with tutorials, guides, and learning materials. Learn more at https://futurelabstudios.com/our-work`
  }
  
  // PRIORITY 1: Check pricing queries FIRST (before website search)
  if (lowerQuery.includes('paid') || lowerQuery.includes('free') || lowerQuery.includes('price') || 
      lowerQuery.includes('cost') || lowerQuery.includes('pricing') || lowerQuery.includes('fee') || 
      lowerQuery.includes('charge') || lowerQuery.includes('how much') || lowerQuery.includes('offer') ||
      lowerQuery.includes('offers')) {
    return `FutureLab Studios offers both paid services and free resources:\n\nPaid Services:\n• AI Enablement Workshops - Custom pricing based on team size and program\n• Custom AI Tools - Project-based pricing tailored to your needs\n• Fractional CTO Services - Flexible engagement models\n\nFree Resources:\n• Knowledge Hub - Free AI resources, tutorials, and learning materials\n• Open Community - Join our WhatsApp community for free\n\nFor specific pricing, please contact us at contact@futurelabstudios.com or visit https://futurelabstudios.com/our-work to learn more about our offerings.`
  }
  
  // PRIORITY 2: Try to fetch from live website
  try {
    // Expand query for better matching - understand intent
    let searchQuery = query
    
    // Use topic expansion
    const expandedQuery = expandQueryForTopic(query)
    
    if (lowerQuery.includes('best') || lowerQuery.includes('recommend') || lowerQuery.includes('which') || lowerQuery.includes('should i')) {
      // For "best service" questions, search for service comparison, recommendations
      searchQuery = 'service recommendation workshop tool CTO'
    } else if (lowerQuery.includes('goal') || lowerQuery.includes('mission') || lowerQuery.includes('purpose') || lowerQuery.includes('aim')) {
      // For goal/mission questions, search for company mission, purpose
      searchQuery = 'mission goal purpose enabling abundance'
    } else if (lowerQuery.includes('main') && lowerQuery.includes('goal')) {
      searchQuery = 'main goal mission purpose'
    } else {
      // Use expanded query for better topic matching
      searchQuery = expandedQuery
    }
    
    const websiteResponse = await fetch(`/api/fetch-website?q=${encodeURIComponent(searchQuery)}&url=https://futurelabstudios.com`)
    if (websiteResponse.ok) {
      const websiteData = await websiteResponse.json()
      
      // For "best service" questions, provide intelligent recommendation
      if (lowerQuery.includes('best') || lowerQuery.includes('recommend') || lowerQuery.includes('which service')) {
        const allText = websiteData.allContent?.textContent?.join(' ') || ''
        const allHeadings = websiteData.allContent?.headings?.map((h: any) => h.text).join(' ') || ''
        const combined = `${allText} ${allHeadings}`.toLowerCase()
        
        let recommendation = ''
        if (combined.includes('workshop') && (combined.includes('team') || combined.includes('training') || combined.includes('literacy'))) {
          recommendation = 'If you\'re looking to build AI literacy across your team or organization, AI Enablement Workshops would be the best starting point. These hands-on programs help teams gain confidence and practical skills with AI tools.'
        } else if (combined.includes('custom tool') || combined.includes('workflow') || combined.includes('solution')) {
          recommendation = 'If you have a specific business problem or workflow that needs automation, Custom AI Tools would be the best fit. We build production-ready solutions tailored to your exact needs.'
        } else if (combined.includes('cto') || combined.includes('strategy') || combined.includes('roadmap') || combined.includes('architecture')) {
          recommendation = 'If you need strategic guidance for AI adoption, technology roadmaps, or architecture decisions, Fractional CTO Services would be the best option. This provides expert technology leadership on-demand.'
        } else {
          recommendation = 'The best service depends on your needs:\n\n• Start with Workshops if you want to build AI literacy across your team\n• Choose Custom Tools if you have a specific problem to solve\n• Consider Fractional CTO if you need strategic technology leadership'
        }
        
        if (websiteData.results && websiteData.results.length > 0) {
          const topResult = websiteData.results[0]?.content || ''
          return `${recommendation}\n\n${topResult}\n\nLearn more at https://futurelabstudios.com/our-work`
        }
        return recommendation + '\n\nLearn more at https://futurelabstudios.com/our-work'
      }
      
      // For goal/mission questions
      if (lowerQuery.includes('goal') || lowerQuery.includes('mission') || lowerQuery.includes('purpose') || lowerQuery.includes('aim') || 
          (lowerQuery.includes('main') && lowerQuery.includes('goal'))) {
        const allText = websiteData.allContent?.textContent?.join(' ') || ''
        const allHeadings = websiteData.allContent?.headings?.map((h: any) => h.text).join(' ') || ''
        
        // Look for mission/goal related content
        const missionKeywords = ['enabling abundance', 'adopt ai', 'clarity', 'confidence', 'outcomes', 'helping organizations']
        const relevantTexts = websiteData.allContent?.textContent?.filter((text: string) => {
          const lower = text.toLowerCase()
          return missionKeywords.some(keyword => lower.includes(keyword))
        }) || []
        
        if (relevantTexts.length > 0) {
          return `FutureLab Studios' main goal is ${relevantTexts[0]}\n\n${relevantTexts.slice(1, 2).join('\n\n')}\n\nLearn more at https://futurelabstudios.com/about`
        }
        
        if (websiteData.results && websiteData.results.length > 0) {
          const topResults = websiteData.results.slice(0, 2)
          const combinedContent = topResults.map((r: any) => r.content).join('\n\n')
          return `${combinedContent}\n\nLearn more at https://futurelabstudios.com/about`
        }
      }
      
      // Default: use search results
      if (websiteData.results && websiteData.results.length > 0) {
        // Combine top results
        const topResults = websiteData.results.slice(0, 3)
        const combinedContent = topResults.map((r: any) => r.content).join('\n\n')
        
        // For company size questions, provide more context
        if (lowerQuery.includes('big') || lowerQuery.includes('size') || lowerQuery.includes('large') || lowerQuery.includes('small') || 
            (lowerQuery.includes('company') && (lowerQuery.includes('big') || lowerQuery.includes('size')))) {
          // Look for client lists, team info, regions in the full content
          const allLists = websiteData.allContent?.lists?.flat() || []
          
          let sizeInfo = combinedContent
          if (allLists.length > 0) {
            const clientList = allLists.filter((item: string) => 
              item.toLowerCase().includes('catalyst') || item.toLowerCase().includes('india alternatives') ||
              item.toLowerCase().includes('kaivalya') || item.toLowerCase().includes('laqshya')
            )
            if (clientList.length > 0) {
              sizeInfo += `\n\nWe've worked with organizations including: ${clientList.slice(0, 5).join(', ')}`
            }
          }
          
          return `${sizeInfo}\n\nFutureLab Studios is a boutique AI enablement consultancy. We're a team of builders, educators, and operators focused on quality and meaningful AI adoption rather than scale. We provide personalized attention to each client across India, South East Asia, Africa, and Middle East.\n\nLearn more at https://futurelabstudios.com/about`
        }
        
        return `${combinedContent}\n\nLearn more at ${websiteData.url || 'https://futurelabstudios.com'}`
      }
    }
  } catch (error) {
    console.error('Error fetching from live website:', error)
  }
  
  // PRIORITY 3: Fallback to CSV data (scraped website content)
  try {
    const csvData = await loadCSVKnowledgeClient()
    if (csvData && csvData.length > 0) {
      // Search through CSV data
      const results: string[] = []
      
      // Expand search terms based on topic keywords
      const searchTerms = [lowerQuery]
      const expandedQuery = expandQueryForTopic(query)
      const expandedTerms = expandedQuery.toLowerCase().split(' ').filter(t => t.length > 2)
      searchTerms.push(...expandedTerms)
      
      for (const data of csvData) {
        // Search in title with expanded terms
        const titleLower = (data.title || '').toLowerCase()
        if (titleLower && searchTerms.some(term => titleLower.includes(term))) {
          // Remove links from title/description results
          const desc = (data.description || '').replace(/https?:\/\/[^\s\n]+/g, '').trim()
          const result = desc ? `${data.title}\n${desc}` : data.title
          results.push(result)
        }
        
        // Search in text content with expanded terms
        const matchingText = data.textContent?.filter((text: string) => {
          const textLower = text.toLowerCase()
          return searchTerms.some(term => textLower.includes(term))
        }) || []
        if (matchingText.length > 0) {
          // Remove links from text snippet
          const textSnippet = matchingText.slice(0, 2)
            .map((text: string) => text.replace(/https?:\/\/[^\s\n]+/g, '').trim())
            .filter((text: string) => text.length > 0)
            .join('\n\n')
          if (textSnippet) {
            results.push(textSnippet)
          }
        }
        
        // Search in grids (for knowledge hub resources, tools, etc.) with expanded terms
        const matchingGrids = data.grids?.filter((grid: any) => {
          const gridText = Object.values(grid).join(' ').toLowerCase()
          return searchTerms.some(term => gridText.includes(term))
        }) || []
        if (matchingGrids.length > 0) {
          const gridInfo = matchingGrids.slice(0, 5).map((grid: any) => {
            const title = grid.title || grid.text || ''
            const desc = grid.description || ''
            
            // Remove links - only show title and description
            if (desc) {
              return `${title}: ${desc}`
            }
            return title
          }).filter((item: string) => item.trim().length > 0).join('\n\n')
          
          if (gridInfo) {
            results.push(gridInfo)
          }
        }
        
        // Search in lists with expanded terms
        const matchingLists = data.lists?.filter((list: string[]) => {
          const listText = list.join(' ').toLowerCase()
          return searchTerms.some(term => listText.includes(term))
        }) || []
        if (matchingLists.length > 0) {
          // Only show list items that are meaningful (not empty, not just "Item")
          const meaningfulItems = matchingLists[0]
            .filter((item: string) => 
              item.trim().length > 3 && 
              !item.toLowerCase().startsWith('item') &&
              !item.toLowerCase().includes('grid')
            )
            .map((item: string) => item.replace(/https?:\/\/[^\s\n]+/g, '').trim()) // Remove links
            .filter((item: string) => item.length > 0)
            .slice(0, 5)
          
          if (meaningfulItems.length > 0) {
            const listItems = meaningfulItems.join('\n• ')
            results.push(listItems)
          }
        }
      }
      
      // Special handling for organizations/clients queries
      if (lowerQuery.includes('organis') || lowerQuery.includes('organiz') || lowerQuery.includes('client') || 
          lowerQuery.includes('partner') || lowerQuery.includes('worked with') || lowerQuery.includes('work with') ||
          (lowerQuery.includes('companies') && (lowerQuery.includes('work') || lowerQuery.includes('with'))) ||
          (lowerQuery.includes('company') && (lowerQuery.includes('work') || lowerQuery.includes('with')) && !lowerQuery.includes('what is') && !lowerQuery.includes('about'))) {
        // Collect all client names from lists
        const allClients: string[] = []
        for (const data of csvData) {
          if (data.lists && data.lists.length > 0) {
            data.lists.forEach((list: string[]) => {
              // Filter out non-client items (like topics, etc.)
              const clientNames = list.filter(item => 
                item.length > 3 && 
                !item.toLowerCase().includes('item') &&
                !item.toLowerCase().includes('topic') &&
                !item.toLowerCase().includes('resource')
              )
              allClients.push(...clientNames)
            })
          }
        }
        
        // Remove duplicates and format
        const uniqueClients = Array.from(new Set(allClients)).filter(c => c.trim().length > 0)
        
        if (uniqueClients.length > 0) {
          const clientList = uniqueClients.slice(0, 20).join('\n• ')
          return `FutureLab Studios has worked with various organizations across different sectors:\n\n• ${clientList}\n\nWe've delivered AI enablement workshops, custom AI tools, and strategic technology leadership to organizations including Catalyst Management Services, International Money Matters, India Alternatives, Kaivalya Education Foundation, Laqshya Media Group, Quantum Consumer Solutions, Access Development Services, IRMA, ISDM, Swasti, and many others.\n\nLearn more at https://futurelabstudios.com`
        }
      }
      
      if (results.length > 0) {
        // Remove any remaining links from results
        const cleanedResults = results.map(result => 
          result.replace(/https?:\/\/[^\s\n]+/g, '').trim()
        ).filter(result => result.length > 0)
        
        // Limit results to avoid overwhelming responses
        const finalResults = cleanedResults.slice(0, 3)
        
        // Combine results with cleaner separator (no source labels, no links)
        return finalResults.join('\n\n---\n\n')
      }
    }
  } catch (error) {
    console.error('Error searching CSV knowledge:', error)
  }
  
  // PRIORITY 3: Fallback to hardcoded knowledge base
  
  // Search organizations/clients worked with
  if (lowerQuery.includes('organis') || lowerQuery.includes('organiz') || lowerQuery.includes('client') || 
      lowerQuery.includes('partner') || lowerQuery.includes('worked with') || lowerQuery.includes('work with') ||
      (lowerQuery.includes('who') && lowerQuery.includes('work')) ||
      (lowerQuery.includes('companies') && (lowerQuery.includes('work') || lowerQuery.includes('with'))) ||
      (lowerQuery.includes('company') && (lowerQuery.includes('work') || lowerQuery.includes('with')) && !lowerQuery.includes('what is') && !lowerQuery.includes('about'))) {
    return `FutureLab Studios has worked with various organizations across different sectors including:\n\n• Catalyst Management Services\n• International Money Matters\n• India Alternatives\n• Kaivalya Education Foundation\n• Love in Store\n• Laqshya Media Group\n• Quantum Consumer Solutions\n• Access Development Services\n• ACH Management Services\n• Adda247\n• AISECT\n• Development Management Institute\n• Dhwani RIS\n• IRMA\n• ISDM\n• Parivaar Mission\n• Swami Sivananda Memorial Institute\n• Swasti\n• Vrutti Livelihood\n• Thermo Procus\n\nWe've delivered AI enablement workshops, custom AI tools, and strategic technology leadership to organizations across India, South East Asia, Africa, and Middle East.\n\nLearn more at https://futurelabstudios.com`
  }
  
  // Search company size/scale info
  if (lowerQuery.includes('big') || lowerQuery.includes('size') || lowerQuery.includes('large') || lowerQuery.includes('small') || 
      (lowerQuery.includes('company') && (lowerQuery.includes('big') || lowerQuery.includes('size') || lowerQuery.includes('large') || lowerQuery.includes('small')))) {
    return `FutureLab Studios is a boutique AI enablement consultancy. We're a team of builders, educators, and operators with experience working with organizations across India, South East Asia, Africa, and Middle East.\n\nWe focus on quality and meaningful AI adoption rather than scale. We're a boutique consultancy that provides personalized attention to each client. Our co-founders have 13+ years of experience each, and we've worked with various organizations including Catalyst Management Services, International Money Matters, India Alternatives, Kaivalya Education Foundation, Laqshya Media Group, Quantum Consumer Solutions, and others.\n\nLearn more at https://futurelabstudios.com/about`
  }
  
  // Search company info - comprehensive
  if (lowerQuery.includes('company') || lowerQuery.includes('futurelab') || (lowerQuery.includes('about') && !lowerQuery.includes('workshop')) || lowerQuery.includes('who are you') || lowerQuery.includes('what is futurelab') || lowerQuery.includes('what does futurelab do')) {
    const whatTheyDo = FUTURELAB_KNOWLEDGE.company.whatTheyDo.map((item, i) => `${i + 1}. ${item}`).join('\n')
    return `FutureLab Studios ${FUTURELAB_KNOWLEDGE.company.description} Our tagline is "${FUTURELAB_KNOWLEDGE.company.tagline}".\n\nWhat we do:\n${whatTheyDo}\n\nWe help organizations adopt AI with clarity, confidence, and real outcomes.`
  }
  
  // Company location & details
  if (lowerQuery.includes('location') || lowerQuery.includes('where') || lowerQuery.includes('headquarters') || lowerQuery.includes('based') || lowerQuery.includes('headquarter')) {
    return `FutureLab Studios is headquartered in ${FUTURELAB_KNOWLEDGE.company.headquarters}.\n\nCompany Details:\n• Industry: ${FUTURELAB_KNOWLEDGE.company.industry}\n• Founded: ${FUTURELAB_KNOWLEDGE.company.founded}\n• Company Size: ${FUTURELAB_KNOWLEDGE.company.companySize}\n• Regions: ${FUTURELAB_KNOWLEDGE.company.impact.regions}\n\nLearn more at https://futurelabstudios.com/about`
  }
  
  // Company stats & impact (fallback - already checked above, but keeping for completeness)
  if (lowerQuery.includes('how many') || lowerQuery.includes('statistics') || lowerQuery.includes('stats') || lowerQuery.includes('impact') || 
      (lowerQuery.includes('workshop') && (lowerQuery.includes('how many') || lowerQuery.includes('conducted'))) ||
      (lowerQuery.includes('organization') && (lowerQuery.includes('how many') || lowerQuery.includes('worked'))) ||
      (lowerQuery.includes('people') && (lowerQuery.includes('impacted') || lowerQuery.includes('reached')))) {
    return `FutureLab Studios Impact & Scale:\n\n• ${FUTURELAB_KNOWLEDGE.company.impact.workshops}\n• ${FUTURELAB_KNOWLEDGE.company.impact.organizations}\n• ${FUTURELAB_KNOWLEDGE.company.impact.communityMembers}\n• ${FUTURELAB_KNOWLEDGE.company.impact.peopleImpacted}\n\nWe've conducted workshops and delivered services across ${FUTURELAB_KNOWLEDGE.company.impact.regions}.\n\nSee our work at https://futurelabstudios.com/our-work`
  }
  
  // Who started/founded the company
  if (lowerQuery.includes('started') || lowerQuery.includes('founded') || lowerQuery.includes('who started') || lowerQuery.includes('who founded') || 
      (lowerQuery.includes('who') && lowerQuery.includes('run'))) {
    const founderInfo = FUTURELAB_KNOWLEDGE.company.founders.map(f => 
      `${f.name} (${f.role}): ${f.bio}`
    ).join('\n\n')
    return `FutureLab Studios was founded in ${FUTURELAB_KNOWLEDGE.company.founded} by:\n\n${founderInfo}\n\nLearn more at https://futurelabstudios.com/about`
  }
  
  // What industries do they help
  if (lowerQuery.includes('industry') || lowerQuery.includes('industries') || (lowerQuery.includes('what') && lowerQuery.includes('industry'))) {
    return `FutureLab Studios works across multiple industries and sectors:\n\n• Corporate organizations\n• NGOs and non-profits\n• Educational institutions (schools, universities)\n• Government organizations\n• Startups and growing businesses\n• Community organizations\n\nWe've worked with organizations in sectors including management consulting, education, media, consumer goods, technology, and social impact.\n\nOur services are tailored to each organization's unique needs. Learn more at https://futurelabstudios.com/our-work`
  }
  
  // Search founders
  if (lowerQuery.includes('founder') || lowerQuery.includes('team') || lowerQuery.includes('kuntal') || lowerQuery.includes('shabbir') || lowerQuery.includes('haider')) {
    const founderInfo = FUTURELAB_KNOWLEDGE.company.founders.map(f => 
      `${f.name} (${f.role}): ${f.bio}`
    ).join('\n\n')
    return `Our co-founders:\n\n${founderInfo}\n\nLearn more at https://futurelabstudios.com/about`
  }
  
  // Search workshops
  if (lowerQuery.includes('workshop') || lowerQuery.includes('training') || lowerQuery.includes('essentials') || lowerQuery.includes('deep dive') || lowerQuery.includes('builder') || lowerQuery.includes('enablement') || 
      (lowerQuery.includes('what') && (lowerQuery.includes('training') || lowerQuery.includes('can i get'))) ||
      (lowerQuery.includes('training') && (lowerQuery.includes('site') || lowerQuery.includes('through')))) {
    const workshopInfo = FUTURELAB_KNOWLEDGE.offerings.workshops.programs.map(p => 
      `${p.name} - ${p.for}\n${p.duration}\nOutcome: ${p.outcome}\nTopics: ${p.topics.join(', ')}`
    ).join('\n\n')
    return `${FUTURELAB_KNOWLEDGE.offerings.workshops.description}\n\nOur programs:\n\n${workshopInfo}\n\nWe also offer free resources in our Knowledge Hub with tutorials, guides, and learning materials. Learn more at https://futurelabstudios.com/our-work`
  }
  
  // Search custom tools
  if (lowerQuery.includes('custom tool') || (lowerQuery.includes('tool') && !lowerQuery.includes('workshop')) || lowerQuery.includes('voice agent') || lowerQuery.includes('chatbot') || lowerQuery.includes('rag') || lowerQuery.includes('knowledge base')) {
    return `${FUTURELAB_KNOWLEDGE.offerings.customTools.description}\n\nWe build:\n${FUTURELAB_KNOWLEDGE.offerings.customTools.tools.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  // Search fractional CTO
  if (lowerQuery.includes('cto') || lowerQuery.includes('fractional') || (lowerQuery.includes('strategy') && !lowerQuery.includes('workshop')) || lowerQuery.includes('strategic') || lowerQuery.includes('advisory')) {
    const ctoInfo = FUTURELAB_KNOWLEDGE.offerings.fractionalCTO.services.map(s => 
      `\n${s.category}:\n${s.items.map((item, i) => `  ${i + 1}. ${item}`).join('\n')}`
    ).join('\n')
    return `${FUTURELAB_KNOWLEDGE.offerings.fractionalCTO.description}${ctoInfo}\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  // Search knowledge hub
  if (lowerQuery.includes('knowledge') || lowerQuery.includes('resource') || lowerQuery.includes('learn') || lowerQuery.includes('hub') || lowerQuery.includes('research') || lowerQuery.includes('article')) {
    return `${FUTURELAB_KNOWLEDGE.knowledgeHub.description}\n\nTopics covered:\n${FUTURELAB_KNOWLEDGE.knowledgeHub.topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nCategories: ${FUTURELAB_KNOWLEDGE.knowledgeHub.categories.join(', ')}\n\nExplore at https://futurelabstudios.com/knowledge-hub`
  }
  
  // Knowledge Hub Content Types
  if (lowerQuery.includes('beginner') || lowerQuery.includes('intro') || lowerQuery.includes('getting started') || lowerQuery.includes('basics')) {
    return `Our Knowledge Hub includes beginner-friendly AI tutorials and guides:\n\n• What is AI? - Essential knowledge for understanding artificial intelligence\n• What can AI do? - Real-world applications and capabilities\n• Best ways to talk to AI - Effective communication with AI systems\n• Fundamentals category - Core AI concepts explained simply\n\nPerfect for those just starting their AI journey. Explore at https://futurelabstudios.com/knowledge-hub`
  }
  
  if (lowerQuery.includes('intermediate') || lowerQuery.includes('next level')) {
    return `For intermediate learners, our Knowledge Hub offers:\n\n• Advanced prompt engineering techniques\n• Workflow automation guides\n• AI tool tutorials and comparisons\n• Industry-specific use cases\n• Practical implementation strategies\n\nExplore intermediate resources at https://futurelabstudios.com/knowledge-hub`
  }
  
  if (lowerQuery.includes('expert') || lowerQuery.includes('advanced') || lowerQuery.includes('deep') || lowerQuery.includes('master')) {
    return `Expert-level resources in our Knowledge Hub include:\n\n• Advanced AI research papers and studies\n• Complex prompt engineering patterns\n• AI architecture and system design\n• Advanced workflow automation\n• Cutting-edge AI trends and insights\n\nExplore expert resources at https://futurelabstudios.com/knowledge-hub`
  }
  
  if (lowerQuery.includes('prompt engineering') || lowerQuery.includes('prompts') || lowerQuery.includes('prompt library') || lowerQuery.includes('better prompts')) {
    return `Prompt Engineering resources in our Knowledge Hub:\n\n• Comprehensive prompt engineering guides\n• Prompt patterns and best practices\n• Chain-of-thought prompting techniques\n• Few-shot learning examples\n• Prompt libraries and repositories\n• Tips for effective AI communication\n\nLearn prompt engineering at https://futurelabstudios.com/knowledge-hub`
  }
  
  if (lowerQuery.includes('automation') || lowerQuery.includes('workflow automation') || lowerQuery.includes('streamline') || lowerQuery.includes('productivity')) {
    return `Workflow Automation resources:\n\n• Using AI to streamline work processes\n• Automation tool tutorials\n• Productivity AI utilities\n• Workflow automation consulting\n• Business process automation guides\n• Tools to shortcut repetitive tasks\n\nLearn about automation at https://futurelabstudios.com/knowledge-hub`
  }
  
  // Workshops & Training Topics
  if (lowerQuery.includes('readiness') || lowerQuery.includes('assessment') || lowerQuery.includes('evaluate') || lowerQuery.includes('maturity') || lowerQuery.includes('ai maturity')) {
    return `AI Readiness Assessment:\n\nWe help organizations evaluate their AI maturity level through comprehensive assessments. This includes:\n\n• Current AI capability evaluation\n• Team readiness analysis\n• Infrastructure assessment\n• Strategic gap identification\n• Roadmap development\n\nPart of our Fractional CTO and Workshop services. Learn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('team training') || lowerQuery.includes('team education') || lowerQuery.includes('upskilling') || lowerQuery.includes('team learning')) {
    return `Team AI Upskilling:\n\nOur AI Enablement Workshops are designed for team education:\n\n• AI Essentials - For all team members (3 sessions, 2 hours each)\n• AI Deep Dive - For specific teams like Marketing, Finance, Sales (4 sessions, 90 mins each)\n• AI Builders - For AI natives (hackathon-style sessions)\n\nWe build genuine confidence and practical skills. Learn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('industry') || lowerQuery.includes('sector') || (lowerQuery.includes('specific') && lowerQuery.includes('workshop'))) {
    return `Industry-Specific AI Workshops:\n\nWe offer tailored workshops for different sectors:\n\n• Corporate boardrooms\n• NGOs and non-profits\n• Educational institutions\n• Rural communities\n• Specific departments (Marketing, Finance, Sales, etc.)\n\nEach workshop is customized to your industry's unique needs and challenges. Learn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('use case') || lowerQuery.includes('use cases') || (lowerQuery.includes('applications') && lowerQuery.includes('real'))) {
    return `Practical AI Use Cases:\n\nWe showcase real-world applications of AI:\n\n• Cross-department use cases\n• Department-specific demos (Marketing, Finance, Sales)\n• Quick wins for immediate adoption\n• Custom builds for unique problems\n• Case studies from our client work\n\nSee examples at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('custom training') || lowerQuery.includes('custom program') || lowerQuery.includes('tailored training')) {
    return `Custom Training Programs:\n\nWe create tailored learning plans based on your organization's needs:\n\n• Custom workshop content\n• Flexible scheduling\n• Team-specific curriculum\n• Hands-on practice sessions\n• Ongoing support and mentorship\n\nContact us to discuss your custom training needs at https://futurelabstudios.com`
  }
  
  // Tools & Tech
  if (lowerQuery.includes('custom tool') || lowerQuery.includes('custom ai') || (lowerQuery.includes('built') && lowerQuery.includes('tool'))) {
    return `Custom AI-First Tools:\n\nWe build production-ready AI solutions tailored to your workflows:\n\n• AI Voice Agents - Intelligent voice-enabled assistants\n• Knowledge Chatbots - AI-powered chatbots with your knowledge base\n• RAG-indexed Tools - Retrieval-Augmented Generation systems\n• Learning Management Systems - AI-enhanced learning platforms\n• Sales Agents - Intelligent sales assistants\n• AI Coach for Teams - Team collaboration and productivity tools\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  // Business Enablement
  if (lowerQuery.includes('adoption strategy') || lowerQuery.includes('ai strategy') || lowerQuery.includes('implementation strategy')) {
    return `AI Adoption Strategy:\n\nWe help organizations move from experiment to implementation:\n\n• Comprehensive AI adoption roadmaps\n• Strategic planning and architecture\n• Phased implementation approach\n• Risk assessment and mitigation\n• Scalable growth planning\n\nPart of our Fractional CTO services. Learn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('organizational growth') || (lowerQuery.includes('growth') && lowerQuery.includes('ai')) || (lowerQuery.includes('scaling') && lowerQuery.includes('ai'))) {
    return `AI for Organizational Growth:\n\nWe help organizations scale with AI workflows:\n\n• Strategic technology leadership\n• Scalable AI infrastructure design\n• Growth planning and roadmaps\n• Team enablement and capability building\n• Technology transformation consulting\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('case study') || lowerQuery.includes('case studies') || lowerQuery.includes('impact') || lowerQuery.includes('success story') || lowerQuery.includes('client work')) {
    return `Case Studies & Impact Stories:\n\nWe've worked with organizations including:\n\n• Catalyst Management Services\n• India Alternatives\n• Kaivalya Education Foundation\n• Laqshya Media Group\n• Quantum Consumer Solutions\n• Access Development Services\n• IRMA, ISDM, Swasti\n\nSee examples of our work at https://futurelabstudios.com/our-work`
  }
  
  // Broader Themes
  if (lowerQuery.includes('trends') || lowerQuery.includes('insights') || lowerQuery.includes('thought leadership') || lowerQuery.includes('latest')) {
    return `AI Trends & Insights:\n\nStay updated with:\n\n• Latest AI developments and research\n• Industry trends and analysis\n• Thought leadership articles\n• AI Index reports\n• Conference proceedings\n\nExplore insights in our Knowledge Hub at https://futurelabstudios.com/knowledge-hub`
  }
  
  if (lowerQuery.includes('tool review') || lowerQuery.includes('comparison') || lowerQuery.includes('tools comparison') || lowerQuery.includes('framework')) {
    return `AI Tool Reviews & Comparisons:\n\nOur Knowledge Hub includes:\n\n• AI tool tutorials and walkthroughs\n• Tool comparisons and reviews\n• Framework evaluations\n• Best practices for tool selection\n• Vendor evaluation guidance\n\nExplore tool resources at https://futurelabstudios.com/knowledge-hub`
  }
  
  // Secondary Areas
  if (lowerQuery.includes('consulting') || lowerQuery.includes('consultant') || (lowerQuery.includes('advisory') && !lowerQuery.includes('fractional'))) {
    return `Technology Transformation Consulting:\n\nWe provide:\n\n• AI adoption consulting\n• Technology architecture guidance\n• Workflow automation consulting\n• Strategic technology leadership (Fractional CTO)\n• Vendor evaluation and technology selection\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('transformation') || lowerQuery.includes('digital transformation') || lowerQuery.includes('tech transformation')) {
    return `Technology Transformation:\n\nWe help organizations transform through AI:\n\n• Strategic technology roadmaps\n• Digital transformation planning\n• AI infrastructure design\n• Technology architecture evolution\n• Change management and adoption\n\nPart of our Fractional CTO services. Learn more at https://futurelabstudios.com/our-work`
  }
  
  if (lowerQuery.includes('development') || (lowerQuery.includes('building') && lowerQuery.includes('tool')) || (lowerQuery.includes('create') && lowerQuery.includes('tool'))) {
    return `AI Tools Development:\n\nWe build custom AI applications:\n\n• Production-ready AI solutions\n• Custom workflow automation tools\n• AI-powered applications\n• API integrations\n• End-to-end tool development\n\nSee our custom tools at https://futurelabstudios.com/our-work`
  }
  
  // Contact & Discovery
  if (lowerQuery.includes('book') || lowerQuery.includes('schedule') || lowerQuery.includes('discovery') || lowerQuery.includes('call') || lowerQuery.includes('discussion') || lowerQuery.includes('readiness discussion')) {
    return `Book a Discovery Call:\n\nSchedule an AI readiness discussion with us:\n\n• Assess your organization's AI maturity\n• Explore how AI can help your specific needs\n• Discuss workshops, tools, or strategic guidance\n• Get personalized recommendations\n\nContact us at contact@futurelabstudios.com or visit https://futurelabstudios.com to get started.`
  }
  
  if (lowerQuery.includes('contact') || lowerQuery.includes('get in touch') || lowerQuery.includes('reach out') || lowerQuery.includes('connect') || lowerQuery.includes('join')) {
    return `Get in Touch:\n\nConnect with FutureLab Studios:\n\n• Email: contact@futurelabstudios.com\n• Website: https://futurelabstudios.com\n• Join our open community on WhatsApp\n• Book a discovery call for AI readiness discussion\n\nWe're here to help you adopt AI with clarity, confidence, and real outcomes.`
  }
  
  // Search offerings
  if (lowerQuery.includes('offering') || lowerQuery.includes('service') || lowerQuery.includes('what do you do') || lowerQuery.includes('what can you help')) {
    return `FutureLab Studios offers three main services:\n\n1. AI Enablement Workshops - Hands-on AI literacy programs for teams\n2. Custom AI Tools - Production-ready AI solutions tailored to your workflows\n3. Fractional CTO as a Service - Strategic technology leadership on-demand\n\nLearn more at https://futurelabstudios.com/our-work`
  }
  
  return null
}

export function ChatWidget({ fullScreen = false, onClose }: ChatWidgetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'assistant', content: SMART_PROMPTS.greeting, timestamp: new Date() },
  ])
  const [input, setInput] = useState('')
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [state, setState] = useState<ConversationState>({ step: 'greeting', clarifyingAnswers: [] })
  const [isListening, setIsListening] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [isExpanded, setIsExpanded] = useState(fullScreen)
  const [voiceSupported, setVoiceSupported] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState<number>(0) // Microphone audio level (0-100)
  const [showLowAudioWarning, setShowLowAudioWarning] = useState(false) // Show warning only after 10s
  
  // Voice call mode states
  const [isInVoiceCall, setIsInVoiceCall] = useState(false)
  const [isAISpeaking, setIsAISpeaking] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [callStatus, setCallStatus] = useState<'idle' | 'connecting' | 'active' | 'ai-speaking' | 'listening'>('idle')
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const transcriptRef = useRef<string>('')
  const isListeningRef = useRef<boolean>(false) // Track listening state for callbacks
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const isProcessingRef = useRef(false) // Prevent duplicate message processing
  const noAudioStartTimeRef = useRef<number | null>(null) // Track when audio goes to 0
  const callTimerRef = useRef<NodeJS.Timeout | null>(null)
  const voiceCallRecognitionRef = useRef<any>(null)
  const isRecognitionActiveRef = useRef<boolean>(false) // Prevent duplicate recognition starts
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const isInVoiceCallRef = useRef<boolean>(false)
  const isMutedRef = useRef<boolean>(false)
  const isAISpeakingRef = useRef<boolean>(false)
  const wasInterruptedRef = useRef<boolean>(false) // Track if user interrupted AI

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Check voice support on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasWebSpeech = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
      const hasMediaRecorder = typeof MediaRecorder !== 'undefined'
      const hasUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
      
      console.log('Voice support check:', { hasWebSpeech, hasMediaRecorder, hasUserMedia })
      
      // Support if either Web Speech API or MediaRecorder is available
      setVoiceSupported(hasWebSpeech || (hasMediaRecorder && hasUserMedia))
    }
  }, [])

  // Try Web Speech API first
  const startWebSpeechRecognition = useCallback(() => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
    if (!SpeechRecognition) {
      return false
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true // Keep listening continuously
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        console.log('✅ Web Speech API started - speak now!')
        console.log('💡 Make sure to speak LOUDLY and CLEARLY into your microphone')
        console.log('💡 If you don\'t see "🗣️ ✅ SPEECH DETECTED!" appear, the browser isn\'t hearing you')
        setVoiceError(null)
        setVoiceTranscript('Ready - Speak now...')
      }

      recognition.onaudiostart = async () => {
        console.log('🔊 Audio capture started')
        
        // Also start audio level monitoring for visual feedback
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          const audioContext = new AudioContext()
          const source = audioContext.createMediaStreamSource(stream)
          const analyser = audioContext.createAnalyser()
          analyser.fftSize = 256
          source.connect(analyser)
          analyserRef.current = analyser
          
          const dataArray = new Uint8Array(analyser.frequencyBinCount)
          
          const checkLevel = () => {
            if (isListeningRef.current && analyserRef.current) {
              analyserRef.current.getByteFrequencyData(dataArray)
              const level = Math.max(...dataArray)
              const normalizedLevel = Math.min(100, (level / 255) * 100)
              setAudioLevel(normalizedLevel)
              
              if (normalizedLevel > 10) {
                console.log(`🔊 Audio level: ${normalizedLevel.toFixed(1)}% - microphone is picking up sound!`)
                // Reset warning timer when audio is detected
                noAudioStartTimeRef.current = null
                setShowLowAudioWarning(false)
              } else {
                // Track when audio goes to 0
                if (noAudioStartTimeRef.current === null) {
                  noAudioStartTimeRef.current = Date.now()
                }
                
                // Show warning only after 10 seconds of continuous no audio
                if (noAudioStartTimeRef.current && isListeningRef.current) {
                  const noAudioDuration = Date.now() - noAudioStartTimeRef.current
                  if (noAudioDuration > 10000) {
                    setShowLowAudioWarning(true)
                  }
                }
              }
              
              animationFrameRef.current = requestAnimationFrame(checkLevel)
            } else {
              if (stream) {
                stream.getTracks().forEach(track => track.stop())
              }
            }
          }
          
          checkLevel()
        } catch (e) {
          console.log('Could not start audio level monitoring:', e)
        }
      }

      recognition.onspeechstart = () => {
        console.log('🗣️ ✅ SPEECH DETECTED! The browser heard you speaking!')
        setVoiceTranscript('Listening... speak clearly')
      }

      recognition.onspeechend = () => {
        console.log('🤫 Speech ended - waiting for more...')
      }

      recognition.onaudioend = () => {
        console.log('🔇 Audio capture ended')
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
          animationFrameRef.current = null
        }
        setAudioLevel(0)
      }

      recognition.onresult = (event: any) => {
        console.log('📥 Got result event, results:', event.results.length, 'resultIndex:', event.resultIndex)
        let interimTranscript = ''
        let finalTranscript = ''
        
        // Process only new results (from resultIndex onwards) to prevent duplicates
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          const transcript = result[0].transcript
          const confidence = result[0].confidence
          
          console.log(`  Result ${i}: "${transcript}" (final: ${result.isFinal}, confidence: ${confidence?.toFixed(2) || 'N/A'})`)
          
          if (result.isFinal) {
            // Final result - add to accumulated transcript
            finalTranscript += transcript + ' '
            transcriptRef.current += transcript + ' '
          } else {
            // Interim result - show as live preview
            interimTranscript += transcript
          }
        }
        
        // Display accumulated final + current interim (only if different from current)
        const displayText = (transcriptRef.current + interimTranscript).trim()
        if (displayText !== voiceTranscript) {
          console.log('📝 Display transcript:', displayText)
          setVoiceTranscript(displayText)
        }
        
        // If we got a final result
        if (finalTranscript.trim()) {
          console.log('✅ Final transcript:', finalTranscript.trim())
          // Don't auto-send, let user click "Done Speaking" first
        }
      }

      recognition.onerror = (event: any) => {
        console.error('❌ Web Speech error:', event.error, event.message || '')
        if (event.error === 'not-allowed') {
          setVoiceError('Microphone access denied. Please allow microphone permissions.')
          isListeningRef.current = false
          setIsListening(false)
        } else if (event.error === 'no-speech') {
          // This is normal - just means silence. The recognition will auto-restart via onend
          console.log('🤫 No speech detected yet - make sure you speak loudly and clearly into your microphone')
          console.log('💡 Tip: Check Windows Sound Settings → Input → make sure microphone volume is at least 50%')
          // Don't show error for no-speech in continuous mode
        } else if (event.error === 'audio-capture') {
          setVoiceError('No microphone found. Please check your microphone.')
          isListeningRef.current = false
          setIsListening(false)
        } else if (event.error !== 'aborted') {
          setVoiceError(`Voice error: ${event.error}`)
        }
      }

      recognition.onend = () => {
        console.log('🔴 Web Speech ended, isListeningRef:', isListeningRef.current)
        // Auto-restart if still supposed to be listening (continuous mode)
        if (isListeningRef.current && recognitionRef.current === recognition) {
          // Small delay to avoid restart errors
          setTimeout(() => {
            if (isListeningRef.current && recognitionRef.current === recognition) {
              try {
                recognition.start()
                console.log('🔄 Auto-restarted recognition (continuous mode)')
              } catch (e: any) {
                // If restart fails, it's usually because recognition is already starting
                if (!e.message?.includes('already started')) {
                  console.log('Could not restart recognition:', e.message)
                }
              }
            }
          }, 300)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
      return true
    } catch (error) {
      console.error('Failed to start Web Speech API:', error)
      return false
    }
  }, [])

  // Fallback to MediaRecorder + AssemblyAI
  const startMediaRecording = useCallback(async () => {
    try {
      console.log('🎙️ Requesting microphone access...')
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000, // 16kHz is standard for speech recognition
          channelCount: 1, // Mono is fine for speech
        } 
      })
      streamRef.current = stream
      console.log('✅ Microphone access granted')

      // Log audio track info
      const audioTracks = stream.getAudioTracks()
      audioTracks.forEach((track, i) => {
        console.log(`🎤 Audio track ${i}: ${track.label} (${track.readyState})`)
        const settings = track.getSettings()
        console.log(`   Settings:`, settings)
      })

      // Check supported mime types
      const types = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ]
      let selectedType = ''
      for (const type of types) {
        if (MediaRecorder.isTypeSupported(type)) {
          selectedType = type
          console.log(`✅ Using mime type: ${type}`)
          break
        }
      }
      if (!selectedType) {
        selectedType = '' // Use browser default
        console.log('⚠️ No preferred type found, using default')
      }

      const options: MediaRecorderOptions = selectedType ? { mimeType: selectedType } : {}
      const mediaRecorder = new MediaRecorder(stream, options)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      console.log(`🎬 MediaRecorder created with mimeType: ${mediaRecorder.mimeType}`)

      // Set up audio level monitoring
      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      let maxLevel = 0
      const checkLevel = () => {
        if (isListeningRef.current) {
          analyser.getByteFrequencyData(dataArray)
          const level = Math.max(...dataArray)
          maxLevel = Math.max(maxLevel, level)
          if (level > 50) { // If we detect significant audio
            console.log(`🔊 Audio level detected: ${level} (max: ${maxLevel})`)
          }
          requestAnimationFrame(checkLevel)
        }
      }
      checkLevel()

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
          console.log(`📊 Audio chunk: ${event.data.size} bytes, max level: ${maxLevel}`)
        }
      }

      mediaRecorder.onerror = (event) => {
        console.error('❌ MediaRecorder error:', event)
        setVoiceError('Recording error. Please try again.')
        isListeningRef.current = false
        setIsListening(false)
      }

      mediaRecorder.start(500) // Collect data every 500ms
      setVoiceTranscript('🔴 Recording... Speak loudly and clearly, then click Done')
      console.log('✅ MediaRecorder started - speak now!')
      return true
    } catch (error: any) {
      console.error('❌ Failed to start MediaRecorder:', error)
      if (error.name === 'NotAllowedError') {
        setVoiceError('Microphone access denied. Please allow microphone permissions.')
      } else {
        setVoiceError('Failed to access microphone: ' + error.message)
      }
      return false
    }
  }, [])

  const startListening = useCallback(async (useMediaRecorder = false) => {
    if (isListening) return
    
    setVoiceError(null)
    setVoiceTranscript('')
    transcriptRef.current = ''
    setShowLowAudioWarning(false) // Reset warning
    noAudioStartTimeRef.current = null // Reset timer
    isListeningRef.current = true
    setIsListening(true)

    // Use Web Speech API (like the 11 Labs platform) - it's free and instant
    // Only fallback to MediaRecorder if Web Speech is not available
    const webSpeechStarted = startWebSpeechRecognition()
    
    if (!webSpeechStarted && useMediaRecorder) {
      console.log('Web Speech API not available, falling back to MediaRecorder + AssemblyAI')
      const mediaStarted = await startMediaRecording()
      if (!mediaStarted) {
        isListeningRef.current = false
        setIsListening(false)
        setVoiceError('Voice input not available. Please enable microphone permissions or use Chrome/Edge browser.')
      }
    } else if (!webSpeechStarted) {
      isListeningRef.current = false
      setIsListening(false)
      setVoiceError('Voice input not supported in this browser. Please use Chrome, Edge, or Safari.')
    }
  }, [isListening, startWebSpeechRecognition, startMediaRecording])

  const stopListeningAndProcess = useCallback(async () => {
    console.log('⏹️ Stopping listening...')
    isListeningRef.current = false
    
    // Stop Web Speech API
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
        recognitionRef.current = null
      } catch (e) {
        console.log('Error stopping recognition:', e)
      }
    }

    // Stop MediaRecorder and process with AssemblyAI
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      setIsProcessing(true)
      setVoiceTranscript('⏳ Processing audio with AssemblyAI...')
      
      mediaRecorderRef.current.onstop = async () => {
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop())
          streamRef.current = null
        }

        const totalSize = audioChunksRef.current.reduce((sum, chunk) => sum + chunk.size, 0)
        console.log(`📦 Total audio: ${audioChunksRef.current.length} chunks, ${totalSize} bytes`)

        if (audioChunksRef.current.length > 0 && totalSize > 1000) {
          try {
            // Use the mimeType from the recorder
            const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm'
            const extension = mimeType.includes('mp4') ? 'mp4' : mimeType.includes('ogg') ? 'ogg' : 'webm'
            const filename = `recording.${extension}`
            
            const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
            console.log(`📤 Sending to AssemblyAI: ${audioBlob.size} bytes, type: ${mimeType}, filename: ${filename}`)
            setVoiceTranscript('📤 Uploading to AssemblyAI...')

            const formData = new FormData()
            formData.append('audio', audioBlob, filename)

            const response = await fetch('/api/transcribe-stream', {
              method: 'POST',
              body: formData,
            })

            const data = await response.json()
            console.log('📥 AssemblyAI response:', data)

            if (!response.ok) {
              throw new Error(data.error || 'Transcription failed')
            }
            
            if (data.text && data.text.trim()) {
              console.log('✅ Transcription successful:', data.text)
              transcriptRef.current = data.text
              setInput(data.text)
              setVoiceError(null)
            } else {
              const duration = data.audio_duration ? `${Math.round(data.audio_duration)}s` : 'unknown'
              console.warn('⚠️ Empty transcription - audio duration:', duration)
              setVoiceError(`No speech detected (${duration} recorded). Try: 1) Speak louder 2) Record longer (3-5 seconds) 3) Check microphone volume`)
            }
          } catch (error: any) {
            console.error('❌ AssemblyAI error:', error)
            setVoiceError('Transcription failed: ' + (error.message || 'Unknown error'))
          }
        } else {
          setVoiceError('Recording too short. Please speak for at least 1-2 seconds.')
        }
        
        setIsProcessing(false)
        setVoiceTranscript('')
        audioChunksRef.current = []
      }

      mediaRecorderRef.current.stop()
    } else {
      // Web Speech API was used - transcript is already in transcriptRef
      if (transcriptRef.current.trim()) {
        const finalText = transcriptRef.current.trim()
        console.log('📝 Final voice transcript:', finalText)
        setInput(finalText)
        // Don't auto-send - let user review and click send button
      }
      setVoiceTranscript('')
      transcriptRef.current = '' // Reset for next time
    }

    setIsListening(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [])

  const cancelListening = useCallback(() => {
    console.log('❌ Canceling listening...')
    isListeningRef.current = false
    
    // Stop audio level monitoring
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    setAudioLevel(0)
    setShowLowAudioWarning(false) // Reset warning when stopping
    noAudioStartTimeRef.current = null // Reset timer
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
        recognitionRef.current = null
      } catch (e) {}
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    setIsListening(false)
    setIsProcessing(false)
    setVoiceTranscript('')
    setVoiceError(null)
    transcriptRef.current = ''
    audioChunksRef.current = []
  }, [])

  // ========== VOICE CALL MODE ==========
  
  // Start voice call - like the AI-VOICE-support-platform
  const startVoiceCall = useCallback(async () => {
    try {
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop()) // Just checking permission
      
      // Update both state and refs
      setIsInVoiceCall(true)
      isInVoiceCallRef.current = true
      setCallStatus('connecting')
      setCallDuration(0)
      setIsMuted(false)
      isMutedRef.current = false
      
      // Start call timer
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1)
      }, 1000)
      
      // Add greeting message and speak it
      const greetingText = "Hello! I'm your AI concierge for FutureLab Studios. How can I help you today?"
      
      const greetingMessage: ChatMessage = {
        id: `assistant-call-${Date.now()}`,
        role: 'assistant',
        content: greetingText,
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, greetingMessage])
      
      setCallStatus('ai-speaking')
      setIsAISpeaking(true)
      isAISpeakingRef.current = true
      
      // Speak the greeting, then start listening
      speakText(greetingText, () => {
        console.log('🔊 AI finished speaking greeting, starting to listen...')
        setIsAISpeaking(false)
        isAISpeakingRef.current = false
        setCallStatus('listening')
        // Use ref to check muted state
        if (!isMutedRef.current) {
          setTimeout(() => {
            startVoiceCallListening()
          }, 200) // Reduced delay
        }
      })
      
    } catch (error) {
      console.error('Error starting voice call:', error)
      setVoiceError('Microphone access required for voice call')
    }
  }, [])
  
  // Start listening in voice call mode
  const startVoiceCallListening = useCallback(() => {
    console.log('🎤 Starting voice call listening...', { 
      isMuted: isMutedRef.current, 
      isAISpeaking: isAISpeakingRef.current,
      isInVoiceCall: isInVoiceCallRef.current,
      isRecognitionActive: isRecognitionActiveRef.current
    })
    
    // Prevent duplicate starts - if recognition is already active, don't start another
    if (isRecognitionActiveRef.current) {
      console.log('⏳ Recognition already active, skipping duplicate start')
      return
    }
    
    // Use refs to check current state
    if (isMutedRef.current || isAISpeakingRef.current || !isInVoiceCallRef.current) {
      console.log('❌ Cannot start listening - conditions not met')
      return
    }
    
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
    if (!SpeechRecognition) {
      setVoiceError('Voice recognition not supported')
      return
    }
    
    // Stop any existing recognition first
    if (voiceCallRecognitionRef.current) {
      try {
        voiceCallRecognitionRef.current.onend = null
        voiceCallRecognitionRef.current.onerror = null
        voiceCallRecognitionRef.current.onresult = null
        voiceCallRecognitionRef.current.abort()
      } catch (e) {}
      voiceCallRecognitionRef.current = null
    }
    
    try {
      // Mark as active before starting
      isRecognitionActiveRef.current = true
      
      const recognition = new SpeechRecognition()
      recognition.continuous = false // Stop after each utterance
      recognition.interimResults = true
      recognition.lang = 'en-US'
      
      recognition.onstart = () => {
        console.log('✅ Voice call recognition started - speak now!')
        setCallStatus('listening')
        setVoiceTranscript('')
      }
      
      recognition.onresult = (event: any) => {
        let finalTranscript = ''
        let interimTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript
          } else {
            interimTranscript += transcript
          }
        }
        
        setVoiceTranscript(finalTranscript || interimTranscript)
        
        if (finalTranscript.trim()) {
          console.log('📝 Got final transcript:', finalTranscript.trim())
          // Reset interrupt flag when we get valid input (user is speaking after interrupt)
          wasInterruptedRef.current = false
          // User finished speaking - process the message
          processVoiceCallMessage(finalTranscript.trim())
        }
      }
      
      recognition.onerror = (event: any) => {
        console.log('Voice call recognition error:', event.error)
        // Mark as inactive on error
        isRecognitionActiveRef.current = false
        
        if (event.error === 'no-speech') {
          // Restart listening if no speech detected - use refs for current state
          console.log('🤫 No speech detected, will restart...')
          setTimeout(() => {
            if (isInVoiceCallRef.current && !isMutedRef.current && !isAISpeakingRef.current) {
              startVoiceCallListening()
            }
          }, 300)
        } else if (event.error === 'aborted') {
          // Aborted - only restart if conditions are right and not already restarting
          console.log('⚠️ Recognition aborted')
        }
      }
      
      recognition.onend = () => {
        console.log('🔴 Voice call recognition ended')
        // Mark as inactive
        isRecognitionActiveRef.current = false
        voiceCallRecognitionRef.current = null
        
        // Auto-restart if still in call and not muted and AI not speaking - use refs
        setTimeout(() => {
          if (isInVoiceCallRef.current && !isMutedRef.current && !isAISpeakingRef.current && !wasInterruptedRef.current) {
            console.log('🔄 Auto-restarting voice call listening...')
            startVoiceCallListening()
          } else {
            console.log('❌ Not restarting - conditions:', {
              inCall: isInVoiceCallRef.current,
              muted: isMutedRef.current,
              aiSpeaking: isAISpeakingRef.current,
              interrupted: wasInterruptedRef.current
            })
          }
        }, 200)
      }
      
      voiceCallRecognitionRef.current = recognition
      recognition.start()
    } catch (error) {
      console.error('Error starting voice call listening:', error)
      isRecognitionActiveRef.current = false
      // Try again after a delay
      setTimeout(() => {
        if (isInVoiceCallRef.current && !isMutedRef.current && !isAISpeakingRef.current) {
          startVoiceCallListening()
        }
      }, 1000)
    }
  }, [])
  
  // Process message in voice call mode
  const processVoiceCallMessage = useCallback(async (userText: string) => {
    console.log('🔄 Processing voice call message:', userText)
    
    // Reset interrupt flag when processing new input
    wasInterruptedRef.current = false
    
    // Stop current recognition
    isRecognitionActiveRef.current = false
    if (voiceCallRecognitionRef.current) {
      try {
        voiceCallRecognitionRef.current.onend = null
        voiceCallRecognitionRef.current.onerror = null
        voiceCallRecognitionRef.current.stop()
        voiceCallRecognitionRef.current = null
      } catch (e) {}
    }
    
    // Mark AI as speaking
    setIsAISpeaking(true)
    isAISpeakingRef.current = true
    setCallStatus('ai-speaking')
    
    // Add user message
    const userMessage: ChatMessage = {
      id: `user-call-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMessage])
    setVoiceTranscript('')
    
    // Get response from knowledge base or conversation logic
    const knowledgeResult = await searchKnowledge(userText)
    let responseText = ''
    
    // Try OpenAI first with knowledge context
    const openAIResponse = await getOpenAIResponse(
      userText,
      knowledgeResult,
      messages
    )
    
    if (openAIResponse) {
      // Clean up the response for voice (remove URLs and formatting)
      responseText = openAIResponse
        .replace(/https?:\/\/[^\s\n]+/g, '')
        .replace(/Learn more at\s*/g, '')
        .replace(/---/g, '')
        .replace(/\n+/g, ' ')
        .trim()
    } else if (knowledgeResult) {
      // Fallback to knowledge result
      responseText = knowledgeResult
        .replace(/https?:\/\/[^\s\n]+/g, '')
        .replace(/Learn more at\s*/g, '')
        .replace(/---/g, '')
        .replace(/\n+/g, ' ')
        .trim()
    } else {
      // Generic response
      responseText = "I'd be happy to help! FutureLab Studios offers AI Enablement Workshops, Custom AI Tools, and Fractional CTO Services. What would you like to know more about?"
    }
    
    // Limit response length for voice
    if (responseText.length > 500) {
      responseText = responseText.substring(0, 500) + '... Would you like me to continue?'
    }
    
    console.log('🔊 AI will speak:', responseText.substring(0, 100) + '...')
    
    // Add assistant message
    const assistantMessage: ChatMessage = {
      id: `assistant-call-${Date.now()}`,
      role: 'assistant',
      content: responseText,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, assistantMessage])
    
    // Reset interrupt flag before speaking
    wasInterruptedRef.current = false
    
    // Speak the response
    speakText(responseText, () => {
      console.log('🔊 AI finished speaking callback, wasInterrupted:', wasInterruptedRef.current)
      
      // Only restart listening if we weren't interrupted (interrupt handles its own restart)
      if (!wasInterruptedRef.current) {
        setIsAISpeaking(false)
        isAISpeakingRef.current = false
        setCallStatus('listening')
        
        // Start listening again after AI finishes speaking - use refs
        if (isInVoiceCallRef.current && !isMutedRef.current) {
          setTimeout(() => {
            console.log('🎤 Restarting listening after AI response...')
            startVoiceCallListening()
          }, 300) // Reduced delay
        }
      }
    })
  }, [startVoiceCallListening])
  
  // End voice call
  const endVoiceCall = useCallback(() => {
    console.log('📞 Ending voice call - stopping everything immediately...')
    
    // Mark as interrupted to prevent any callbacks from doing anything
    wasInterruptedRef.current = true
    isRecognitionActiveRef.current = false
    
    // Update refs FIRST to prevent any restarts
    isInVoiceCallRef.current = false
    isAISpeakingRef.current = false
    isMutedRef.current = false
    
    // IMMEDIATELY stop speech synthesis (AI stops talking)
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
      console.log('🔇 AI speech stopped')
    }
    
    // Stop recognition immediately
    if (voiceCallRecognitionRef.current) {
      try {
        voiceCallRecognitionRef.current.onend = null
        voiceCallRecognitionRef.current.onerror = null
        voiceCallRecognitionRef.current.onresult = null
        voiceCallRecognitionRef.current.abort() // Use abort for immediate stop
      } catch (e) {
        try {
          voiceCallRecognitionRef.current.stop()
        } catch (e2) {}
      }
      voiceCallRecognitionRef.current = null
      console.log('🎤 Recognition stopped')
    }
    
    // Stop timer
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current)
      callTimerRef.current = null
    }
    
    // Update all states
    setIsInVoiceCall(false)
    setIsAISpeaking(false)
    setIsMuted(false)
    setCallStatus('idle')
    setCallDuration(0)
    setVoiceTranscript('')
    
    // Add end message
    const endMessage: ChatMessage = {
      id: `system-${Date.now()}`,
      role: 'assistant',
      content: 'Voice call ended. Feel free to continue chatting via text!',
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, endMessage])
  }, [])
  
  // Toggle mute
  const toggleMute = useCallback(() => {
    const newMuted = !isMutedRef.current
    isMutedRef.current = newMuted
    setIsMuted(newMuted)
    
    if (newMuted) {
      // Mute - stop recognition
      console.log('🔇 Muting...')
      if (voiceCallRecognitionRef.current) {
        try {
          voiceCallRecognitionRef.current.stop()
        } catch (e) {}
      }
      setCallStatus('active')
    } else {
      // Unmute - restart listening if AI not speaking
      console.log('🔊 Unmuting...')
      if (!isAISpeakingRef.current) {
        setTimeout(() => startVoiceCallListening(), 300)
      }
    }
  }, [startVoiceCallListening])
  
  // Interrupt AI speaking
  const interruptAI = useCallback(() => {
    console.log('🛑 Interrupting AI...')
    
    // Cancel speech synthesis IMMEDIATELY - stop AI from talking
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
      console.log('🔇 Speech synthesis cancelled')
    }
    
    // Mark as not speaking IMMEDIATELY
    setIsAISpeaking(false)
    isAISpeakingRef.current = false
    setCallStatus('listening')
    
    // Stop any existing recognition IMMEDIATELY and reset the active flag
    isRecognitionActiveRef.current = false
    if (voiceCallRecognitionRef.current) {
      try {
        // Remove event handlers to prevent onend from interfering
        voiceCallRecognitionRef.current.onend = null
        voiceCallRecognitionRef.current.onerror = null
        voiceCallRecognitionRef.current.onresult = null
        voiceCallRecognitionRef.current.abort() // Use abort for immediate stop
        console.log('🛑 Aborted recognition on interrupt')
      } catch (e) {
        console.log('Error aborting recognition:', e)
      }
      voiceCallRecognitionRef.current = null
    }
    
    // Reset interrupt flag so listening can start
    wasInterruptedRef.current = false
    
    // Start listening after a proper delay for browser to clean up
    if (!isMutedRef.current && isInVoiceCallRef.current) {
      // Give browser time to clean up before starting new recognition
      setTimeout(() => {
        console.log('🎤 Starting to listen after interrupt...')
        if (isInVoiceCallRef.current && !isMutedRef.current && !isAISpeakingRef.current) {
          startVoiceCallListening()
        } else {
          console.log('❌ Cannot start listening - conditions not met')
        }
      }, 300)
    } else {
      console.log('❌ Cannot start listening - muted or not in call')
    }
  }, [startVoiceCallListening])
  
  // Format call duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  
  // ========== END VOICE CALL MODE ==========

  const handleSend = async () => {
    const messageToSend = input.trim()
    if (!messageToSend || isProcessingRef.current) return

    // Prevent duplicate processing
    isProcessingRef.current = true

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Unique ID
      role: 'user',
      content: messageToSend,
      timestamp: new Date(),
    }

    // Check if this exact message was just sent recently (prevent duplicates)
    setMessages(prev => {
      // Check last 3 messages to prevent duplicates
      const recentMessages = prev.slice(-3)
      const isDuplicate = recentMessages.some(
        msg => msg.content === messageToSend && msg.role === 'user' && 
        Date.now() - msg.timestamp.getTime() < 2000 // Within last 2 seconds
      )
      
      if (isDuplicate) {
        console.log('⚠️ Duplicate message prevented:', messageToSend)
        return prev // Don't add duplicate
      }
      return [...prev, userMessage]
    })

    setInput('')
    setVoiceTranscript('')
    
    if (isListening) {
      cancelListening()
    }

    inputRef.current?.focus()
    
    try {
      await processConversation(messageToSend)
    } finally {
      // Reset after a delay to prevent rapid duplicates
      setTimeout(() => {
        isProcessingRef.current = false
      }, 1000)
    }
  }

  // Helper function to get OpenAI response
  const getOpenAIResponse = async (userInput: string, knowledgeContext: string | null, conversationHistory: ChatMessage[]): Promise<string> => {
    setIsTyping(true)
    try {
      // Build messages array from conversation history (last 10 messages for context)
      const recentMessages = conversationHistory.slice(-10).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }))

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            ...recentMessages,
            { role: 'user', content: userInput },
          ],
          knowledgeContext,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setIsTyping(false)
        return data.response || ''
      }
    } catch (error) {
      console.error('Error calling OpenAI API:', error)
    }
    setIsTyping(false)
    return ''
  }

  const processConversation = async (userInput: string) => {
    let newState = { ...state }
    let assistantResponse = ''
    
    // Check if user is asking about FutureLab Studios (before step logic)
    const knowledgeResult = await searchKnowledge(userInput)
    const lowerInput = userInput.toLowerCase()
    
    // Skip knowledge search for generic greetings
    const genericGreetings = ['hi', 'hey', 'hello', 'hi there', 'hey there', 'hello there', 'hii', 'heyy', 'sup', 'yo']
    const isGenericGreeting = genericGreetings.includes(lowerInput.trim())
    
    // Detect general help requests
    const isGeneralHelp = !isGenericGreeting && (lowerInput.includes('help') || lowerInput.includes('can you') || 
                          lowerInput.includes('what can') || lowerInput.includes('tell me') ||
                          lowerInput.includes('explain') || lowerInput.includes('how can') ||
                          lowerInput.includes('i need') || lowerInput.includes('looking for'))
    
    // Always show knowledge result for pricing questions
    const isPricingQuestion = lowerInput.includes('paid') || lowerInput.includes('free') || 
                              lowerInput.includes('price') || lowerInput.includes('cost') || 
                              lowerInput.includes('pricing') || lowerInput.includes('fee') || 
                              lowerInput.includes('charge') || lowerInput.includes('how much')
    
    // Handle generic greetings naturally
    if (isGenericGreeting) {
      assistantResponse = "Hello! I'm here to help you learn about FutureLab Studios. What would you like to know? You can ask about our services, workshops, custom AI tools, pricing, or anything else about FutureLab."
      setState(newState)
      
      setTimeout(() => {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          role: 'assistant',
          content: assistantResponse,
          timestamp: new Date(),
        }
        
        setMessages(prev => {
          const recentMessages = prev.slice(-3)
          const isDuplicate = recentMessages.some(
            msg => msg.content === assistantResponse && msg.role === 'assistant' && 
            Date.now() - msg.timestamp.getTime() < 2000
          )
          if (isDuplicate) return prev
          return [...prev, assistantMessage]
        })
      }, 400)
      return
    }
    
    // If user is asking a question or for help, use OpenAI with knowledge context
    // Always provide FutureLab context, even if no specific knowledge match
    if (isGeneralHelp || knowledgeResult) {
      // Build default FutureLab context if no specific knowledge found
      const defaultContext = `FutureLab Studios is an AI enablement company that helps organizations adopt AI through:
- AI Enablement Workshops: Hands-on AI literacy programs for teams and communities
- Custom AI Tools: Production-ready AI solutions tailored to workflows
- Fractional CTO Services: Strategic technology leadership on-demand
- Knowledge Hub: Free AI resources, tutorials, and learning materials

Company tagline: "Enabling Abundance"
Founded: 2024
Headquarters: Gurugram, India
Impact: 150+ workshops, 60+ organizations, 40K+ community members, 150K+ people impacted`
      
      const contextToUse = knowledgeResult || defaultContext
      
      // Get OpenAI response with knowledge context
      const openAIResponse = await getOpenAIResponse(
        userInput,
        contextToUse,
        messages
      )
      
      if (openAIResponse) {
        assistantResponse = openAIResponse
      } else {
        // Fallback to knowledge result or default response
        if (knowledgeResult) {
          const followUp = isPricingQuestion ? '' : "\n\nWhat else would you like to know?"
          assistantResponse = knowledgeResult + followUp
        } else if (isGeneralHelp) {
          assistantResponse = `I'd be happy to help! FutureLab Studios offers three main services:\n\n1. AI Enablement Workshops - Hands-on AI literacy programs for teams and communities\n2. Custom AI Tools - Production-ready AI solutions tailored to your workflows\n3. Fractional CTO Services - Strategic technology leadership on-demand\n\nWe also have a free Knowledge Hub with AI resources, tutorials, and learning materials.\n\nWhat would you like to know more about? You can ask about our services, pricing, workshops, tools, or anything else about FutureLab Studios.`
        }
      }
      
      setState(newState)
      
      setTimeout(() => {
        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          role: 'assistant',
          content: assistantResponse,
          timestamp: new Date(),
        }
        
        setMessages(prev => {
          const recentMessages = prev.slice(-3)
          const isDuplicate = recentMessages.some(
            msg => msg.content === assistantResponse && msg.role === 'assistant' && 
            Date.now() - msg.timestamp.getTime() < 2000
          )
          if (isDuplicate) return prev
          return [...prev, assistantMessage]
        })
      }, 400)
      return
    }

    switch (newState.step) {
      case 'greeting':
        const orgTypes: OrganizationType[] = ['Company', 'NGO', 'School', 'Individual']
        const offerings: Offering[] = ['Workshop', 'Tool', 'Strategy']
        
        const detectedOffering = offerings.find(off => 
          userInput.toLowerCase().includes(off.toLowerCase()) ||
          (off === 'Workshop' && (userInput.toLowerCase().includes('workshop') || userInput.toLowerCase().includes('training'))) ||
          (off === 'Tool' && (userInput.toLowerCase().includes('tool') || userInput.toLowerCase().includes('build') || userInput.toLowerCase().includes('custom'))) ||
          (off === 'Strategy' && (userInput.toLowerCase().includes('strategy') || userInput.toLowerCase().includes('advisory') || userInput.toLowerCase().includes('cto') || userInput.toLowerCase().includes('fractional')))
        )
        
        const detectedOrg = orgTypes.find(org => 
          userInput.toLowerCase().includes(org.toLowerCase()) ||
          (org === 'Company' && (userInput.toLowerCase().includes('company') || userInput.toLowerCase().includes('business') || userInput.toLowerCase().includes('corporate') || userInput.toLowerCase().includes('startup'))) ||
          (org === 'NGO' && (userInput.toLowerCase().includes('ngo') || userInput.toLowerCase().includes('nonprofit') || userInput.toLowerCase().includes('non-profit') || userInput.toLowerCase().includes('charity'))) ||
          (org === 'School' && (userInput.toLowerCase().includes('school') || userInput.toLowerCase().includes('education') || userInput.toLowerCase().includes('university') || userInput.toLowerCase().includes('college'))) ||
          (org === 'Individual' && (userInput.toLowerCase().includes('individual') || userInput.toLowerCase().includes('personal') || userInput.toLowerCase().includes('myself') || userInput.toLowerCase().includes('i am')))
        )

        // Only move to qualification if user explicitly mentions organization or offering
        // Otherwise, stay in greeting and provide helpful information
        if (detectedOffering && detectedOrg) {
          newState.organizationType = detectedOrg
          newState.offering = detectedOffering
          newState.step = 'clarifying'
          newState.currentClarifyingQuestion = 0
          const questions = CLARIFYING_QUESTIONS[detectedOffering][detectedOrg] || []
          
          // Add contextual info about offerings
          let offeringInfo = ''
          if (detectedOffering === 'Workshop') {
            const programs = FUTURELAB_KNOWLEDGE.offerings.workshops.programs.map(p => 
              `• ${p.name} (${p.for}) - ${p.duration}`
            ).join('\n')
            offeringInfo = `\n\nOur AI Enablement Workshops include:\n${programs}\n\n`
          } else if (detectedOffering === 'Tool') {
            const tools = FUTURELAB_KNOWLEDGE.offerings.customTools.tools.slice(0, 3).map((t, i) => 
              `• ${t.split(' - ')[0]}`
            ).join('\n')
            offeringInfo = `\n\nWe build production-ready custom AI tools like:\n${tools}\n\n`
          } else if (detectedOffering === 'Strategy') {
            offeringInfo = `\n\nOur Fractional CTO service includes:\n• Strategy & Planning (AI roadmaps, architecture)\n• Team & Operations (mentorship, vendor evaluation)\n• Risk & Growth (security guidance, scalability planning)\n\n`
          }
          
          assistantResponse = `Great! You're from a ${detectedOrg} interested in ${detectedOffering === 'Tool' ? 'Custom AI Tools' : detectedOffering === 'Strategy' ? 'Fractional CTO services' : 'AI Workshops'}.${offeringInfo}${questions[0] || "Can you tell me more about your primary goal?"}`
        } else if (detectedOrg) {
          newState.organizationType = detectedOrg
          newState.step = 'offering'
          assistantResponse = `Thanks! I understand you're from a ${detectedOrg}. Are you here to explore workshops, custom AI tools, or fractional CTO services?`
        } else if (detectedOffering) {
          newState.offering = detectedOffering
          newState.step = 'organization'
          assistantResponse = `Interested in ${detectedOffering === 'Tool' ? 'Custom Tools' : detectedOffering === 'Strategy' ? 'Strategic Advisory' : 'Workshops'} - great choice! ${SMART_PROMPTS.askOrganization}`
        } else {
          // Don't immediately ask for organization type - provide helpful info first
          assistantResponse = `I'd be happy to help! FutureLab Studios offers three main services:\n\n1. AI Enablement Workshops - Hands-on AI literacy programs for teams and communities\n2. Custom AI Tools - Production-ready AI solutions tailored to your workflows\n3. Fractional CTO Services - Strategic technology leadership on-demand\n\nWe also have a free Knowledge Hub with AI resources and tutorials.\n\nWhat would you like to know more about? You can ask about our services, pricing, workshops, tools, or tell me about your organization and what you're looking for.`
          // Stay in greeting state - don't force organization question
        }
        break

      case 'organization':
        const orgTypesCheck: OrganizationType[] = ['Company', 'NGO', 'School', 'Individual']
        const detectedOrgType = orgTypesCheck.find(org => 
          userInput.toLowerCase().includes(org.toLowerCase()) ||
          (org === 'Company' && (userInput.toLowerCase().includes('company') || userInput.toLowerCase().includes('business') || userInput.toLowerCase().includes('corporate') || userInput.toLowerCase().includes('startup'))) ||
          (org === 'NGO' && (userInput.toLowerCase().includes('ngo') || userInput.toLowerCase().includes('nonprofit') || userInput.toLowerCase().includes('non-profit') || userInput.toLowerCase().includes('charity'))) ||
          (org === 'School' && (userInput.toLowerCase().includes('school') || userInput.toLowerCase().includes('education') || userInput.toLowerCase().includes('university') || userInput.toLowerCase().includes('college'))) ||
          (org === 'Individual' && (userInput.toLowerCase().includes('individual') || userInput.toLowerCase().includes('personal') || userInput.toLowerCase().includes('myself') || userInput.toLowerCase().includes('i am') || userInput.toLowerCase().includes('just me')))
        )

        if (detectedOrgType) {
          newState.organizationType = detectedOrgType
          if (newState.offering) {
            newState.step = 'clarifying'
            newState.currentClarifyingQuestion = 0
            const questions = CLARIFYING_QUESTIONS[newState.offering][detectedOrgType] || []
            assistantResponse = questions[0] || SMART_PROMPTS.askGoal
          } else {
            newState.step = 'offering'
            assistantResponse = `Thanks! Are you here to explore workshops, custom AI tools, or fractional CTO services?`
          }
        } else {
          assistantResponse = "I didn't quite catch that. Are you from a Company, NGO, School, or are you an Individual?"
        }
        break

      case 'offering':
        const offeringsCheck: Offering[] = ['Workshop', 'Tool', 'Strategy']
        const detectedOff = offeringsCheck.find(off => 
          userInput.toLowerCase().includes(off.toLowerCase()) ||
          (off === 'Workshop' && (userInput.toLowerCase().includes('workshop') || userInput.toLowerCase().includes('training'))) ||
          (off === 'Tool' && (userInput.toLowerCase().includes('tool') || userInput.toLowerCase().includes('build') || userInput.toLowerCase().includes('custom'))) ||
          (off === 'Strategy' && (userInput.toLowerCase().includes('strategy') || userInput.toLowerCase().includes('advisory') || userInput.toLowerCase().includes('cto') || userInput.toLowerCase().includes('fractional')))
        )

        if (detectedOff) {
          newState.offering = detectedOff
          newState.step = 'clarifying'
          newState.currentClarifyingQuestion = 0
          const questions = CLARIFYING_QUESTIONS[detectedOff][newState.organizationType!] || []
          assistantResponse = questions.length > 0 ? questions[0] : SMART_PROMPTS.askGoal
        } else {
          assistantResponse = "Could you clarify? Are you interested in Workshops, Custom AI Tools, or Fractional CTO/Strategic Advisory services?"
        }
        break

      case 'clarifying':
        newState.clarifyingAnswers.push(userInput)
        const questions = CLARIFYING_QUESTIONS[newState.offering!][newState.organizationType!] || []
        const currentIndex = newState.currentClarifyingQuestion || 0

        if (currentIndex < questions.length - 1) {
          newState.currentClarifyingQuestion = currentIndex + 1
          assistantResponse = questions[currentIndex + 1]
        } else {
          newState.step = 'summary'
          const summary = generateSummary(newState)
          newState.summary = summary
          assistantResponse = `Based on our conversation, here's what I understand:\n\n${summary}\n\nDoes this sound accurate? Would you like to connect with our team to discuss next steps?`
        }
        break

      case 'summary':
        if (userInput.toLowerCase().includes('yes') || userInput.toLowerCase().includes('correct') || userInput.toLowerCase().includes('accurate') || userInput.toLowerCase().includes('connect') || userInput.toLowerCase().includes('sure') || userInput.toLowerCase().includes('sounds good')) {
          newState.step = 'lead_collection'
          assistantResponse = "Great! To connect you with the right person, could you share your name and email address?"
        } else {
          assistantResponse = "I'd be happy to help clarify. What would you like to adjust?"
        }
        break

      case 'lead_collection':
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/
        const emailMatch = userInput.match(emailRegex)
        
        if (emailMatch && !newState.leadData?.email) {
          newState.leadData = { ...newState.leadData, email: emailMatch[0] }
          const namePart = userInput.replace(emailRegex, '').replace(/[,\s]+/g, ' ').trim()
          if (namePart && namePart.length > 1) {
            newState.leadData.name = namePart
          }
        } else if (!newState.leadData?.name) {
          newState.leadData = { ...newState.leadData, name: userInput.trim() }
        }

        if (!newState.leadData?.email) {
          assistantResponse = "Thanks! And what's your email address?"
        } else if (!newState.leadData?.name) {
          assistantResponse = "And your name?"
        } else {
          newState.step = 'complete'
          try {
            const leadPayload = {
              organizationType: newState.organizationType,
              offering: newState.offering,
              clarifyingAnswers: newState.clarifyingAnswers,
              summary: newState.summary,
              ...newState.leadData,
            }
            console.log('Saving lead:', leadPayload)
            const response = await fetch('/api/leads', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(leadPayload),
            })
            
            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}))
              console.error('Failed to save lead:', response.status, errorData)
              throw new Error(`Failed to save lead: ${response.status}`)
            }
            
            const savedLead = await response.json()
            console.log('Lead saved successfully:', savedLead)
            assistantResponse = `Perfect, ${newState.leadData.name}! I've submitted your inquiry. Our team will reach out to ${newState.leadData.email} shortly. Is there anything else I can help you with?`
          } catch (error) {
            console.error('Error saving lead:', error)
            assistantResponse = "Thank you for the information. I've noted your interest, and our team will be in touch soon."
          }
        }
        break

      case 'complete':
        assistantResponse = "I'm here if you need anything else. Feel free to ask about our workshops, tools, or advisory services."
        break
    }

    setState(newState)

    // Hide typing indicator before adding message
    setIsTyping(false)

    // Prevent duplicate assistant messages
    setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Unique ID
        role: 'assistant',
        content: assistantResponse,
        timestamp: new Date(),
      }
      
      setMessages(prev => {
        // Check last 3 messages to prevent duplicates
        const recentMessages = prev.slice(-3)
        const isDuplicate = recentMessages.some(
          msg => msg.content === assistantResponse && msg.role === 'assistant' && 
          Date.now() - msg.timestamp.getTime() < 2000 // Within last 2 seconds
        )
        
        if (isDuplicate) {
          console.log('⚠️ Duplicate assistant message prevented:', assistantResponse.substring(0, 50))
          return prev
        }
        return [...prev, assistantMessage]
      })
    }, 400)
  }

  const generateSummary = (state: ConversationState): string => {
    const offeringNames: Record<string, string> = {
      Workshop: 'AI Workshops',
      Tool: 'Custom AI Tools',
      Strategy: 'Strategic Advisory / Fractional CTO',
    }
    
    const parts = [
      `• Organization: ${state.organizationType}`,
      `• Interest: ${offeringNames[state.offering!] || state.offering}`,
    ]
    if (state.clarifyingAnswers.length > 0) {
      state.clarifyingAnswers.forEach((answer) => {
        parts.push(`• ${answer}`)
      })
    }
    return parts.join('\n')
  }

  return (
    <>
      {/* Blurred backdrop overlay for fullScreen/expanded modes */}
      {(fullScreen || isExpanded) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-white/60 backdrop-blur-md"
        />
      )}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        className={cn(
          "flex flex-col overflow-hidden",
          "bg-gradient-to-b from-white to-slate-50/95",
          "border border-slate-200/60",
          "rounded-2xl",
          "shadow-[0_8px_40px_-12px_rgba(0,0,0,0.15)]",
          fullScreen ? "fixed inset-y-4 md:inset-y-9 inset-x-3 md:inset-x-[42px] z-50" : isExpanded ? "fixed inset-4 z-50" : "h-[520px]",
          !fullScreen && !isExpanded && "relative w-full"
        )}
      >
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between bg-white/80 backdrop-blur-sm border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
              <span className="text-white text-xs font-semibold">FL</span>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
          <div>
            <div className="font-semibold text-[13px] text-slate-800 tracking-tight">FutureLab AI</div>
            <div className="text-[11px] text-slate-500 font-medium">Online • Ready to help</div>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          {!fullScreen && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-all duration-200 text-slate-400 hover:text-slate-600"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-100 rounded-lg transition-all duration-200 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 px-3 py-3 space-y-2.5 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2, delay: index === messages.length - 1 ? 0.05 : 0 }}
              className={cn(
                "text-[13px] leading-[1.5] whitespace-pre-wrap",
                message.role === 'assistant'
                  ? "max-w-[88%] bg-white border border-slate-100 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-slate-700 shadow-sm"
                  : "w-fit max-w-[80%] ml-auto bg-gradient-to-br from-slate-700 to-slate-800 rounded-2xl rounded-tr-md px-3.5 py-2.5 text-white shadow-md"
              )}
            >
              {message.content}
            </motion.div>
          ))}
          {/* Typing indicator */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="w-fit bg-white border border-slate-100 rounded-2xl rounded-tl-md px-2.5 py-2 text-slate-700 shadow-sm"
            >
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Voice Recording Panel */}
      <AnimatePresence>
        {(isListening || isProcessing) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-slate-100 bg-white/90 backdrop-blur-sm"
          >
            <div className="px-3 py-3">
              {/* Waveform and status */}
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="flex items-center gap-2">
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 text-slate-500 animate-spin" />
                  ) : (
                    <>
                      <div className="w-2 h-2 rounded-full animate-pulse bg-emerald-500" />
                      <VoiceWaveform isActive={isListening} />
                    </>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className={cn("text-[11px] font-medium", isProcessing ? "text-slate-500" : "text-slate-600")}>
                      {isProcessing ? 'Processing...' : 'Listening...'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {audioLevel > 0 ? `${audioLevel.toFixed(0)}%` : 'Ready'}
                    </span>
                  </div>
                  {/* Audio level bar */}
                  <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ 
                        width: `${audioLevel}%`,
                        backgroundColor: audioLevel > 30 ? '#10b981' : audioLevel > 10 ? '#f59e0b' : '#94a3b8'
                      }}
                      transition={{ duration: 0.1 }}
                    />
                  </div>
                  {showLowAudioWarning && audioLevel < 5 && isListening && (
                    <p className="text-[10px] mt-1 text-amber-600">
                      Check microphone settings
                    </p>
                  )}
                </div>
              </div>
              
              {/* Live transcript */}
              <div className="bg-slate-50 rounded-lg px-3 py-2 min-h-[36px] mb-2.5 border border-slate-100">
                {voiceTranscript ? (
                  <p className="text-[13px] text-slate-700">{voiceTranscript}</p>
                ) : (
                  <p className="text-[12px] italic text-slate-400">
                    {isProcessing ? 'Converting...' : 'Speak now...'}
                  </p>
                )}
              </div>

              {/* Error message */}
              {voiceError && (
                <div className="text-[11px] mb-2.5 px-1 text-red-500">
                  {voiceError}
                </div>
              )}
              
              {/* Action buttons */}
              {!isProcessing && (
                <div className="flex gap-2">
                  <button
                    onClick={cancelListening}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-all duration-200 text-[12px] text-slate-500 font-medium"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                  <button
                    onClick={stopListeningAndProcess}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-all duration-200 text-[12px] text-white font-medium shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Voice Call UI */}
      <AnimatePresence>
        {isInVoiceCall && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-slate-100 bg-gradient-to-b from-slate-50 to-white"
          >
            <div className="px-4 py-4">
              {/* Call status header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center",
                    isAISpeaking ? "bg-emerald-100" : callStatus === 'listening' ? "bg-blue-100" : "bg-slate-100"
                  )}>
                    {isAISpeaking ? (
                      <div className="flex items-end justify-center gap-[2px] h-4">
                        <div className="w-[3px] bg-emerald-500 rounded-full animate-pulse" style={{ height: '8px', animationDelay: '0ms' }} />
                        <div className="w-[3px] bg-emerald-500 rounded-full animate-pulse" style={{ height: '12px', animationDelay: '150ms' }} />
                        <div className="w-[3px] bg-emerald-500 rounded-full animate-pulse" style={{ height: '6px', animationDelay: '300ms' }} />
                        <div className="w-[3px] bg-emerald-500 rounded-full animate-pulse" style={{ height: '10px', animationDelay: '450ms' }} />
                      </div>
                    ) : callStatus === 'listening' ? (
                      <Mic className="w-5 h-5 text-blue-500" />
                    ) : (
                      <Phone className="w-5 h-5 text-slate-500" />
                    )}
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold text-slate-700">
                      {isAISpeaking ? 'AI Speaking...' : callStatus === 'listening' ? 'Listening...' : 'Voice Call Active'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formatDuration(callDuration)} • {isAISpeaking ? 'Tap anywhere to interrupt' : isMuted ? 'Muted' : 'Speak anytime'}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Live transcript */}
              {voiceTranscript && (
                <div className="bg-white rounded-lg px-3 py-2 mb-4 border border-slate-100 shadow-sm">
                  <p className="text-[12px] text-slate-400 mb-1">You're saying:</p>
                  <p className="text-[13px] text-slate-700">{voiceTranscript}</p>
                </div>
              )}
              
              {/* Interrupt hint when AI speaking */}
              {isAISpeaking && (
                <button
                  onClick={interruptAI}
                  className="w-full mb-4 py-2 text-[12px] text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Tap to interrupt and speak
                </button>
              )}
              
              {/* Call controls */}
              <div className="flex items-center justify-center gap-4">
                {/* Mute button */}
                <button
                  onClick={toggleMute}
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
                    isMuted 
                      ? "bg-amber-100 text-amber-600 hover:bg-amber-200" 
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                
                {/* End call button */}
                <button
                  onClick={endVoiceCall}
                  className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all duration-200 shadow-lg"
                  title="End call"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      {!isListening && !isProcessing && !isInVoiceCall && (
        <div className="px-3 py-2.5 bg-white/90 backdrop-blur-sm border-t border-slate-100">
          <div className="flex gap-1.5 items-center bg-slate-50/80 rounded-xl p-1.5 border border-slate-100">
            {/* Start Voice Call button */}
            <button
              onClick={startVoiceCall}
              disabled={!voiceSupported}
              className={cn(
                "p-2 rounded-lg transition-all duration-200 flex items-center justify-center group",
                !voiceSupported && "opacity-40 cursor-not-allowed",
                "hover:bg-emerald-50 text-slate-400 hover:text-emerald-600"
              )}
              title="Start voice call"
            >
              <img 
                src={waveIcon.src} 
                alt="Start voice call" 
                className="w-4 h-4 object-contain opacity-60 group-hover:opacity-100 transition-opacity"
              />
            </button>
            {/* Voice input button */}
            <button
              onClick={() => startListening(false)}
              disabled={!voiceSupported}
              className={cn(
                "p-2 rounded-lg transition-all duration-200",
                !voiceSupported && "opacity-40 cursor-not-allowed",
                "hover:bg-white text-slate-400 hover:text-slate-600"
              )}
              title="Voice input (single message)"
            >
              <Mic className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-slate-200 mx-0.5" />
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Ask anything..."
              className="flex-1 bg-transparent border-0 text-[13px] text-slate-700 placeholder:text-slate-400 focus-visible:ring-0 focus-visible:ring-offset-0 h-8 px-2"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim()}
              className={cn(
                "p-2 rounded-lg transition-all duration-200",
                input.trim() 
                  ? "bg-slate-800 text-white hover:bg-slate-700 shadow-sm" 
                  : "bg-slate-100 text-slate-300 cursor-not-allowed"
              )}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </motion.div>
    </>
  )
}
