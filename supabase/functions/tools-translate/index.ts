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
    const { text, from = 'si', to = 'en', apiKey: apiKeyFromBody } = await req.json()

    // Resolve Google Translate API key (prefer Edge Function secret, fallback to vault row)
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    let apiKey = apiKeyFromBody || Deno.env.get('GOOGLE_TRANSLATE_API_KEY') ?? ''

    if (!apiKey) {
      const { data: secrets } = await supabaseClient
        .from('vault')
        .select('secret')
        .eq('name', 'GOOGLE_TRANSLATE_API_KEY')
        .maybeSingle()

      apiKey = secrets?.secret ?? ''
    }

    if (!apiKey) {
      throw new Error('Google Translate API key not found')
    }

    const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: text,
        source: from,
        target: to,
        format: 'text'
      })
    })

    if (!response.ok) {
      throw new Error(`Translation API error: ${response.statusText}`)
    }

    const data = await response.json()
    const translatedText = data.data.translations[0].translatedText

    return new Response(
      JSON.stringify({
        originalText: text,
        translatedText: translatedText,
        fromLanguage: from,
        toLanguage: to
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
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