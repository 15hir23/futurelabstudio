'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Header } from '@/components/header'
import { ChatWidget } from '@/components/chat-widget'
import { Button } from '@/components/ui/button'

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <div className="fixed top-2 left-2 md:top-1 md:left-2 z-[60]">
        <Link href="/">
          <Button
            variant="ghost"
            size="icon"
            className="flex items-center justify-center w-10 h-10 md:w-9 md:h-9"
            style={{ color: '#52525b' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <ArrowLeft className="w-4 h-4 md:w-4 md:h-4" />
          </Button>
        </Link>
      </div>
      <ChatWidget fullScreen />
    </div>
  )
}
