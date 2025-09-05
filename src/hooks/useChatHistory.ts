import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { ChatSession, ChatMessage, MemorySummary } from '@/lib/supabase'
import { useAuth } from './useAuth'
import { toast } from 'sonner'

export const useChatHistory = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()

  // Load user's chat sessions
  const loadSessions = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })

      if (error) throw error
      setSessions(data || [])
    } catch (error) {
      console.error('Error loading sessions:', error)
      toast.error('සැසි ලෝඩ් කිරීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  // Create new chat session
  const createSession = async (title?: string) => {
    if (!user) return null

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: user.id,
          title: title || 'නව කතාබහ'
        })
        .select()
        .single()

      if (error) throw error

      setSessions(prev => [data, ...prev])
      setCurrentSession(data)
      setMessages([])
      return data
    } catch (error) {
      console.error('Error creating session:', error)
      toast.error('නව සැසියක් සෑදීමේදී දෝෂයක් ඇතිවිය')
      return null
    } finally {
      setLoading(false)
    }
  }

  // Load messages for a session
  const loadMessages = async (sessionId: string) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })

      if (error) throw error
      setMessages((data as ChatMessage[]) || [])
    } catch (error) {
      console.error('Error loading messages:', error)
      toast.error('පණිවිඩ ලෝඩ් කිරීමේදී දෝෂයක් ඇතිවිය')
    } finally {
      setLoading(false)
    }
  }

  // Switch to a session
  const switchToSession = async (session: ChatSession) => {
    setCurrentSession(session)
    await loadMessages(session.id)
  }

  // Save a message
  const saveMessage = async (
    sessionId: string,
    role: 'user' | 'assistant',
    content: string,
    messageType?: string,
    metadata?: any
  ) => {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          session_id: sessionId,
          role,
          content,
          message_type: messageType,
          metadata
        })
        .select()
        .single()

      if (error) throw error

      setMessages(prev => [...prev, data as ChatMessage])
      
      // Update session's updated_at timestamp
      await supabase
        .from('chat_sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', sessionId)

      return data
    } catch (error) {
      console.error('Error saving message:', error)
      toast.error('පණිවිඩය සුරැකීමේදී දෝෂයක් ඇතිවිය')
      return null
    }
  }

  // Update session title
  const updateSessionTitle = async (sessionId: string, title: string) => {
    try {
      const { error } = await supabase
        .from('chat_sessions')
        .update({ title })
        .eq('id', sessionId)

      if (error) throw error

      setSessions(prev =>
        prev.map(session =>
          session.id === sessionId ? { ...session, title } : session
        )
      )

      if (currentSession?.id === sessionId) {
        setCurrentSession(prev => prev ? { ...prev, title } : null)
      }

      toast.success('සැසි නම යාවත්කාලීන කරන ලදී')
    } catch (error) {
      console.error('Error updating session title:', error)
      toast.error('සැසි නම යාවත්කාලීන කිරීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  // Delete session
  const deleteSession = async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from('chat_sessions')
        .delete()
        .eq('id', sessionId)

      if (error) throw error

      setSessions(prev => prev.filter(session => session.id !== sessionId))
      
      if (currentSession?.id === sessionId) {
        setCurrentSession(null)
        setMessages([])
      }

      toast.success('සැසිය මකා දමන ලදී')
    } catch (error) {
      console.error('Error deleting session:', error)
      toast.error('සැසිය මකා දැමීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  // Get conversation summary for memory
  const getConversationSummary = async (sessionId: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase
        .from('memory_summaries')
        .select('summary_text')
        .eq('session_id', sessionId)
        .single()

      if (error && error.code !== 'PGRST116') throw error
      return data?.summary_text || null
    } catch (error) {
      console.error('Error getting conversation summary:', error)
      return null
    }
  }

  // Save conversation summary
  const saveConversationSummary = async (sessionId: string, summary: string, messageCount: number) => {
    try {
      const { error } = await supabase
        .from('memory_summaries')
        .upsert({
          session_id: sessionId,
          summary_text: summary,
          message_count: messageCount
        })

      if (error) throw error
    } catch (error) {
      console.error('Error saving conversation summary:', error)
    }
  }

  useEffect(() => {
    if (user) {
      loadSessions()
    } else {
      setSessions([])
      setCurrentSession(null)
      setMessages([])
    }
  }, [user])

  return {
    sessions,
    currentSession,
    messages,
    loading,
    createSession,
    switchToSession,
    saveMessage,
    updateSessionTitle,
    deleteSession,
    getConversationSummary,
    saveConversationSummary,
    setMessages
  }
}