import { useState, useEffect } from 'react'
import { User } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'
import { toast } from 'sonner'

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user ?? null)
      setLoading(false)
    }

    getSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null)
        setLoading(false)

        if (event === 'SIGNED_IN') {
          toast.success('ඔබ සාර්ථකව ලොග් වී ඇත!')
        } else if (event === 'SIGNED_OUT') {
          toast.success('ඔබ ලොග් අවුට් වී ඇත!')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const signInWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      })

      if (error) {
        toast.error('ගූගල් ලොගින් අසාර්ථකයි')
        throw error
      }
    } catch (error) {
      console.error('Error signing in with Google:', error)
      toast.error('ලොගින්වීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        toast.error('ඊමේල් හෝ මුරපදය වැරදියි')
        throw error
      }

      toast.success('ඔබ සාර්ථකව ලොග් වී ඇත!')
    } catch (error) {
      console.error('Error signing in with email:', error)
      toast.error('ලොගින්වීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  const signUpWithEmail = async (email: string, password: string, name?: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name
          }
        }
      })

      if (error) {
        toast.error('ගිණුම් සෑදීමේදී දෝෂයක් ඇතිවිය')
        throw error
      }

      toast.success('ගිණුම සාර්ථකව සාදන ලදී! ඔබේ ඊමේලය පරීක්ෂා කරන්න.')
    } catch (error) {
      console.error('Error signing up:', error)
      toast.error('ගිණුම් සෑදීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (error) {
      console.error('Error signing out:', error)
      toast.error('ලොග් අවුට් වීමේදී දෝෂයක් ඇතිවිය')
    }
  }

  return {
    user,
    loading,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut
  }
}