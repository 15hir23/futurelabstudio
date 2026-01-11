'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import logoImg from './logo.png'

export function Header() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  
  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/demo', label: 'Demo' },
    { href: '/admin/leads', label: 'Admin' },
  ]
  
  return (
    <header className="flex items-center justify-between px-5 md:px-8 py-5 border-b border-gray-200" style={{ backgroundColor: '#f5f5f5' }}>
      <Link href="/" className="flex items-center gap-2 text-xl font-semibold tracking-wide" style={{ color: '#262626' }}>
        <Image src={logoImg} alt="FutureLab Studios Logo" width={32} height={32} className="rounded-sm" />
        futurelab <span className="font-light" style={{ color: '#52525b' }}>studios</span>
      </Link>
      
      {/* Desktop Navigation */}
      <nav className="hidden md:flex gap-8 text-sm">
        {navLinks.map((link) => {
          const isActive = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className="relative group transition-all duration-200"
              style={{ color: '#52525b' }}
            >
              <span className="relative z-10">{link.label}</span>
              {/* Underline effect */}
              <span
                className={cn(
                  "absolute bottom-0 left-0 right-0 h-[1.5px] bg-slate-800 transition-all duration-300 ease-out",
                  isActive 
                    ? "opacity-100 scale-x-100" 
                    : "opacity-0 scale-x-0 group-hover:opacity-100 group-hover:scale-x-100"
                )}
                style={{
                  transformOrigin: 'left',
                  width: 'calc(100% + 4px)',
                  marginLeft: '-2px'
                }}
              />
            </Link>
          )
        })}
      </nav>
      
      {/* Desktop Button */}
      <div className="hidden md:flex items-center gap-3">
        <Button 
          size="sm" 
          className="bg-gradient-to-br from-slate-700 to-slate-800 text-white border-none hover:from-slate-600 hover:to-slate-700 transition-all duration-200"
        >
          Get in Touch
        </Button>
      </div>
      
      {/* Mobile Hamburger Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
        aria-label="Toggle menu"
        style={{ color: '#52525b' }}
      >
        {isMobileMenuOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <Menu className="w-6 h-6" />
        )}
      </button>
      
      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
            />
            
            {/* Menu Panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="fixed top-0 right-0 h-full w-[280px] bg-white shadow-xl z-50 md:hidden"
              style={{ backgroundColor: '#f5f5f5' }}
            >
              <div className="flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-5 border-b border-gray-200">
                  <Link 
                    href="/" 
                    className="flex items-center gap-2 text-xl font-semibold tracking-wide" 
                    style={{ color: '#262626' }}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Image src={logoImg} alt="FutureLab Studios Logo" width={28} height={28} className="rounded-sm" />
                    futurelab <span className="font-light" style={{ color: '#52525b' }}>studios</span>
                  </Link>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                    style={{ color: '#52525b' }}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                {/* Navigation Links */}
                <nav className="flex-1 px-5 py-6 space-y-1">
                  {navLinks.map((link) => {
                    const isActive = pathname === link.href
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "block px-4 py-3 rounded-lg transition-all duration-200",
                          isActive 
                            ? "bg-slate-100 font-medium" 
                            : "hover:bg-slate-50"
                        )}
                        style={{ color: isActive ? '#262626' : '#52525b' }}
                      >
                        {link.label}
                      </Link>
                    )
                  })}
                </nav>
                
                {/* Mobile Button */}
                <div className="px-5 py-5 border-t border-gray-200">
                  <Button 
                    size="sm" 
                    className="w-full bg-gradient-to-br from-slate-700 to-slate-800 text-white border-none hover:from-slate-600 hover:to-slate-700 transition-all duration-200"
                  >
                    Get in Touch
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
