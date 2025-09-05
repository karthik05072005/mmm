import { supabase } from '@/integrations/supabase/client';
import { getChatResponse } from './gemini';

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
  if (lowerMessage.includes('wiki') || lowerMessage.includes('විකි') ||
      lowerMessage.includes('about') || lowerMessage.includes('ගැන') ||
      lowerMessage.includes('what is') || lowerMessage.includes('කුමක්ද')) {
    return 'wikipedia';
  }

  // Search queries
  if (lowerMessage.includes('search') || lowerMessage.includes('සොයන්න') ||
      lowerMessage.includes('find') || lowerMessage.includes('සොයා') ||
      lowerMessage.includes('google')) {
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
    return text; // Fallback to original text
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

    const weatherData: WeatherData = {
      location: locationMatch ? locationMatch[1] || locationMatch[2] || locationMatch[3] || "කොළඹ" : "කොළඹ",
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
    return {
      message: "කාලගුණ තොරතුරු ලබා ගැනීමට අපහසු විය. කරුණාකර නැවත උත්සාහ කරන්න.",
      type: 'weather'
    };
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
        to: toLang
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
    return {
      message: "පරිවර්තනය කිරීමට අපහසු විය. කරුණාකර නැවත උත්සාහ කරන්න.",
      type: 'translate'
    };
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
        country: 'lk'
      }
    });

    if (error) throw error;

    const newsItems: NewsItem[] = data || [];
    
    let message = query === 'Sri Lanka' 
      ? `අද දිනයේ ප්‍රධාන ප්‍රවෘත්ති:` 
      : `${query} ගැන නවතම ප්‍රවෘත්ති:`;
    
    // Use paraphrase to make the message more natural
    if (newsItems.length > 0) {
      message = await paraphraseToSinhala(message);
    }
    
    return {
      message,
      type: 'news',
      metadata: newsItems
    };
  } catch (error) {
    console.error('News query error:', error);
    return {
      message: "ප්‍රවෘත්ති ලබා ගැනීමට අපහසු විය. කරුණාකර නැවත උත්සාහ කරන්න.",
      type: 'news'
    };
  }
}

async function handleWikipediaQuery(userMessage: string): Promise<ProcessedResponse> {
  try {
    // Extract search term
    const searchTermMatch = userMessage.match(/about\s+([^.!?]+)|([^.!?]+)\s+ගැන|what is\s+([^.!?]+)|([^.!?]+)\s+කුමක්ද/i);
    let searchTerm = searchTermMatch ? (searchTermMatch[1] || searchTermMatch[2] || searchTermMatch[3] || searchTermMatch[4])?.trim() : userMessage.split(' ').slice(-1)[0];
    
    // If search term is in Sinhala, translate to English for API call
    if (/[\u0D80-\u0DFF]/.test(searchTerm)) {
      const englishTerm = await translateToEnglish(searchTerm);
      
      const { data, error } = await supabase.functions.invoke('tools-wikipedia', {
        body: { 
          query: englishTerm,
          language: 'en'
        }
      });

      if (error) throw error;

      const wikiResults: WikipediaResult[] = [{
        title: data.title,
        summary: await paraphraseToSinhala(data.summary),
        url: data.url
      }];
      
      const message = await paraphraseToSinhala(`Information about ${searchTerm}:`);
      
      return {
        message,
        type: 'wikipedia',
        metadata: wikiResults
      };
    } else {
      const { data, error } = await supabase.functions.invoke('tools-wikipedia', {
        body: { 
          query: searchTerm,
          language: 'si'
        }
      });

      if (error) throw error;

      const wikiResults: WikipediaResult[] = [{
        title: data.title,
        summary: data.summary,
        url: data.url
      }];
      
      const message = `${searchTerm} ගැන විකිපීඩියා තොරතුරු:`;
      
      return {
        message,
        type: 'wikipedia',
        metadata: wikiResults
      };
    }
  } catch (error) {
    console.error('Wikipedia query error:', error);
    return {
      message: "විකිපීඩියා තොරතුරු ලබා ගැනීමට අපහසු විය. කරුණාකර නැවත උත්සාහ කරන්න.",
      type: 'wikipedia'
    };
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
        num: 5
      }
    });

    if (error) throw error;

    const searchResults = data || [];
    
    let message = await paraphraseToSinhala(`Search results for: ${query}`);
    
    return {
      message,
      type: 'search',
      metadata: searchResults
    };
  } catch (error) {
    console.error('Search query error:', error);
    return {
      message: "වෙබ් සෙවීම සිදු කිරීමට අපහසු විය. කරුණාකර නැවත උත්සාහ කරන්න.",
      type: 'search'
    };
  }
}

async function handleGeneralQuery(userMessage: string, context?: string): Promise<ProcessedResponse> {
  try {
    console.log('Calling enhanced Gemini function for message:', userMessage);
    const aiResponse = await getChatResponse(userMessage, context);
    
    return {
      message: aiResponse,
      type: 'general'
    };
  } catch (error) {
    console.error('General query error:', error);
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