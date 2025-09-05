import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { query, language = 'en' } = await req.json()

    // Search Wikipedia
    const searchUrl = `https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`
    
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'SinhalaAI/1.0 (https://yourapp.com/contact)'
      }
    })

    if (!response.ok) {
      // Try alternative search if direct lookup fails
      const searchListUrl = `https://${language}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`
      
      const searchResponse = await fetch(searchListUrl)
      const searchData = await searchResponse.json()
      
      if (searchData.query?.search?.length > 0) {
        const firstResult = searchData.query.search[0]
        const summaryUrl = `https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstResult.title)}`
        
        const summaryResponse = await fetch(summaryUrl, {
          headers: {
            'User-Agent': 'SinhalaAI/1.0 (https://yourapp.com/contact)'
          }
        })
        
        if (summaryResponse.ok) {
          const summaryData = await summaryResponse.json()
          
          return new Response(
            JSON.stringify([{
              title: summaryData.title,
              summary: summaryData.extract || firstResult.snippet.replace(/<[^>]*>/g, ''),
              url: summaryData.content_urls?.desktop?.page || `https://${language}.wikipedia.org/wiki/${encodeURIComponent(firstResult.title)}`
            }]),
            { 
              headers: { 
                ...corsHeaders, 
                'Content-Type': 'application/json' 
              } 
            }
          )
        }
      }
      
      throw new Error('Wikipedia article not found')
    }

    const data = await response.json()

    const result = [{
      title: data.title,
      summary: data.extract,
      url: data.content_urls?.desktop?.page || `https://${language}.wikipedia.org/wiki/${encodeURIComponent(query)}`
    }]

    return new Response(
      JSON.stringify(result),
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