'use client'

import Link from 'next/link'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { ChatWidget } from '@/components/chat-widget'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#f5f5f5' }}>
      <Header />
      
      <main className="flex-1">
        {/* Hero */}
        <section className="px-5 md:px-8 py-10 md:py-20 max-w-6xl mx-auto grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-[36px] md:text-[72px] font-bold leading-[1.1] md:leading-[72px] tracking-[-1px] md:tracking-[-1.8px] text-left" style={{ color: '#262626' }}>
              Your AI Concierge for <br />{' '}
              <span style={{ color: '#52525b', fontWeight: 300 }}>
                FutureLab Studios
              </span>
            </h1>
            <p className="mt-4 md:mt-6 text-[#52525b] max-w-lg text-base md:text-lg text-left" style={{ fontWeight: 300 }}>
              A conversational and voice-first assistant that helps visitors
              understand our workshops, tools, and advisory services — and
              guides them to the right next step.
            </p>
            <div className="mt-6 md:mt-8 flex flex-wrap gap-3 md:gap-4">
              <Link href="/demo">
                <Button 
                  size="lg" 
                  className="rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 text-white border-none hover:from-slate-600 hover:to-slate-700 transition-all duration-200"
                >
                  Try the Assistant
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="rounded-2xl"
                style={{ 
                  borderColor: '#d4d4d4',
                  color: '#52525b',
                  backgroundColor: 'transparent'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f5f5f5'
                  e.currentTarget.style.borderColor = '#a3a3a3'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.borderColor = '#d4d4d4'
                }}
              >
                See How It Works
              </Button>
            </div>
          </motion.div>

          {/* Chat Widget Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <ChatWidget />
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
