'use client'

import { motion } from 'framer-motion'

interface VoiceWaveformProps {
  isActive: boolean
}

export function VoiceWaveform({ isActive }: VoiceWaveformProps) {
  const bars = [0, 1, 2, 3, 4]
  
  return (
    <div className="flex items-center justify-center gap-[2px] h-4">
      {bars.map((i) => (
        <motion.div
          key={i}
          className="w-[2px] rounded-full bg-slate-500"
          animate={isActive ? {
            height: ['4px', '14px', '8px', '12px', '6px'],
            backgroundColor: ['#64748b', '#10b981', '#64748b'],
          } : {
            height: '4px',
            backgroundColor: '#94a3b8',
          }}
          transition={{
            duration: 0.5 + (i * 0.04),
            repeat: Infinity,
            repeatType: 'reverse',
            delay: i * 0.06,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}
