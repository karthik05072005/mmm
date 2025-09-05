import { supabase } from '@/integrations/supabase/client';

export async function getChatResponse(userMessage: string): Promise<string> {
  try {
    console.log('Calling tools-gemini function...');
    const { data, error } = await supabase.functions.invoke('tools-gemini', {
      body: { message: userMessage }
    });

    if (error) {
      console.error('Supabase function error:', error);
      throw error;
    }
    
    console.log('Gemini response received:', data);
    return data.response;
  } catch (error) {
    console.error('Gemini API Error:', error);
    
    // Fallback responses in case of API issues
    const fallbackResponses = [
      "කණගාටුයි, දැන් මට ඔබට පිළිතුරු දීමට තරමක් අපහසුයි. කරුණාකර මොහොතකට පසුව නැවත උත්සාහ කරන්න.",
      "මට ඔබේ පණිවිඩය හරියටම තේරුම් ගත නොහැකි විය. වෙනත් ආකාරයකින් අසන්න.",
      "මම දැන් ටිකක් කාර්යබහුලයි. ටික වේලාවකට පසුව නැවත සම්බන්ධ වන්න."
    ];
    
    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
  }
}