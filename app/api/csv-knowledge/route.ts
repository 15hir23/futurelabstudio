import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

interface CSVData {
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
    let gridHeaders: string[] = []
    let isInGrid = false
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      if (line.startsWith('===')) {
        currentSection = line.replace(/===/g, '').trim()
        isInGrid = false
        if (currentList.length > 0) {
          lists.push([...currentList])
          currentList = []
        }
        continue
      }
      
      if (currentSection === 'METADATA') {
        if (line.startsWith('URL,')) url = line.split(',').slice(1).join(',').trim()
        if (line.startsWith('Title,')) {
          title = line.split(',').slice(1).join(',').replace(/^"/, '').replace(/"$/, '').trim()
        }
        if (line.startsWith('Description,')) {
          description = line.split(',').slice(1).join(',').replace(/^"/, '').replace(/"$/, '').trim()
        }
      }
      
      if (currentSection === 'TEXT CONTENT') {
        if (line && !line.startsWith('Text') && line !== 'Text' && line !== '') {
          let text = line
          if (text.startsWith('"') && text.endsWith('"')) {
            text = text.slice(1, -1)
          }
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
          isInGrid = false
          continue
        }
        
        if (line.includes(',') && !isInGrid) {
          // First line after Grid X is headers
          gridHeaders = line.split(',').map(h => h.trim())
          isInGrid = true
          continue
        }
        
        if (isInGrid && line.includes(',')) {
          const values = line.split(',').map(v => {
            let val = v.trim()
            if (val.startsWith('"') && val.endsWith('"')) {
              val = val.slice(1, -1)
            }
            return val
          })
          const row: Record<string, string> = {}
          gridHeaders.forEach((header, idx) => {
            if (values[idx] && header) row[header] = values[idx]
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
        if (line && !line.startsWith('Item') && line !== 'Item' && line !== '') {
          currentList.push(line)
        }
      }
    }
    
    // Add last list
    if (currentList.length > 0) {
      lists.push(currentList)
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

export async function GET() {
  try {
    const csvsDir = path.join(process.cwd(), 'csvs')
    
    if (!fs.existsSync(csvsDir)) {
      return NextResponse.json([])
    }
    
    const files = fs.readdirSync(csvsDir).filter(f => f.endsWith('.csv'))
    const knowledge: CSVData[] = []
    
    for (const file of files) {
      const filePath = path.join(csvsDir, file)
      const data = parseCSVFile(filePath)
      if (data) {
        knowledge.push(data)
      }
    }
    
    return NextResponse.json(knowledge)
  } catch (error: any) {
    console.error('Error loading CSV knowledge:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
