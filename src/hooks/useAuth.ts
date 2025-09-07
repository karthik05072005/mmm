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
        } else if (event === 'SIGNED_UP') {
          toast.success('ගිණුම සාර්ථකව සාදන ලදී!')
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const signInWithGoogle = async () => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      })

      if (error) {
        console.error('Google sign in error:', error)
        toast.error('Google ලොගින් අසාර්ථකයි: ' + error.message)
        throw error
      }
    } catch (error) {
      console.error('Error signing in with Google:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signInWithEmail = async (email: string, password: string) => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) {
        console.error('Email sign in error:', error)
        if (error.message.includes('Invalid login credentials')) {
          toast.error('ඊමේල් හෝ මුරපදය වැරදියි')
        } else {
          toast.error('ලොගින්වීමේදී දෝෂයක් ඇතිවිය: ' + error.message)
        }
        throw error
      }

      // Success toast is handled by auth state change
    } catch (error) {
      console.error('Error signing in with email:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signUpWithEmail = async (email: string, password: string, name?: string) => {
    try {
      setLoading(true)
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
        console.error('Email sign up error:', error)
        if (error.message.includes('User already registered')) {
          toast.error('මෙම ඊමේල් ලිපිනය දැනටමත් ලියාපදිංචි කර ඇත')
        } else {
          toast.error('ගිණුම් සෑදීමේදී දෝෂයක් ඇතිවිය: ' + error.message)
        }
        throw error
      }

      // Success toast is handled by auth state change
    } catch (error) {
      console.error('Error signing up:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signOut()
      if (error) {
        console.error('Sign out error:', error)
        toast.error('ලොග් අවුට් වීමේදී දෝෂයක් ඇතිවිය')
        throw error
      }
    } catch (error) {
      console.error('Error signing out:', error)
      throw error
    } finally {
      setLoading(false)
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