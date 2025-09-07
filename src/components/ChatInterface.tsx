import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Sparkles, History, RotateCcw } from "lucide-react";
import EnhancedMessageBubble from "./EnhancedMessageBubble";
import TypingIndicator from "./TypingIndicator";
import { ChatSidebar } from "./ChatSidebar";
import { processUserQuery } from "@/lib/queryProcessor";
import { useAuth } from "@/hooks/useAuth";
import { useChatHistory } from "@/hooks/useChatHistory";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  type?: 'general' | 'weather' | 'translate' | 'news' | 'wikipedia' | 'search';
  metadata?: any;
}

interface ChatInterfaceProps {
  onBack: () => void;
}

const ChatInterface = ({ onBack }: ChatInterfaceProps) => {
  const { user } = useAuth();
  const { 
    currentSession, 
    messages: dbMessages, 
    saveMessage, 
    createSession,
    getConversationSummary,
    saveConversationSummary
  } = useChatHistory();
  
  const [localMessages, setLocalMessages] = useState<Message[]>([
    {
      id: "welcome",
      text: "ආයුබෝවන්! මම ඔබේ බුද්ධිමත් සිංහල මිතුරයා. මට කාලගුණය, ප්‍රවෘත්ති, පරිවර්තන, විකිපීඩියා සෙවීම් සහ සාමාන්‍ය කථාබහ සියල්ලටම උදව් කළ හැක. ඔබට කුමක් අවශ්‍යද?",
      isUser: false,
      timestamp: new Date(),
      type: 'general'
    }
  ]);
  
  const [inputMessage, setInputMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Convert DB messages to local format
  const messages = user && currentSession 
    ? dbMessages.map(msg => ({
        id: msg.id,
        text: msg.content,
        isUser: msg.role === 'user',
        timestamp: new Date(msg.created_at),
        type: (msg.message_type as any) || 'general',
        metadata: msg.metadata
      }))
    : localMessages;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Enhanced AI response with multiple data sources and memory
  const getAIResponse = async (userMessage: string, sessionContext?: string) => {
    // Add conversation context if available
    let contextualMessage = userMessage;
    if (sessionContext) {
      contextualMessage = `කතාබහ සන්දර්භය: ${sessionContext}\n\nනව ප්‍රශ්නය: ${userMessage}`;
    }
    
    return await processUserQuery(contextualMessage);
  };

  // After each assistant reply, keep a compact Sinhala memory summary
  const updateMemorySummary = async (
    sessionId: string,
    lastUser: string,
    lastAssistant: string
  ) => {
    try {
      const previous = await getConversationSummary(sessionId);
      const baseContext = previous ? `පෙර සාරාංශය: ${previous}` : 'පෙර සාරාංශයක් නොමැත';
      const memoryPrompt = `${baseContext}

නව පණිවුඩ:
• පරිශීලක: ${lastUser}
• සහායක: ${lastAssistant}

කරුණාකර කතාබහ සාරාංශය 2-3 වාක්‍යයකින් සිංහලයෙන් යාවත්කාලීන කරන්න. පරිශීලකයේ අවශ්‍යතා/අභිරුචි/දීර්ඝකාලීන සන්දර්භය අවශ්‍ය තැන ලක්ෂ්‍ය කරන්න. ප‍්‍රතිචාරය ලෙස සාරාංශය පමණක් දෙන්න.`;

      // Reuse existing AI pipeline to generate Sinhala summary
      const { getChatResponse } = await import('@/lib/gemini');
      const summary = await getChatResponse(memoryPrompt);

      const newCount = (dbMessages?.length || 0) + 2; // user + assistant just added
      await saveConversationSummary(sessionId, summary, newCount);
    } catch (e) {
      console.error('Memory summary update failed:', e);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    console.log('Sending message:', inputMessage);
    console.log('Current user:', user);
    console.log('Current session:', currentSession);

    let session = currentSession;
    
    // Create session if user is logged in but no current session
    if (user && !session) {
      console.log('Creating new session...');
      session = await createSession();
      if (!session) return;
      console.log('New session created:', session);
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputMessage,
      isUser: true,
      timestamp: new Date()
    };

    // Update messages based on user state
    if (user && session) {
      console.log('Saving user message to database...');
      await saveMessage(session.id, 'user', inputMessage);
    } else {
      console.log('Adding message to local state...');
      setLocalMessages(prev => [...prev, userMessage]);
    }

    const messageText = inputMessage;
    setInputMessage("");
    setIsTyping(true);

    try {
      // Get conversation context for memory
      const context = user && session ? await getConversationSummary(session.id) : null;
      console.log('Getting AI response...', { context });
      const aiResponse = await getAIResponse(messageText, context || undefined);
      console.log('AI response received:', aiResponse);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse.message,
        isUser: false,
        timestamp: new Date(),
        type: aiResponse.type,
        metadata: aiResponse.metadata
      };

      // Save to database or local state
      if (user && session) {
        console.log('Saving assistant message to database...');
        await saveMessage(
          session.id, 
          'assistant', 
          aiResponse.message, 
          aiResponse.type,
          aiResponse.metadata
        );

        // Update conversation memory summary in the background
        updateMemorySummary(session.id, messageText, aiResponse.message);
      } else {
        console.log('Adding assistant message to local state...');
        setLocalMessages(prev => [...prev, botMessage]);
      }
    } catch (error) {
      console.error("Error getting AI response:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "කණගාටුයි, දැන් මට ඔබට සාකච්ඡා කිරීමට ටිකක් අපහසුයි. මොහොතකට පසුව නැවත උත්සාහ කරන්න.",
        isUser: false,
        timestamp: new Date(),
        type: 'general'
      };
      
      if (user && session) {
        await saveMessage(session.id, 'assistant', errorMessage.text, 'general');
      } else {
        setLocalMessages(prev => [...prev, errorMessage]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  

  const handleNewChat = () => {
    if (user) {
      createSession();
    } else {
      setLocalMessages([{
        id: "welcome",
        text: "ආයුබෝවන්! මම ඔබේ බුද්ධිමත් සිංහල මිතුරයා. මට කාලගුණය, ප්‍රවෘත්ති, පරිවර්තන, විකිපීඩියා සෙවීම් සහ සාමාන්‍ය කථාබහ සියල්ලටම උදව් කළ හැක. ඔබට කුමක් අවශ්‍යද?",
        isUser: false,
        timestamp: new Date(),
        type: 'general'
      }]);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar for logged in users */}
      {user && (
        <ChatSidebar 
          collapsed={!sidebarOpen} 
          onToggle={() => setSidebarOpen(!sidebarOpen)} 
        />
      )}
      
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-card border-b px-4 py-4 flex items-center gap-3 shadow-sm">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onBack}
            className="hover:bg-muted"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          
          {user && !sidebarOpen && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              className="hover:bg-muted"
            >
              <History className="w-4 h-4" />
            </Button>
          )}
          
          <div className="flex items-center gap-2 flex-1">
            <Sparkles className="w-5 h-5 text-primary" />
            <div>
              <h2 className="font-semibold text-heading font-poppins">සිංහල AI මිතුරා</h2>
              <p className="text-sm text-muted-foreground font-poppins">කාලගුණය • ප්‍රවෘත්ති • පරිවර්තන • විකි</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNewChat}
              className="hover:bg-muted"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 pb-24">
          <div className="max-w-4xl mx-auto">
            
            
            {messages.map((message) => (
              <EnhancedMessageBubble
                key={message.id}
                message={message.text}
                isUser={message.isUser}
                timestamp={message.timestamp}
                messageType={message.type}
                metadata={message.metadata}
              />
            ))}
            
            {isTyping && <TypingIndicator />}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className="floating-input">
          <div className="bg-card border rounded-full p-2 shadow-lg flex items-center gap-2">
            <Input
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="කාලගුණය, ප්‍රවෘත්ති, පරිවර්තන ගැන අසන්න..."
              className="border-0 bg-transparent focus-visible:ring-0 font-poppins"
              disabled={isTyping}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isTyping}
              className={cn(
                "rounded-full w-10 h-10 p-0",
                inputMessage.trim() && !isTyping
                  ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;