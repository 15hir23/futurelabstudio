'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { Lead } from '@/lib/leads'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchLeads()
  }, [])

  const fetchLeads = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('/api/leads')
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Failed to fetch leads: ${response.status}`)
      }
      const data = await response.json()
      setLeads(Array.isArray(data) ? data.reverse() : []) // Show newest first
      setLoading(false)
    } catch (error) {
      console.error('Error fetching leads:', error)
      setError(error instanceof Error ? error.message : 'Failed to load leads')
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      case 'contacted':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'qualified':
        return 'bg-green-500/20 text-green-400 border-green-500/30'
      default:
        return 'bg-neutral-500/20 text-neutral-400 border-neutral-500/30'
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold mb-2">Leads Dashboard</h1>
              <p className="text-neutral-400">
                View and manage collected leads from the AI concierge
              </p>
            </div>
            <Button
              onClick={fetchLeads}
              disabled={loading}
              size="sm"
              variant="outline"
              className="text-sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
          
          {error && (
            <div className="mb-4 p-4 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg">
              Error: {error}
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-neutral-400">Loading leads...</div>
          ) : leads.length === 0 ? (
            <div className="text-center py-12 text-neutral-400">
              No leads yet. Leads will appear here once users interact with the assistant.
            </div>
          ) : (
            <div className="space-y-4">
              {leads.map((lead, index) => (
                <motion.div
                  key={lead.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card border border-border rounded-2xl p-6"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">
                          {lead.name || 'Anonymous'}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(
                            lead.status
                          )}`}
                        >
                          {lead.status}
                        </span>
                      </div>
                      <div className="text-sm text-neutral-400">
                        {lead.email && (
                          <span className="mr-4">📧 {lead.email}</span>
                        )}
                        {lead.company && (
                          <span className="mr-4">🏢 {lead.company}</span>
                        )}
                        {lead.phone && <span>📱 {lead.phone}</span>}
                      </div>
                    </div>
                    <div className="text-xs text-neutral-500">
                      {new Date(lead.timestamp).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-4 text-sm">
                      {lead.organizationType && (
                        <div>
                          <span className="text-neutral-400">Organization:</span>{' '}
                          <span className="font-medium">{lead.organizationType}</span>
                        </div>
                      )}
                      {lead.offering && (
                        <div>
                          <span className="text-neutral-400">Interest:</span>{' '}
                          <span className="font-medium">{lead.offering}</span>
                        </div>
                      )}
                    </div>

                    {lead.clarifyingAnswers.length > 0 && (
                      <div className="text-sm">
                        <span className="text-neutral-400">Answers:</span>
                        <ul className="list-disc list-inside mt-1 space-y-1">
                          {lead.clarifyingAnswers.map((answer, i) => (
                            <li key={i} className="text-neutral-300">
                              {answer}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {lead.summary && (
                      <div className="text-sm bg-neutral-900/50 dark:bg-neutral-800/50 rounded-lg p-3">
                        <span className="text-neutral-400">Summary:</span>{' '}
                        <span className="text-neutral-200">{lead.summary}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
