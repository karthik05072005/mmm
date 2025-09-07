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
    const { query = 'Sri Lanka', country = 'lk', apiKey: apiKeyFromBody } = await req.json()

    // Get NewsAPI key from secrets
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: secrets } = await supabaseClient
      .from('vault')
      .select('secret')
      .eq('name', 'NEWS_API_KEY')
      .single()

    const apiKey = apiKeyFromBody || secrets?.secret
    if (!apiKey) {
      throw new Error('News API key not found')
    }
    const url = `https://newsapi.org/v2/top-headlines?country=${country}&q=${encodeURIComponent(query)}&apiKey=${apiKey}&pageSize=5`

    const response = await fetch(url)
    
    if (!response.ok) {
      throw new Error(`News API error: ${response.statusText}`)
    }

    const data = await response.json()

    // Format news data
    const newsItems = data.articles.map((article: any) => ({
      title: article.title,
      summary: article.description || article.content?.substring(0, 200) + '...',
      source: article.source.name,
      publishedAt: new Date(article.publishedAt).toLocaleString('si-LK'),
      url: article.url
    }))

    return new Response(
      JSON.stringify(newsItems),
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