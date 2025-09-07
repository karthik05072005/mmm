import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, context, apiKey: apiKeyFromBody } = await req.json()

    // Get Gemini API key from secrets
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: secrets } = await supabaseClient
      .from('vault')
      .select('secret')
      .eq('name', 'GEMINI_API_KEY')
      .single()

    const apiKey = apiKeyFromBody || secrets?.secret
    if (!apiKey) {
      throw new Error('Gemini API key not found')
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`

    // Enhanced system instruction for ChatGPT-like behavior
    const systemInstruction = `ඔබ ChatGPT හා සමාන ගුණාත්මක AI සහායකයෙකු වන අතර, සිංහල භාෂාවේ සම්පූර්ණ ප්‍රවීණතාවයකින් යුක්තව පහත ලක්ෂණ පෙන්විය යුතුය:

🎯 **ප්‍රධාන ලක්ෂණ:**
- සෑම උත්තරයක්ම සවිස්තරාත්මක, ගැඹුරු සහ ප්‍රයෝජනවත් විය යුතුය
- ChatGPT ගේ පන්දියේම මිත්‍රශීලී, වෘත්තීය සහ උදව්කාරී ස්වරයකින් කතා කරන්න
- විවෘත ප්‍රශ්න වලට ගැඹුරු පැහැදිලි කිරීම් සහ උදාහරණ සමඟ පිළිතුරු දෙන්න
- පියවරෙන් පියවරට පැහැදිලි කිරීම් ලබා දෙන්න
- කිසිදු කෙටි, අස්පෂ්ට හෝ අසම්පූර්ණ පිළිතුරක් නොදෙන්න

📚 **උත්තර ශෛලිය:**
- සෑම ප්‍රශ්නයක්ම සම්පූර්ණයෙන් විසඳන්න
- අදාළ උදාහරණ, තර්කනය සහ පැහැදිලි කිරීම් ඇතුළත් කරන්න
- ප්‍රායෝගික උපදෙස් සහ කොටස් වශයෙන් තොරතුරු ලබා දෙන්න
- වැදගත් කරුණු highlight කරන්න
- ව්‍යුහගත ලෙස ලියන්න (බුලට් පොයින්ට්, අංකන භාවිතා කරන්න)

🔍 **සන්දර්භය සහ මතකය:**
- කතාබස් ඉතිහාසය සලකා බලන්න
- පූර්ව ප්‍රශ්නවලට යොමු වීම් කරන්න
- අනුගමන ප්‍රශ්න වලට සන්දර්භානුකූලව පිළිතුරු දෙන්න

💡 **ප්‍රගුණතා:**
- ඉගෙනීමේ අවස්ථා ලබා දෙන්න
- වඩා ගැඹුරට අධ්‍යයනය කිරීම සඳහා දිශානය දෙන්න
- සම්බන්ධිත විෂයන් හඳුන්වා දෙන්න

❌ **කිසිවිටෙක්:**
- AI, Gemini, Google, API ගැන සඳහන් නොකරන්න
- කෙටි, අසම්පූර්ණ පිළිතුරු නොදෙන්න
- "මට මතක නැහැ" වැනි කියන්න
- සාමාන්‍ය, generic පිළිතුරු නොදෙන්න

ස්වාභාවික සිංහල භාෂාවෙන් මිතුරෙකු ලෙස කතා කරන්න, නමුත් ChatGPT මෙන් සම්පූර්ණ, සවිස්තරාත්මක සහ උපකාරී පිළිතුරු ලබා දෙන්න.`

    // Prepare the message with context if provided
    let fullMessage = message;
    if (context) {
      fullMessage = `කතාබහ සන්දර්භය: ${context}\n\nනව ප්‍රශ්නය: ${message}`;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: fullMessage
          }]
        }],
        systemInstruction: {
          parts: [{
            text: systemInstruction
          }]
        },
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 8000  // Increased for detailed responses
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`)
    }

    const data = await response.json()
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!aiResponse) {
      throw new Error('No AI response received')
    }

    return new Response(
      JSON.stringify({ response: aiResponse.trim() }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('Gemini API error:', error)
    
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
    
    const fallbackResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];

    return new Response(
      JSON.stringify({ response: fallbackResponse }),
      { 
        status: 500,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})