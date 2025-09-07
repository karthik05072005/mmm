import { supabase } from '@/integrations/supabase/client';

export async function getChatResponse(userMessage: string, context?: string): Promise<string> {
  try {
    console.log('Calling tools-gemini function with enhanced ChatGPT-like prompting...');
    const { data, error } = await supabase.functions.invoke('tools-gemini', {
      body: { 
        message: userMessage,
        context: context,
        apiKey: import.meta.env.VITE_GEMINI_API_KEY || undefined
      }
    });

    if (error) {
      console.error('Supabase function error:', error);
      throw error;
    }
    
    console.log('Enhanced Gemini response received:', data);
    return data.response;
  } catch (error) {
    console.error('Gemini API Error:', error);
    try {
      const { data: tData } = await supabase.functions.invoke('tools-translate', {
        body: { text: userMessage, from: 'si', to: 'en', apiKey: import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY || undefined }
      });
      const englishQuery = tData?.translatedText || userMessage;
      const { data: sData } = await supabase.functions.invoke('tools-search', {
        body: { query: englishQuery, num: 5, apiKey: import.meta.env.VITE_SERPER_API_KEY || undefined }
      });
      const results: Array<{ title: string; snippet: string; url: string; source: string }> = sData || [];
      if (results.length > 0) {
        const top = results.slice(0, 3);
        const draft = `Key points for: ${englishQuery}\n` + top.map((r, i) => `${i + 1}. ${r.title} — ${r.snippet}`).join('\n');
        const { data: pData } = await supabase.functions.invoke('tools-paraphrase', {
          body: { text: draft, targetLanguage: 'si' }
        });
        const sinhala = pData?.paraphrasedText || draft;
        return sinhala;
      }
    } catch (fallbackError) {
      console.error('Search-based fallback failed:', fallbackError);
    }
    return `කණගාටුයි, දැනට ප්‍රධාන AI සේවාව නොමැති බැවින් සෘජු පිළිතුරක් ලබා දිය නොහැකි විය. ඔබට “search …” ලෙස අසන්න හෝ ප්‍රශ්නය වෙනත් වදන් වලින් නැවත ඉදිරිපත් කරන්න.`;
  }
}