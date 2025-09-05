import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Map Open-Meteo weather codes to a simplified condition and human-friendly description
const weatherCodeMap: Record<number, { condition: string; description: string }> = {
  0: { condition: 'clear', description: 'clear sky' },
  1: { condition: 'clear', description: 'mainly clear' },
  2: { condition: 'clouds', description: 'partly cloudy' },
  3: { condition: 'clouds', description: 'overcast' },
  45: { condition: 'fog', description: 'fog' },
  48: { condition: 'fog', description: 'depositing rime fog' },
  51: { condition: 'drizzle', description: 'light drizzle' },
  53: { condition: 'drizzle', description: 'moderate drizzle' },
  55: { condition: 'drizzle', description: 'dense drizzle' },
  56: { condition: 'drizzle', description: 'light freezing drizzle' },
  57: { condition: 'drizzle', description: 'dense freezing drizzle' },
  61: { condition: 'rain', description: 'slight rain' },
  63: { condition: 'rain', description: 'moderate rain' },
  65: { condition: 'rain', description: 'heavy rain' },
  66: { condition: 'rain', description: 'light freezing rain' },
  67: { condition: 'rain', description: 'heavy freezing rain' },
  71: { condition: 'snow', description: 'slight snowfall' },
  73: { condition: 'snow', description: 'moderate snowfall' },
  75: { condition: 'snow', description: 'heavy snowfall' },
  77: { condition: 'snow', description: 'snow grains' },
  80: { condition: 'rain', description: 'slight rain showers' },
  81: { condition: 'rain', description: 'moderate rain showers' },
  82: { condition: 'rain', description: 'violent rain showers' },
  85: { condition: 'snow', description: 'slight snow showers' },
  86: { condition: 'snow', description: 'heavy snow showers' },
  95: { condition: 'thunderstorm', description: 'thunderstorm' },
  96: { condition: 'thunderstorm', description: 'thunderstorm with slight hail' },
  99: { condition: 'thunderstorm', description: 'thunderstorm with heavy hail' },
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { location = 'Colombo' } = await req.json()

    // 1) Geocode the location name to lat/long using Open-Meteo Geocoding API (free, no key)
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
    const geoRes = await fetch(geoUrl)
    if (!geoRes.ok) {
      throw new Error(`Geocoding API error: ${geoRes.status} ${geoRes.statusText}`)
    }
    const geoData = await geoRes.json()
    const geocoded = geoData?.results?.[0]
    if (!geocoded) {
      throw new Error(`Could not find coordinates for location: ${location}`)
    }

    const latitude = geocoded.latitude
    const longitude = geocoded.longitude
    const locationName = [geocoded.name, geocoded.admin1, geocoded.country].filter(Boolean).join(', ')

    // 2) Fetch current weather from Open-Meteo (free, no key)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relative_humidity_2m&timezone=auto`
    const weatherRes = await fetch(weatherUrl)
    if (!weatherRes.ok) {
      throw new Error(`Weather API error: ${weatherRes.status} ${weatherRes.statusText}`)
    }
    const weatherJson = await weatherRes.json()

    const current = weatherJson?.current_weather
    if (!current) {
      throw new Error('Missing current weather data')
    }

    // Align humidity with the current weather time
    let humidity: number | undefined
    const currentTime: string | undefined = current.time
    const hourlyTimes: string[] | undefined = weatherJson?.hourly?.time
    const hourlyHumidity: number[] | undefined = weatherJson?.hourly?.relative_humidity_2m

    if (currentTime && Array.isArray(hourlyTimes) && Array.isArray(hourlyHumidity)) {
      const idx = hourlyTimes.indexOf(currentTime)
      if (idx !== -1) {
        humidity = hourlyHumidity[idx]
      }
    }

    const code: number = current.weathercode
    const mapped = weatherCodeMap[code] ?? { condition: 'unknown', description: 'unknown conditions' }

    const weatherData = {
      location: locationName || location,
      temperature: Math.round(current.temperature), // °C
      condition: mapped.condition, // simplified lowercase category
      humidity: typeof humidity === 'number' ? Math.round(humidity) : undefined, // %
      windSpeed: Math.round(current.windspeed), // km/h from Open-Meteo
      description: mapped.description,
    }

    return new Response(
      JSON.stringify(weatherData),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    )
  }
})
