import { NextRequest, NextResponse } from 'next/server'

interface WebsiteContent {
  url: string
  title: string
  description: string
  textContent: string[]
  headings: Array<{ level: number; text: string }>
  links: Array<{ url: string; text: string }>
  lists: string[][]
}

// Simple HTML text extractor using regex (no external dependencies)
function extractTextFromHTML(html: string): {
  title: string
  description: string
  textContent: string[]
  headings: Array<{ level: number; text: string }>
  links: Array<{ url: string; text: string }>
  lists: string[][]
} {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  const title = titleMatch ? titleMatch[1].trim() : ''
  
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i)
  const description = descMatch ? descMatch[1].trim() : ''
  
  // Extract headings
  const headings: Array<{ level: number; text: string }> = []
  const headingRegex = /<h([1-6])[^>]*>([^<]+)<\/h[1-6]>/gi
  let match
  while ((match = headingRegex.exec(html)) !== null) {
    const level = parseInt(match[1])
    const text = match[2].replace(/<[^>]+>/g, '').trim()
    if (text) headings.push({ level, text })
  }
  
  // Extract paragraphs
  const textContent: string[] = []
  const pRegex = /<p[^>]*>([^<]+(?:<[^>]+>[^<]+<\/[^>]+>)*[^<]*)<\/p>/gi
  while ((match = pRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, '').trim()
    if (text && text.length > 20) {
      textContent.push(text)
    }
  }
  
  // Extract list items
  const lists: string[][] = []
  const ulRegex = /<ul[^>]*>([\s\S]*?)<\/ul>/gi
  while ((match = ulRegex.exec(html)) !== null) {
    const listItems: string[] = []
    const liRegex = /<li[^>]*>([^<]+(?:<[^>]+>[^<]+<\/[^>]+>)*[^<]*)<\/li>/gi
    let liMatch
    while ((liMatch = liRegex.exec(match[1])) !== null) {
      const text = liMatch[1].replace(/<[^>]+>/g, '').trim()
      if (text) listItems.push(text)
    }
    if (listItems.length > 0) lists.push(listItems)
  }
  
  // Extract links
  const links: Array<{ url: string; text: string }> = []
  const linkRegex = /<a[^>]*href=["']([^"']+)["'][^>]*>([^<]+(?:<[^>]+>[^<]+<\/[^>]+>)*[^<]*)<\/a>/gi
  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1]
    const text = match[2].replace(/<[^>]+>/g, '').trim()
    if (text && href) {
      links.push({ url: href, text })
    }
  }
  
  return { title, description, textContent, headings, links, lists }
}

async function fetchWebsiteContent(url: string): Promise<WebsiteContent | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      next: { revalidate: 3600 } // Cache for 1 hour
    })

    if (!response.ok) {
      console.error(`Failed to fetch ${url}: ${response.status}`)
      return null
    }

    const html = await response.text()
    const extracted = extractTextFromHTML(html)
    
    // Convert relative URLs to absolute
    const absoluteLinks = extracted.links.map(link => ({
      url: link.url.startsWith('http') ? link.url : 
           link.url.startsWith('/') ? new URL(link.url, url).toString() : 
           new URL(link.url, url).toString(),
      text: link.text
    }))
    
    return {
      url,
      title: extracted.title,
      description: extracted.description,
      textContent: extracted.textContent.slice(0, 50),
      headings: extracted.headings,
      links: absoluteLinks.slice(0, 30),
      lists: extracted.lists
    }
  } catch (error) {
    console.error(`Error fetching ${url}:`, error)
    return null
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q') || ''
  const url = searchParams.get('url') || 'https://futurelabstudios.com'
  
  if (!query) {
    return NextResponse.json({ error: 'Query parameter required' }, { status: 400 })
  }
  
  // Skip search for generic greetings and very short queries
  const lowerQuery = query.toLowerCase().trim()
  const genericGreetings = ['hi', 'hey', 'hello', 'hi there', 'hey there', 'hello there', 'hii', 'heyy', 'sup', 'yo']
  if (genericGreetings.includes(lowerQuery) || lowerQuery.length < 3) {
    return NextResponse.json({ 
      url,
      title: '',
      results: [],
      allContent: null
    })
  }
  
  try {
    // Fetch content from the website
    const content = await fetchWebsiteContent(url)
    
    if (!content) {
      return NextResponse.json({ error: 'Failed to fetch website content' }, { status: 500 })
    }
    
    const lowerQuery = query.toLowerCase()
    const results: Array<{ type: string; content: string; relevance: number }> = []
    
    // Expand query with related keywords for better matching
    const queryWords = lowerQuery.split(/\s+/).filter(w => w.length > 2)
    const relatedTerms: string[] = []
    
    // Add related terms based on query intent
    if (lowerQuery.includes('best') || lowerQuery.includes('recommend') || lowerQuery.includes('which')) {
      relatedTerms.push('workshop', 'tool', 'cto', 'service', 'choose', 'suitable', 'fit')
    }
    if (lowerQuery.includes('goal') || lowerQuery.includes('mission') || lowerQuery.includes('purpose')) {
      relatedTerms.push('enabling abundance', 'adopt ai', 'helping organizations', 'clarity', 'confidence', 'outcomes')
    }
    if (lowerQuery.includes('service')) {
      relatedTerms.push('workshop', 'tool', 'cto', 'offering', 'training', 'custom')
    }
    
    const searchTerms = [...queryWords, ...relatedTerms, lowerQuery]
    
    // Search in title and description
    const titleDesc = `${content.title} ${content.description}`.toLowerCase()
    const titleMatch = searchTerms.some(term => titleDesc.includes(term))
    if (titleMatch) {
      results.push({
        type: 'title',
        content: `${content.title}\n${content.description}`,
        relevance: 10
      })
    }
    
    // Search in headings
    content.headings.forEach(heading => {
      const headingLower = heading.text.toLowerCase()
      const headingMatch = searchTerms.some(term => headingLower.includes(term))
      if (headingMatch) {
        results.push({
          type: 'heading',
          content: heading.text,
          relevance: 8
        })
      }
    })
    
    // Search in text content - check for any matching terms
    content.textContent.forEach(text => {
      const textLower = text.toLowerCase()
      const textMatch = searchTerms.some(term => textLower.includes(term))
      if (textMatch) {
        // Higher relevance if multiple terms match
        const matchCount = searchTerms.filter(term => textLower.includes(term)).length
        results.push({
          type: 'content',
          content: text,
          relevance: 5 + matchCount
        })
      }
    })
    
    // Search in lists
    content.lists.forEach(list => {
      const listText = list.join(' ').toLowerCase()
      const listMatch = searchTerms.some(term => listText.includes(term))
      if (listMatch) {
        const matchingItems = list.filter(item => {
          const itemLower = item.toLowerCase()
          return searchTerms.some(term => itemLower.includes(term))
        })
        if (matchingItems.length > 0) {
          results.push({
            type: 'list',
            content: matchingItems.slice(0, 5).join('\n• '),
            relevance: 3
          })
        }
      }
    })
    
    // Sort by relevance
    results.sort((a, b) => b.relevance - a.relevance)
    
    return NextResponse.json({
      url: content.url,
      title: content.title,
      results: results.slice(0, 5), // Return top 5 results
      allContent: content // Include all content for context
    })
  } catch (error: any) {
    console.error('Error in fetch-website API:', error)
    return NextResponse.json({ 
      error: error.message || 'Failed to fetch website content' 
    }, { status: 500 })
  }
}
