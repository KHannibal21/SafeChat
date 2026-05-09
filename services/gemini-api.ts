import Constants from 'expo-constants';

export interface AnalysisResult {
  isToxic: boolean;
  toxicityLevel: 'safe' | 'warning' | 'danger';
  explanation: string;
  toxicPhrases?: string[];
}

// Модели в порядке приоритета (первая — самая предпочтительная)
const MODELS = [
  'gemini-2.0-flash-exp',
  'gemini-2.0-flash-lite-exp',
  'gemini-2.0-pro-exp',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro',
  'gemini-1.5-flash',
  'gemini-1.5-flash-lite-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.5-flash-lite-preview',
  'gemini-3.1-pro',
  'gemini-3-flash',
  'gemini-3.1-flash-lite-preview',
];

const API_KEY = Constants.expoConfig?.extra?.geminiApiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY;

if (!API_KEY) {
  console.warn('Gemini API key is missing. Please set EXPO_PUBLIC_GEMINI_API_KEY in .env');
}

/**
 * Анализирует текст на наличие кибербуллинга с использованием Gemini API.
 * Перебирает модели по порядку, пока одна не ответит успешно.
 */
export async function analyzeText(text: string): Promise<AnalysisResult> {
  if (!API_KEY) {
    throw new Error('Gemini API key is not configured');
  }

  const prompt = `
Ты — эксперт по кибербезопасности и детской психологии. Проанализируй сообщение на наличие кибербуллинга, травли, оскорблений, угроз или агрессии. Учитывай контекст подросткового общения (сленг, иронию, но не пропускай реальные угрозы). Ответ должен быть строго в формате JSON без пояснений.

Поля JSON:
- isToxic: boolean (true, если сообщение содержит буллинг, оскорбления, угрозы или агрессию)
- toxicityLevel: string ("safe" — безопасно, "warning" — есть риск, но не явно, "danger" — явный буллинг)
- explanation: string (краткое объяснение на русском, почему сделан такой вывод)
- toxicPhrases: array of strings (список конкретных фраз или слов, которые вызвали тревогу; если нет — пустой массив)

Сообщение для анализа: """${text}"""
`;

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      topK: 1,
      topP: 1,
      maxOutputTokens: 512,
    },
  };

  // Перебираем модели по порядку
  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        // Если ошибка 429 (квота) или 403 (доступ запрещён) — сразу пробуем следующую модель
        const errorText = await response.text();
        console.warn(`Model ${model} failed with status ${response.status}: ${errorText}`);
        continue;
      }

      const data = await response.json();
      const candidate = data.candidates?.[0];
      const content = candidate?.content?.parts?.[0]?.text;

      if (!content) {
        console.warn(`Model ${model} returned empty response`);
        continue;
      }

      // Пытаемся извлечь JSON из ответа (иногда модель оборачивает в ```json ... ```)
      const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/) || content.match(/{[\s\S]*}/);
      const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : content;
      const parsed = JSON.parse(jsonStr);

      // Проверяем, что поля присутствуют
      if (
        typeof parsed.isToxic === 'boolean' &&
        ['safe', 'warning', 'danger'].includes(parsed.toxicityLevel) &&
        typeof parsed.explanation === 'string'
      ) {
        return {
          isToxic: parsed.isToxic,
          toxicityLevel: parsed.toxicityLevel,
          explanation: parsed.explanation,
          toxicPhrases: Array.isArray(parsed.toxicPhrases) ? parsed.toxicPhrases : [],
        };
      } else {
        console.warn(`Model ${model} returned invalid JSON structure`, parsed);
        continue;
      }
    } catch (error) {
      console.warn(`Model ${model} threw error:`, error);
      continue;
    }
  }

  // Если ни одна модель не сработала
  throw new Error('All Gemini models failed to analyze the text');
}