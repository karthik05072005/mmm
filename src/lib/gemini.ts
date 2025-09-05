import { supabase } from '@/integrations/supabase/client';

export async function getChatResponse(userMessage: string, context?: string): Promise<string> {
  try {
    console.log('Calling tools-gemini function with enhanced ChatGPT-like prompting...');
    const { data, error } = await supabase.functions.invoke('tools-gemini', {
      body: { 
        message: userMessage,
        context: context 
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
    
    // Enhanced fallback responses with more detail and helpfulness
    const fallbackResponses = [
      `කණගාටුයි, මගේ AI සේවාව සමඟ සම්බන්ධතාවයේ තාක්ෂණික ගැටළුවක් ඇතිවී ඇත. මෙය සාමාන්‍යයෙන් තාවකාලික ගැටළුවක් වන අතර, කරුණාකර මින්තු කිහිපයකට පසුව නැවත උත්සාහ කරන්න.
      
🔄 ඔබට කළ හැකි දේ:
• 30 තත්පර බලා සිට නැවත උත්සාහ කරන්න
• ඔබේ අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න
• අනෙක් ප්‍රශ්න වර්ග උත්සාහ කරන්න (කාලගුණය, ප්‍රවෘත්ති)`,
      
      `මට ඔබේ ප්‍රශ්නය සම්පූර්ණයෙන් තේරුම් ගත නොහැකි විය. කරුණාකර වෙනත් ආකාරයකින් විස්තර කරන්න.

💡 උදව්වට:
• සරල, සටහන් ශබ්දවලින් ප්‍රශ්නය අසන්න
• නිශ්චිත ප්‍රශ්නයක් හෝ විෂයක් සඳහන් කරන්න
• කාලගුණය, ප්‍රවෘත්ති, පරිවර්තන පිළිබඳ ප්‍රශ්න අසන්න`,
      
      `දැනට මම අධික ක්‍රියාකාරකම් හේතුවෙන් ටිකක් ප්‍රමාද විය හැක. ඔබේ ඉවසීමට ස්තූතියි!

⚡ කෙටි විරාමයකට පසුව:
• නැවත ප්‍රශ්නය අසන්න
• වෙනත් සේවා උත්සාහ කරන්න (කාලගුණ දැනගැනීම)
• මම ඉක්මනින් ආපසු සාමාන්‍ය තත්ත්වයට පත්වෙමි`
    ];
    
    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
  }
}