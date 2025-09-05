-- Create chat_sessions table
CREATE TABLE public.chat_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'නව කතාබහ',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chat_messages table  
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'general',
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create memory_summaries table
CREATE TABLE public.memory_summaries (
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE PRIMARY KEY,
  summary_text TEXT NOT NULL,
  message_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_summaries ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_sessions
CREATE POLICY "Users can view their own sessions" 
ON public.chat_sessions 
FOR SELECT 
USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can create their own sessions" 
ON public.chat_sessions 
FOR INSERT 
WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own sessions" 
ON public.chat_sessions 
FOR UPDATE 
USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own sessions" 
ON public.chat_sessions 
FOR DELETE 
USING (auth.uid()::text = user_id::text);

-- RLS Policies for chat_messages
CREATE POLICY "Users can view messages from their sessions" 
ON public.chat_messages 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can create messages in their sessions" 
ON public.chat_messages 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can update messages in their sessions" 
ON public.chat_messages 
FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can delete messages from their sessions" 
ON public.chat_messages 
FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

-- RLS Policies for memory_summaries
CREATE POLICY "Users can view summaries from their sessions" 
ON public.memory_summaries 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can create summaries for their sessions" 
ON public.memory_summaries 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can update summaries for their sessions" 
ON public.memory_summaries 
FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

CREATE POLICY "Users can delete summaries from their sessions" 
ON public.memory_summaries 
FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM public.chat_sessions 
  WHERE id = session_id AND auth.uid()::text = user_id::text
));

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_chat_sessions_updated_at
  BEFORE UPDATE ON public.chat_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_memory_summaries_updated_at
  BEFORE UPDATE ON public.memory_summaries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_chat_sessions_user_id ON public.chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_updated_at ON public.chat_sessions(updated_at DESC);
CREATE INDEX idx_chat_messages_session_id ON public.chat_messages(session_id);
CREATE INDEX idx_chat_messages_created_at ON public.chat_messages(created_at);
CREATE INDEX idx_memory_summaries_session_id ON public.memory_summaries(session_id);