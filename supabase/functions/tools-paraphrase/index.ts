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
    const { text, targetLanguage = 'si' } = await req.json()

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

    const prompt = targetLanguage === 'si' 
      ? `Please paraphrase the following English text into natural, fluent Sinhala. Make it sound like how a native Sinhala speaker would naturally express the same idea: "${text}"`
      : `Please paraphrase the following Sinhala text into natural, fluent English. Make it sound like how a native English speaker would naturally express the same idea: "${text}"`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`)
    }

    const data = await response.json()
    const paraphrasedText = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!paraphrasedText) {
      throw new Error('No paraphrased text received')
    }

    return new Response(
      JSON.stringify({ paraphrasedText: paraphrasedText.trim() }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('Paraphrase error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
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