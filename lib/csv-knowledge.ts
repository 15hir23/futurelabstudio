import fs from 'fs'
import path from 'path'

export interface CSVData {
  url: string
  title: string
  description: string
  textContent: string[]
  links: Array<{ url: string; text: string }>
  grids: Array<Record<string, string>>
  lists: string[][]
}

// Parse the custom CSV format
function parseCSVFile(filePath: string): CSVData | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.split('\n')
    
    let url = ''
    let title = ''
    let description = ''
    const textContent: string[] = []
    const links: Array<{ url: string; text: string }> = []
    const grids: Array<Record<string, string>> = []
    const lists: string[][] = []
    
    let currentSection = ''
    let currentList: string[] = []
    let currentGrid: Record<string, string> = {}
    let gridHeaders: string[] = []
    let isInGrid = false
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      if (line.startsWith('===')) {
        currentSection = line.replace(/===/g, '').trim()
        isInGrid = false
        continue
      }
      
      if (currentSection === 'METADATA') {
        if (line.startsWith('URL,')) url = line.split(',')[1] || ''
        if (line.startsWith('Title,')) title = line.split(',').slice(1).join(',').replace(/^"/, '').replace(/"$/, '')
        if (line.startsWith('Description,')) description = line.split(',').slice(1).join(',').replace(/^"/, '').replace(/"$/, '')
      }
      
      if (currentSection === 'TEXT CONTENT') {
        if (line && !line.startsWith('Text') && line !== 'Text') {
          const text = line.replace(/^"/, '').replace(/"$/, '')
          if (text) textContent.push(text)
        }
      }
      
      if (currentSection === 'LINKS') {
        if (line && !line.startsWith('URL,') && line.includes(',')) {
          const parts = line.split(',')
          if (parts.length >= 2) {
            links.push({
              url: parts[0] || '',
              text: parts.slice(1).join(',').trim()
            })
          }
        }
      }
      
      if (currentSection === 'GRIDS') {
        if (line.startsWith('Grid')) {
          if (currentGrid && Object.keys(currentGrid).length > 0) {
            grids.push(currentGrid)
          }
          currentGrid = {}
          gridHeaders = []
          isInGrid = false
          continue
        }
        
        if (line.includes(',') && !isInGrid) {
          // First line is headers
          gridHeaders = line.split(',').map(h => h.trim())
          isInGrid = true
          continue
        }
        
        if (isInGrid && line.includes(',')) {
          const values = line.split(',').map(v => v.trim().replace(/^"/, '').replace(/"$/, ''))
          const row: Record<string, string> = {}
          gridHeaders.forEach((header, idx) => {
            if (values[idx]) row[header] = values[idx]
          })
          if (Object.keys(row).length > 0) {
            grids.push(row)
          }
        }
      }
      
      if (currentSection === 'LISTS') {
        if (line.startsWith('List')) {
          if (currentList.length > 0) {
            lists.push([...currentList])
          }
          currentList = []
          continue
        }
        if (line && !line.startsWith('Item') && line !== 'Item') {
          currentList.push(line)
        }
      }
    }
    
    // Add last list/grid
    if (currentList.length > 0) {
      lists.push(currentList)
    }
    if (currentGrid && Object.keys(currentGrid).length > 0) {
      grids.push(currentGrid)
    }
    
    return {
      url,
      title,
      description,
      textContent,
      links,
      grids,
      lists
    }
  } catch (error) {
    console.error(`Error parsing CSV ${filePath}:`, error)
    return null
  }
}

// Load all CSV files
export function loadCSVKnowledge(): CSVData[] {
  const csvsDir = path.join(process.cwd(), 'csvs')
  const files = fs.readdirSync(csvsDir).filter(f => f.endsWith('.csv'))
  
  const knowledge: CSVData[] = []
  
  for (const file of files) {
    const filePath = path.join(csvsDir, file)
    const data = parseCSVFile(filePath)
    if (data) {
      knowledge.push(data)
    }
  }
  
  return knowledge
}

// Search through CSV knowledge
export function searchCSVKnowledge(query: string, knowledge: CSVData[]): string | null {
  const lowerQuery = query.toLowerCase()
  const results: string[] = []
  
  for (const data of knowledge) {
    // Search in title
    if (data.title.toLowerCase().includes(lowerQuery)) {
      results.push(`📄 ${data.title}\n${data.description || ''}\n${data.url || ''}`)
    }
    
    // Search in text content
    const matchingText = data.textContent.filter(text => 
      text.toLowerCase().includes(lowerQuery)
    )
    if (matchingText.length > 0) {
      results.push(`📝 From ${data.title}:\n${matchingText.slice(0, 3).join('\n\n')}`)
    }
    
    // Search in grids
    const matchingGrids = data.grids.filter(grid => {
      const gridText = Object.values(grid).join(' ').toLowerCase()
      return gridText.includes(lowerQuery)
    })
    if (matchingGrids.length > 0) {
      const gridInfo = matchingGrids.slice(0, 2).map(grid => {
        const title = grid.title || grid.text || ''
        const desc = grid.description || ''
        const link = grid.link ? `\n🔗 ${grid.link}` : ''
        return `${title}${desc ? ': ' + desc : ''}${link}`
      }).join('\n\n')
      results.push(`📊 From ${data.title}:\n${gridInfo}`)
    }
    
    // Search in lists
    const matchingLists = data.lists.filter(list => {
      const listText = list.join(' ').toLowerCase()
      return listText.includes(lowerQuery)
    })
    if (matchingLists.length > 0) {
      results.push(`📋 From ${data.title}:\n${matchingLists[0].slice(0, 5).join('\n• ')}`)
    }
  }
  
  if (results.length > 0) {
    return results.slice(0, 2).join('\n\n---\n\n') + '\n\nLearn more at ' + (results[0].includes('futurelabstudios.com') ? results[0].match(/https?:\/\/[^\s]+/)?.[0] || 'https://futurelabstudios.com' : 'https://futurelabstudios.com')
  }
  
  return null
}
