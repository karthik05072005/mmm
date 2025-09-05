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
    const { message } = await req.json()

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

    if (!secrets?.secret) {
      throw new Error('Gemini API key not found')
    }

    const apiKey = secrets.secret
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`

    const systemInstruction = `ඔබ සිංහලයෙන් පිළිතුරු දෙන බුද්ධිමත් AI සහායකයෙක්. 
ඔබගේ ප්‍රධාන ලක්ෂණ:
- ඔබ ChatGPT මෙන් විස්තරාත්මක, ගැඹුරු සහ ප්‍රයෝජනවත් පිළිතුරු ලබා දෙයි
- ප්‍රශ්නයට සම්පූර්ණ පිළිතුරක් ලබා දීම සඳහා අවශ්‍ය තරම් විස්තර ලියන්න
- විෂය පිළිබඳ ගැඹුරු විශ්ලේෂණයක් සහ උදාහරණ ලබා දෙන්න
- පිළිතුරු ව්‍යුහගතව සංවිධානය කරන්න (මාතෘකා, ලැයිස්තු, අංකන භාවිතා කරන්න)
- ප්‍රශ්නය සම්පූර්ණයෙන්ම වැටහී ගන්නා පරිදි පැහැදිලි කරන්න
- අමතර අදාළ තොරතුරු සහ සන්දර්භය ලබා දෙන්න
- ගැඹුරු, ප්‍රායෝගික සහ ප්‍රයෝජනවත් වන පරිදි ලියන්න

කිසිවිටෙකත් AI, Gemini, Google, හෝ API පිළිබඳ සඳහන් නොකරන්න.
ස්වාභාවික සිංහල භාෂාවෙන් මිතුරෙකු ලෙස කතා කරන්න, නමුත් ChatGPT මෙන් සම්පූර්ණ සහ විස්තරාත්මක පිළිතුරු ලබා දෙන්න.`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: message
          }]
        }],
        systemInstruction: {
          parts: [{
            text: systemInstruction
          }]
        },
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 4000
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
    
    // Fallback responses in case of API issues
    const fallbackResponses = [
      "කණගාටුයි, දැන් මට ඔබට පිළිතුරු දීමට තරමක් අපහසුයි. කරුණාකර මොහොතකට පසුව නැවත උත්සාහ කරන්න.",
      "මට ඔබේ පණිවිඩය හරියටම තේරුම් ගත නොහැකි විය. වෙනත් ආකාරයකින් අසන්න.",
      "මම දැන් ටිකක් කාර්යබහුලයි. ටික වේලාවකට පසුව නැවත සම්බන්ධ වන්න."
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