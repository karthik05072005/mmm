import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  MessageSquare, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  X,
  User,
  LogOut,
  History
} from 'lucide-react'
import { ChatSession } from '@/lib/supabase'
import { useChatHistory } from '@/hooks/useChatHistory'
import { useAuth } from '@/hooks/useAuth'
import { format, isToday, isYesterday, subDays, isWithinInterval } from 'date-fns'
import { cn } from '@/lib/utils'

interface ChatSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export const ChatSidebar = ({ collapsed, onToggle }: ChatSidebarProps) => {
  const { user, signOut } = useAuth()
  const { 
    sessions, 
    currentSession, 
    createSession, 
    switchToSession, 
    updateSessionTitle, 
    deleteSession 
  } = useChatHistory()
  
  const [editingSession, setEditingSession] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')

  const handleNewChat = async () => {
    await createSession()
  }

  const handleEditStart = (session: ChatSession) => {
    setEditingSession(session.id)
    setEditTitle(session.title)
  }

  const handleEditSave = async (sessionId: string) => {
    if (editTitle.trim()) {
      await updateSessionTitle(sessionId, editTitle.trim())
    }
    setEditingSession(null)
    setEditTitle('')
  }

  const handleEditCancel = () => {
    setEditingSession(null)
    setEditTitle('')
  }

  const handleDelete = async (sessionId: string) => {
    if (confirm('මෙම කතාබහ මකා දැමීමට අවශ්‍යද?')) {
      await deleteSession(sessionId)
    }
  }

  const groupSessionsByDate = (sessions: ChatSession[]) => {
    const today: ChatSession[] = []
    const yesterday: ChatSession[] = []
    const last7Days: ChatSession[] = []
    const older: ChatSession[] = []

    sessions.forEach(session => {
      const date = new Date(session.created_at)
      
      if (isToday(date)) {
        today.push(session)
      } else if (isYesterday(date)) {
        yesterday.push(session)
      } else if (isWithinInterval(date, { start: subDays(new Date(), 7), end: new Date() })) {
        last7Days.push(session)
      } else {
        older.push(session)
      }
    })

    return { today, yesterday, last7Days, older }
  }

  const { today, yesterday, last7Days, older } = groupSessionsByDate(sessions)

  const SessionGroup = ({ 
    title, 
    sessions, 
    show 
  }: { 
    title: string
    sessions: ChatSession[]
    show: boolean 
  }) => {
    if (!sessions.length || !show) return null

    return (
      <div className="mb-4">
        <h3 className="text-xs font-medium text-muted-foreground mb-2 px-2">
          {title}
        </h3>
        <div className="space-y-1">
          {sessions.map(session => (
            <div
              key={session.id}
              className={cn(
                "group flex items-center gap-2 p-2 rounded-lg hover:bg-muted cursor-pointer",
                currentSession?.id === session.id && "bg-muted"
              )}
            >
              {editingSession === session.id ? (
                <div className="flex-1 flex items-center gap-1">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="h-6 text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleEditSave(session.id)
                      if (e.key === 'Escape') handleEditCancel()
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={() => handleEditSave(session.id)}
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={handleEditCancel}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <>
                  <MessageSquare className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span
                    className="flex-1 text-sm truncate"
                    onClick={() => switchToSession(session)}
                  >
                    {session.title}
                  </span>
                  <div className="hidden group-hover:flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleEditStart(session)
                      }}
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(session.id)
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (collapsed) {
    return (
      <div className="w-14 border-r bg-card flex flex-col">
        <div className="p-2">
          <Button
            size="sm"
            variant="ghost"
            className="w-full h-10"
            onClick={onToggle}
          >
            <History className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1" />
        <div className="p-2">
          <Button
            size="sm"
            variant="ghost"
            className="w-full h-10"
            onClick={handleNewChat}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-64 border-r bg-card flex flex-col">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold font-poppins">කතාබහ ඉතිහාසය</h2>
          <Button
            size="sm"
            variant="ghost"
            onClick={onToggle}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <Button
          onClick={handleNewChat}
          className="w-full flex items-center gap-2"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          නව කතාබහ
        </Button>
      </div>

      {/* Chat Sessions */}
      <ScrollArea className="flex-1 px-2 py-4">
        <SessionGroup title="අද" sessions={today} show={true} />
        <SessionGroup title="ඊයේ" sessions={yesterday} show={true} />
        <SessionGroup title="පසුගිය සතිය" sessions={last7Days} show={true} />
        <SessionGroup title="පැරණි" sessions={older} show={true} />
      </ScrollArea>

      {/* User Section */}
      {user && (
        <div className="p-4 border-t">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <User className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user.user_metadata?.name || user.email}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={signOut}
            className="w-full flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            ලොග් අවුට් වන්න
          </Button>
        </div>
      )}
    </div>
  )
}