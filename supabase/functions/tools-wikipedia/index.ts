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

    const cleanQuery = String(query)
      .replace(/^about\s+/i, '')
      .replace(/\s+ගැන$/i, '')
      .replace(/\s+කුමක්ද\??$/i, '')
      .trim()

    // Resolve best article title via search API first
    const searchListUrl = `https://${language}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&format=json&origin=*`
    const searchResponse = await fetch(searchListUrl)
    const searchData = await searchResponse.json()

    let titleToFetch = cleanQuery
    if (searchData.query?.search?.length > 0) {
      titleToFetch = searchData.query.search[0].title
    }

    // Get summary safely
    const summaryUrl = `https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titleToFetch)}`
    const summaryResponse = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'SinhalaAI/1.0 (https://yourapp.com/contact)' }
    })

    if (!summaryResponse.ok) {
      return new Response(JSON.stringify({ error: 'Not found' }), { headers: corsHeaders, status: 404 })
    }

    const summaryData = await summaryResponse.json()
    const url = summaryData.content_urls?.desktop?.page || summaryData.content_urls?.mobile?.page || `https://${language}.wikipedia.org/wiki/${encodeURIComponent(titleToFetch)}`

    const result = [{
      title: summaryData.title,
      summary: summaryData.extract || summaryData.description || '',
      url
    }]

    return new Response(JSON.stringify(result), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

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