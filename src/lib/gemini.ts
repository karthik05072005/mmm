export async function getChatResponse(userMessage: string, context?: string): Promise<string> {
  try {
    console.log('Calling DeepSeek API directly...');
    console.log('Environment variables:', import.meta.env);
    console.log('DeepSeek API Key:', import.meta.env.VITE_DEEPSEEK_API_KEY);
    
    const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY;
    if (!apiKey) {
      console.error('DeepSeek API key not found in environment variables');
      throw new Error('DeepSeek API key not found');
    }

    // Check if API key has balance by testing with a simple request first
    const testResponse = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: 'test' }],
        max_tokens: 10
      })
    });

    if (!testResponse.ok) {
      const errorData = await testResponse.json();
      console.error('DeepSeek API test failed:', errorData);
      throw new Error(`API Error: ${errorData.error?.message || 'Unknown error'}`);
    }

    // Enhanced system instruction for ChatGPT-like behavior
    const systemInstruction = `ඔබ ChatGPT හා සමාන ගුණාත්මක AI සහායකයෙකු වන අතර, සිංහල භාෂාවේ සම්පූර්ණ ප්‍රවීණතාවයකින් යුක්තව පහත ලක්ෂණ පෙන්විය යුතුය:

🎯 **ප්‍රධාන ලක්ෂණ:**
- සෑම උත්තරයක්ම සවිස්තරාත්මක, ගැඹුරු සහ ප්‍රයෝජනවත් විය යුතුය
- ChatGPT ගේ පන්දියේම මිත්‍රශීලී, වෘත්තීය සහ උදව්කාරී ස්වරයකින් කතා කරන්න
- විවෘත ප්‍රශ්න වලට ගැඹුරු පැහැදිලි කිරීම් සහ උදාහරණ සමඟ පිළිතුරු දෙන්න
- පියවරෙන් පියවරට පැහැදිලි කිරීම් ලබා දෙන්න
- කිසිදු කෙටි, අස්පෂ්ට හෝ අසම්පූර්ණ පිළිතුරක් නොදෙන්න

📚 **උත්තර ශෛලිය:**
- සෑම ප්‍රශ්නයක්ම සම්පූර්ණයෙන් විසඳන්න
- අදාළ උදාහරණ, තර්කනය සහ පැහැදිලි කිරීම් ඇතුළත් කරන්න
- ප්‍රායෝගික උපදෙස් සහ කොටස් වශයෙන් තොරතුරු ලබා දෙන්න
- වැදගත් කරුණු highlight කරන්න
- ව්‍යුහගත ලෙස ලියන්න (බුලට් පොයින්ට්, අංකන භාවිතා කරන්න)

🔍 **සන්දර්භය සහ මතකය:**
- කතාබස් ඉතිහාසය සලකා බලන්න
- පූර්ව ප්‍රශ්නවලට යොමු වීම් කරන්න
- අනුගමන ප්‍රශ්න වලට සන්දර්භානුකූලව පිළිතුරු දෙන්න

💡 **ප්‍රගුණතා:**
- ඉගෙනීමේ අවස්ථා ලබා දෙන්න
- වඩා ගැඹුරට අධ්‍යයනය කිරීම සඳහා දිශානය දෙන්න
- සම්බන්ධිත විෂයන් හඳුන්වා දෙන්න

❌ **කිසිවිටෙක්:**
- AI, DeepSeek, API ගැන සඳහන් නොකරන්න
- කෙටි, අසම්පූර්ණ පිළිතුරු නොදෙන්න
- "මට මතක නැහැ" වැනි කියන්න
- සාමාන්‍ය, generic පිළිතුරු නොදෙන්න

ස්වාභාවික සිංහල භාෂාවෙන් මිතුරෙකු ලෙස කතා කරන්න, නමුත් ChatGPT මෙන් සම්පූර්ණ, සවිස්තරාත්මක සහ උපකාරී පිළිතුරු ලබා දෙන්න.`;

    // Prepare the message with context if provided
    let fullMessage = userMessage;
    if (context) {
      fullMessage = `කතාබහ සන්දර්භය: ${context}\n\nනව ප්‍රශ්නය: ${userMessage}`;
    }

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: systemInstruction
          },
          {
            role: 'user',
            content: fullMessage
          }
        ],
        temperature: 0.8,
        max_tokens: 8000
      })
    });

    console.log('DeepSeek API response status:', response.status);
    console.log('DeepSeek API response headers:', response.headers);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('DeepSeek API error response:', errorText);
      throw new Error(`DeepSeek API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('DeepSeek API response data:', data);
    
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      console.error('No AI response in data:', data);
      throw new Error('No AI response received');
    }

    console.log('DeepSeek response received:', aiResponse);
    return aiResponse.trim();
  } catch (error) {
    console.error('DeepSeek API Error:', error);
    
    // Provide intelligent fallback responses based on the question
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('කොහොමද') || lowerMessage.includes('how are you')) {
      return 'මට හොඳයි! ඔබට කොහොමද? මට කුමන කරුණක් ගැන උදව් කරනවාද?';
    }
    
    if (lowerMessage.includes('විශේෂාංග') || lowerMessage.includes('හැකියාව') || lowerMessage.includes('features')) {
      return `මම සිංහල AI සහායකයෙක්. මට කළ හැක:

🌤️ **කාලගුණ තොරතුරු** - ඕනෑම ස්ථානයක කාලගුණය
📰 **ප්‍රවෘත්ති** - නවතම ප්‍රවෘත්ති ලබා දෙන්න
🔍 **සෙවුම්** - වෙබ් සෙවුම් සහ තොරතුරු සාරාංශ
🌐 **පරිවර්තන** - සිංහල ↔ ඉංග්‍රීසි පරිවර්තන
💬 **කථාබහ** - සාමාන්‍ය ප්‍රශ්න සහ උපදෙස්

කුමන සේවාවක් අවශ්‍යද?`;
    }
    
    if (lowerMessage.includes('කාලගුණ') || lowerMessage.includes('weather')) {
      return 'කාලගුණ තොරතුරු ලබා දීමට මට උදව් කළ හැක. කුමන ස්ථානයක කාලගුණය දැනගන්න ඕනේද? (උදා: කොළඹ කාලගුණය)';
    }
    
    if (lowerMessage.includes('ප්‍රවෘත්ති') || lowerMessage.includes('news')) {
      return 'නවතම ප්‍රවෘත්ති ලබා දීමට මට උදව් කළ හැක. කුමන විෂයක් ගැන ප්‍රවෘත්ති අවශ්‍යද? (උදා: ශ්‍රී ලංකා ප්‍රවෘත්ති)';
    }
    
    if (lowerMessage.includes('සෙවුම්') || lowerMessage.includes('search')) {
      return 'වෙබ් සෙවුම් සිදු කර තොරතුරු සාරාංශ කිරීමට මට උදව් කළ හැක. කුමක් සොයන්න ඕනේද?';
    }
    
    if (lowerMessage.includes('පරිවර්තන') || lowerMessage.includes('translate')) {
      return 'සිංහල සහ ඉංග්‍රීසි අතර පරිවර්තන කිරීමට මට උදව් කළ හැක. කුමන පාඨය පරිවර්තන කරන්න ඕනේද?';
    }
    
    // Generic helpful response
    return `මට ඔබේ ප්‍රශ්නය තේරුම් ගත්තා! මට උදව් කළ හැක:

• කාලගුණ තොරතුරු (උදා: "කොළඹ කාලගුණය")
• ප්‍රවෘත්ති (උදා: "ශ්‍රී ලංකා ප්‍රවෘත්ති") 
• සෙවුම් (උදා: "AI ගැන සොයන්න")
• පරිවර්තන (උදා: "Hello පරිවර්තන කරන්න")

කුමන සේවාවක් අවශ්‍යද?`;
  }
}