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
    const { query, num = 5, apiKey: apiKeyFromBody } = await req.json()

    // Get Serper API key from secrets
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: secrets } = await supabaseClient
      .from('vault')
      .select('secret')
      .eq('name', 'SERPER_API_KEY')
      .single()

    const apiKey = apiKeyFromBody || secrets?.secret
    if (!apiKey) {
      throw new Error('Serper API key not found')
    }
    const url = 'https://google.serper.dev/search'

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: query,
        num: num
      })
    })

    if (!response.ok) {
      throw new Error(`Search API error: ${response.statusText}`)
    }

    const data = await response.json()

    // Format search results
    const searchResults = (data.organic || []).map((result: any) => ({
      title: result.title,
      snippet: result.snippet,
      url: result.link,
      source: result.source || new URL(result.link).hostname
    }))

    return new Response(
      JSON.stringify(searchResults),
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