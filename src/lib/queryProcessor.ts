import { supabase } from '@/integrations/supabase/client';
import { getChatResponse } from './gemini';
import {
  getWeatherMock as getWeatherMockLocal,
  translateMock as translateMockLocal,
  getNewsMock as getNewsMockLocal,
  searchWikipediaMock as searchWikipediaMockLocal,
  getSearchMock as getSearchMockLocal,
} from '@/lib/mockApis';

export interface WeatherData {
  location: string;
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
}

export interface NewsItem {
  title: string;
  summary: string;
  source: string;
  publishedAt: string;
  url: string;
}

export interface WikipediaResult {
  title: string;
  summary: string;
  url: string;
}

export interface TranslationResult {
  originalText: string;
  translatedText: string;
  fromLanguage: string;
  toLanguage: string;
}

export interface ProcessedResponse {
  message: string;
  type: 'general' | 'weather' | 'translate' | 'news' | 'wikipedia' | 'search';
  metadata?: any;
}

// Function to detect query type and route to appropriate API
function detectQueryType(message: string): 'weather' | 'translate' | 'news' | 'wikipedia' | 'search' | 'general' {
  const lowerMessage = message.toLowerCase();
  
  // Weather queries (support Sinhala variations like "කාලගුණ", "කාලගුණය")
  if (
    lowerMessage.includes('weather') ||
    lowerMessage.includes('කාලගුණ') ||
    lowerMessage.includes('කාලගුණය') ||
    lowerMessage.includes('temperature') ||
    lowerMessage.includes('උෂ්ණත්වය')
  ) {
    return 'weather';
  }
  
  // Translation queries
  if (lowerMessage.includes('translate') || lowerMessage.includes('පරිවර්තනය') ||
      lowerMessage.includes('meaning') || lowerMessage.includes('අර්ථය')) {
    return 'translate';
  }
  
  // News queries
  if (lowerMessage.includes('news') || lowerMessage.includes('ප්‍රවෘත්ති') ||
      lowerMessage.includes('current') || lowerMessage.includes('latest')) {
    return 'news';
  }
  
  // Wikipedia queries
  if (
    lowerMessage.includes('wiki') ||
    lowerMessage.includes('විකි') ||
    lowerMessage.includes('about') ||
    lowerMessage.includes('ගැන') ||
    lowerMessage.includes('what is') ||
    lowerMessage.includes('කුමක්ද') ||
    /\bwho\b|\bwhen\b|\bwhere\b|\bwhat\b/.test(lowerMessage) ||
    /කවුද|ඇයි|කොහෙද|කවදා/.test(lowerMessage)
  ) {
    return 'wikipedia';
  }

  // Search queries
  if (
    lowerMessage.includes('search') ||
    lowerMessage.includes('සොයන්න') ||
    lowerMessage.includes('find') ||
    lowerMessage.includes('සොයා') ||
    lowerMessage.includes('google') ||
    lowerMessage.includes('politics') ||
    lowerMessage.includes('president') ||
    lowerMessage.includes('minister') ||
    /රාජ්‍ය|රාජ්ය|දේශපාලනය|ජනාධිපති|අමාත්‍ය/.test(lowerMessage)
  ) {
    return 'search';
  }
  
  return 'general';
}

// Helper function to translate Sinhala to English for API calls
async function translateToEnglish(text: string): Promise<string> {
  try {
    const { data, error } = await supabase.functions.invoke('tools-translate', {
      body: { text, from: 'si', to: 'en' }
    });

    if (error) throw error;
    return data.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error);
    // Fallback using local mock translator
    try {
      const mock = await translateMockLocal(text, 'en');
      return mock.translatedText || text;
    } catch (_) {
      return text; // Final fallback to original text
    }
  }
}

// Helper function to paraphrase English results to natural Sinhala
async function paraphraseToSinhala(text: string): Promise<string> {
  try {
    const { data, error } = await supabase.functions.invoke('tools-paraphrase', {
      body: { text, targetLanguage: 'si' }
    });

    if (error) throw error;
    return data.paraphrasedText || text;
  } catch (error) {
    console.error('Paraphrase error:', error);
    return text; // Fallback to original text
  }
}

export async function processUserQuery(userMessage: string, context?: string): Promise<ProcessedResponse> {
  const queryType = detectQueryType(userMessage);
  
  try {
    switch (queryType) {
      case 'weather':
        return await handleWeatherQuery(userMessage);
      
      case 'translate':
        return await handleTranslationQuery(userMessage);
      
      case 'news':
        return await handleNewsQuery(userMessage);
      
      case 'wikipedia':
        return await handleWikipediaQuery(userMessage);

      case 'search':
        return await handleSearchQuery(userMessage);
      
      default:
        return await handleGeneralQuery(userMessage, context);
    }
  } catch (error) {
    console.error('Error processing query:', error);
    return {
      message: `මට ඔබේ ප්‍රශ්නයට දැනට පිළිතුරු දීමට කුඩා ගැටළුවක් ඇතිවුණා. 

🔄 කරුණාකර උත්සාහ කරන්න:
• මොහොතකට පසුව නැවත අසන්න
• සරල ප්‍රශ්නයකින් ආරම්භ කරන්න
• විශේෂිත සේවා සඳහා විමසන්න (කාලගුණය, ප්‍රවෘත්ති)

මම ඉක්මනින් ආපසු ඔබට සේවය කිරීමට සූදානම් වෙමි!`,
      type: 'general'
    };
  }
}

async function handleWeatherQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Extract location from message or use default (supports Sinhala before/after 'කාලගුණ')
    const locationMatch = userMessage.match(
      /(?:in\s+([A-Za-z\u0D80-\u0DFF\s]+))|(?:([A-Za-z\u0D80-\u0DFF]+)\s*weather)|(?:([\u0D80-\u0DFFA-Za-z]+)\s*(?:කාලගුණය|කාලගුණ))/i
    );
    const locationRaw = locationMatch ? (locationMatch[1] || locationMatch[2] || locationMatch[3])?.trim() : "";
    let location = locationRaw || "කොළඹ";
    
    // If location is in Sinhala, translate to English for API call
    if (/[\u0D80-\u0DFF]/.test(location)) {
      location = await translateToEnglish(location);
    }

    const { data, error } = await supabase.functions.invoke('tools-weather', {
      body: { location }
    });

    if (error) throw error;

    // Display the location name in Sinhala where possible
    const displayLocationRaw = locationMatch ? (locationMatch[1] || locationMatch[2] || locationMatch[3] || "කොළඹ") : "කොළඹ";
    const displayLocation = /[\u0D80-\u0DFF]/.test(displayLocationRaw)
      ? displayLocationRaw
      : await paraphraseToSinhala(displayLocationRaw);

    const weatherData: WeatherData = {
      location: displayLocation,
      temperature: data.temperature,
      condition: data.condition,
      humidity: data.humidity,
      windSpeed: data.windSpeed
    };
    
    const conditionInSinhala = {
      'sunny': 'අව්ව',
      'clear': 'අව්ව',
      'clouds': 'වලාකුළු',
      'cloudy': 'වලාකුළු',
      'overcast': 'වලාකුළු',
      'rain': 'වැස්ස',
      'rainy': 'වැස්ස',
      'drizzle': 'සුළු වැසි',
      'fog': 'මියාගු',
      'snow': 'හිම',
      'thunderstorm': 'ගිනිඊළි සහ ගිගුරුම්',
      'partly cloudy': 'සාමාන්‍ය වලාකුළු',
      'scattered clouds': 'සාමාන්‍ය වලාකුළු',
      'unknown': 'නියම නොවූ'
    }[String(weatherData.condition).toLowerCase()] || weatherData.condition;
    
    const parts: (string | undefined)[] = [
      `${weatherData.location} හි කාලගුණය: ${weatherData.temperature}°C`,
      `${conditionInSinhala} තත්ත්වය`,
      typeof weatherData.humidity === 'number' ? `ආර්ද්‍රතාව ${weatherData.humidity}%` : undefined,
      `සුළං වේගය ${weatherData.windSpeed} km/h`,
    ];
    const message = parts.filter(Boolean).join('. ') + '.';
    
    return {
      message,
      type: 'weather',
      metadata: weatherData
    };
  } catch (error) {
    console.error('Weather query error:', error);
    // Use mock weather as graceful fallback for local testing
    const mock = await getWeatherMockLocal('කොළඹ');
    const conditionMap: Record<string, string> = {
      'sunny': 'අව්ව',
      'clear': 'අව්ව',
      'cloudy': 'වලාකුළු',
      'partly cloudy': 'සාමාන්‍ය වලාකුළු',
      'rainy': 'වැස්ස'
    };
    const conditionSi = conditionMap[String(mock.condition).toLowerCase()] || mock.condition;
    const msg = `${mock.location} හි කාලගුණය: ${mock.temperature}°C. ${conditionSi}. ආර්ද්‍රතාව ${mock.humidity}% . සුළං වේගය ${mock.windSpeed} km/h.`;
    return { message: msg, type: 'weather', metadata: mock };
  }
}

async function handleTranslationQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Extract text to translate (basic extraction)
    const translateMatch = userMessage.match(/translate\s+"([^"]+)"|"([^"]+)"\s*translate|පරිවර්තනය\s*"([^"]+)"|"([^"]+)"\s*පරිවර්තනය/i);
    const textToTranslate = translateMatch ? (translateMatch[1] || translateMatch[2] || translateMatch[3] || translateMatch[4]) : userMessage.split(' ').slice(-3).join(' ');
    
    // Detect source language
    const containsSinhala = /[\u0D80-\u0DFF]/.test(textToTranslate);
    const fromLang = containsSinhala ? 'si' : 'en';
    const toLang = containsSinhala ? 'en' : 'si';

    const { data, error } = await supabase.functions.invoke('tools-translate', {
      body: { 
        text: textToTranslate,
        from: fromLang,
        to: toLang,
        apiKey: import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY || undefined
      }
    });

    if (error) throw error;

    const translationResult: TranslationResult = {
      originalText: textToTranslate,
      translatedText: data.translatedText,
      fromLanguage: fromLang,
      toLanguage: toLang
    };
    
    const message = fromLang === 'si' 
      ? `"${translationResult.originalText}" හි ඉංග්‍රීසි පරිවර්තනය: "${translationResult.translatedText}"`
      : `"${translationResult.originalText}" හි සිංහල පරිවර්තනය: "${translationResult.translatedText}"`;
    
    return {
      message,
      type: 'translate',
      metadata: translationResult
    };
  } catch (error) {
    console.error('Translation query error:', error);
    const mock = await translateMockLocal(userMessage);
    const msg = mock.fromLanguage === 'si'
      ? `"${mock.originalText}" හි ඉංග්‍රීසි පරිවර්තනය: "${mock.translatedText}"`
      : `"${mock.originalText}" හි සිංහල පරිවර්තනය: "${mock.translatedText}"`;
    return { message: msg, type: 'translate', metadata: mock };
  }
}

async function handleNewsQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Extract query topic if specified
    const topicMatch = userMessage.match(/news about\s+([^.!?]+)|([^.!?]+)\s*ගැන.*ප්‍රවෘත්ති|ප්‍රවෘත්ති.*([^.!?]+)/i);
    const query = topicMatch ? (topicMatch[1] || topicMatch[2] || topicMatch[3])?.trim() : 'Sri Lanka';

    const { data, error } = await supabase.functions.invoke('tools-news', {
      body: { 
        query: query,
        country: 'lk',
        apiKey: import.meta.env.VITE_NEWS_API_KEY || undefined
      }
    });

    if (error) throw error;

    const newsItems: NewsItem[] = data || [];

    // Build a rich, linked Sinhala digest message
    const header = query === 'Sri Lanka' 
      ? `අද දිනයේ ප්‍රධාන ප්‍රවෘත්ති` 
      : `${query} ගැන නවතම ප්‍රවෘත්ති`;

    const niceHeader = await paraphraseToSinhala(header);

    const bullets: string[] = [];
    for (const [i, n] of newsItems.slice(0, 5).entries()) {
      const titleSi = await paraphraseToSinhala(n.title || '');
      const summarySi = await paraphraseToSinhala(n.summary || '');
      const sourceSi = await paraphraseToSinhala(n.source || 'මූලාශ්රය නොදැක්වීය');
      const timeSi = n.publishedAt || '';
      bullets.push(`${i + 1}. ${titleSi}\n${summarySi}\nමූලාශ්රය: ${sourceSi} • ${timeSi}\n${n.url}`);
    }

    const message = `${niceHeader}:\n\n${bullets.join('\n\n')}`;

    return { message, type: 'news', metadata: newsItems };
  } catch (error) {
    console.error('News query error:', error);
    const items = await getNewsMockLocal();
    return { message: await paraphraseToSinhala('අද දිනයේ ප්‍රධාන ප්‍රවෘත්ති:'), type: 'news', metadata: items };
  }
}

async function handleWikipediaQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Switch to curated knowledge search (Wikipedia, Britannica, etc.)
    const termMatch = userMessage.match(/about\s+([^.!?]+)|([^.!?]+)\s+ගැන|what is\s+([^.!?]+)|([^.!?]+)\s+කුමක්ද/i);
    let query = termMatch ? (termMatch[1] || termMatch[2] || termMatch[3] || termMatch[4])?.trim() : userMessage;

    if (/[\u0D80-\u0DFF]/.test(query)) {
      query = await translateToEnglish(query);
    }

    const { data, error } = await supabase.functions.invoke('tools-search', {
      body: { 
        query: `${query} site:en.wikipedia.org OR site:si.wikipedia.org OR site:britannica.com OR site:britannica.co.uk`,
        num: 6,
        apiKey: import.meta.env.VITE_SERPER_API_KEY || undefined
      }
    });
    if (error) throw error;

    const results = (data || []).slice(0, 5);
    const lines: string[] = [];
    for (const [i, r] of results.entries()) {
      const titleSi = await paraphraseToSinhala(r.title || '');
      const snippetSi = await paraphraseToSinhala(r.snippet || '');
      const sourceSi = await paraphraseToSinhala(r.source || '');
      lines.push(`${i + 1}. ${titleSi}\n${snippetSi}\n${r.url} (${sourceSi})`);
    }

    const message = await paraphraseToSinhala(`තොරතුරු සාරාංශය (${query}):\n\n${lines.join('\n\n')}`);
    return { message, type: 'wikipedia', metadata: results };
  } catch (error) {
    console.error('Knowledge lookup error:', error);
    const results = await getSearchMockLocal(userMessage, 5);
    return { message: await paraphraseToSinhala(`Search results for: ${userMessage}`), type: 'wikipedia', metadata: results };
  }
}

async function handleSearchQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Extract search query
    const searchMatch = userMessage.match(/search\s+(.+)|සොයන්න\s+(.+)|find\s+(.+)|සොයා\s+(.+)/i);
    let query = searchMatch ? (searchMatch[1] || searchMatch[2] || searchMatch[3] || searchMatch[4])?.trim() : userMessage;
    
    // If query is in Sinhala, translate to English for API call
    if (/[\u0D80-\u0DFF]/.test(query)) {
      query = await translateToEnglish(query);
    }

    const { data, error } = await supabase.functions.invoke('tools-search', {
      body: { 
        query,
        num: 5,
        apiKey: import.meta.env.VITE_SERPER_API_KEY || undefined
      }
    });

    if (error) throw error;

    let searchResults = data || [];

    // Filter out placeholder/dummy domains
    const blacklist = ['example.com', 'example.org', 'test.com'];
    searchResults = searchResults.filter((r: any) => {
      try {
        const host = new URL(r.url).hostname;
        return !blacklist.some(b => host.endsWith(b));
      } catch (_) {
        return false;
      }
    });

    // Build a ranked, linked Sinhala digest
    const lines: string[] = [];
    for (const [i, r] of searchResults.slice(0, 6).entries()) {
      const titleSi = await paraphraseToSinhala(r.title || '');
      const snippetSi = await paraphraseToSinhala(r.snippet || '');
      const sourceSi = await paraphraseToSinhala(r.source || 'මූලාශ්රය නොදැක්වීය');
      lines.push(`${i + 1}. ${titleSi} — ${snippetSi} (${sourceSi})\n${r.url}`);
    }

    const message = await paraphraseToSinhala(`සෙවුම් ප්‍රතිඵල (${query}):\n${lines.join('\n\n')}`);

    return { message, type: 'search', metadata: searchResults };
  } catch (error) {
    console.error('Search query error:', error);
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(userMessage)}`;
    const message = await paraphraseToSinhala(`සෙවුම් සේවාවට සම්බන්ධ විය නොහැකි විය. මෙන්න සෘජු සෙවුම් සබැඳිය: ${googleUrl}`);
    return { message, type: 'search', metadata: [{ title: 'Google Search', snippet: userMessage, url: googleUrl, source: 'google' }] };
  }
}

async function handleGeneralQuery(userMessage: string, context?: string): Promise<ProcessedResponse> {
  try {
    const lower = userMessage.toLowerCase();

    // 1) Small talk / greetings
    if (/\b(how are you|how are u)\b/i.test(userMessage) || /කොහොමද|කොහොම ද/.test(lower)) {
      const replies = [
        'මට හොඳයි! ඔබට කොහොමද? අද මට කුමන කරුණක් ගැන උදව් කරනවාද?',
        'හොඳයි! ඔබට ආයුබෝවන්. මට කියන්න, කුමක් දැනගන්න ඕනේ?',
        'එහෙමම හොඳයි! කාලගුණය, ප්‍රවෘත්ති, පරිවර්තන හෝ වෙනත් දෙයක්ද?'
      ];
      return { message: replies[Math.floor(Math.random()*replies.length)], type: 'general' };
    }

    // 2) Capabilities / who are you (Sinhala + English variants)
    const capabilityRegex = /(abilities|capabilities|features|what\s+can\s+you\s+do|who\s+are\s+you|your\s+name)/i;
    const capabilitySinhalaRegex = /(හැකියාව|හැකිණාව|විශේෂාංග|සේවාවන්|ඔයාට\s*මොනවා\s*කරන්නේ|ඔබට\s*මොනවා\s*කරන්න\s*පොළඹවෙයි|කවුරුද්ද|ඔබ\s*කවුද|නම\s*මොකක්ද)/;

    if (
      capabilityRegex.test(userMessage) ||
      capabilitySinhalaRegex.test(lower) ||
      lower.includes('විශේෂාංග') || lower.includes('හැකියාව') || lower.includes('features')
    ) {
      const capability = `මම සිංහල AI සහායකයෙක්. මට කළ හැක:
• කාලගුණ තොරතුරු ලබා දෙන්න
• ප්‍රවෘත්ති ලබා දෙන්න
• විකිපීඩියා/තොරතුරු සාරාංශ කරන්න
• වෙබ් සෙවීම් සිදු කර උත්තර සාරාංශ කරන්න
• සිංහල ↔ ඉංග්‍රීසි පරිවර්තන කරන්න
• සාමාන්‍ය කථාබහ සහ උපදෙස් ලබා දෙන්න`;
      return { message: capability, type: 'general' };
    }

    console.log('Calling enhanced DeepSeek function for message:', userMessage);
    const aiResponse = await getChatResponse(userMessage, context);

    // DeepSeek already responds in Sinhala, so no need to paraphrase
    return {
      message: aiResponse,
      type: 'general'
    };
  } catch (error) {
    console.error('General query error:', error);
    // If user asked about capabilities, return static capability list instead of fallback
    const lower = userMessage.toLowerCase();
    if (
      capabilityRegex.test(userMessage) ||
      capabilitySinhalaRegex.test(lower) ||
      lower.includes('විශේෂාංග') || lower.includes('හැකියාව') || lower.includes('features')
    ) {
      return {
        message: `මම සිංහල AI සහායකයෙක්. මට කළ හැක:\n• කාලගුණ තොරතුරු\n• ප්‍රවෘත්ති\n• විකිපීඩියා සාරාංශ\n• වෙබ් සෙවීම + සාරාංශ\n• සිංහල ↔ ඉංග්‍රීසි පරිවර්තන\n• සරල උපදෙස් සහ කථාබහ`,
        type: 'general'
      };
    }
    // Enhanced fallback with helpful suggestions
    return {
      message: `මට ඔබේ ප්‍රශ්නයට දැනට පිළිතුරු දීමට අපහසු විය. 

🔄 කරුණාකර උත්සාහ කරන්න:
• මොහොතකට පසුව නැවත අසන්න
• වෙනත් ආකාරයකින් ප්‍රශ්නය ඉදිරිපත් කරන්න
• නිශ්චිත සේවා අසන්න: "කාලගුණය", "ප්‍රවෘත්ති", "පරිවර්තනය"

මම ඉක්මනින් ආපසු සාමාන්‍ය තත්ත්වයට පත්වෙමි!`,
      type: 'general'
    };
  }
}