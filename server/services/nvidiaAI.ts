import axios from 'axios';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CoachChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface NutritionMacroInput {
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealPlanAIInput {
  goal: 'cut' | 'bulk' | 'maintain';
  dietaryPreference: string;
  mealsPerDay: number;
  cuisinePreference: string;
  macros: NutritionMacroInput;
  allergies?: string[];
}

export interface DreamPhysiqueAIInput {
  description: string;
  currentBodyFat: number;
  targetBodyFat: number;
  weightKg: number;
  trainingExperience?: string;
  referenceImageNote?: string;
}

export type AIProvider = 'groq' | 'nvidia' | 'fallback';

const GROQ_API_URL = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';

const NVIDIA_API_URL = process.env.NVIDIA_API_URL || 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'google/gemma-4-31b-it';
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || '';

const AI_PROVIDER_PREFERENCE = String(process.env.AI_PROVIDER || 'auto').trim().toLowerCase();

function extractTextContent(content: unknown): string {
  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') {
          return part;
        }

        if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') {
          return part.text;
        }

        return '';
      })
      .join('\n')
      .trim();
  }

  return '';
}

function extractFirstJsonBlock(text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Empty AI response');
  }

  const direct = trimmed.match(/^(\{[\s\S]*\}|\[[\s\S]*\])$/);
  if (direct) {
    return direct[1];
  }

  const fenceMatch = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/```\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }

  const start = Math.min(
    ...['{', '[']
      .map((token) => trimmed.indexOf(token))
      .filter((index) => index >= 0),
  );

  if (!Number.isFinite(start)) {
    throw new Error('AI response did not include JSON');
  }

  const opening = trimmed[start];
  const closing = opening === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let isEscaped = false;

  for (let index = start; index < trimmed.length; index += 1) {
    const character = trimmed[index];

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === '\\') {
        isEscaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === opening) {
      depth += 1;
    } else if (character === closing) {
      depth -= 1;
      if (depth === 0) {
        return trimmed.slice(start, index + 1);
      }
    }
  }

  throw new Error('Could not isolate JSON block from AI response');
}

function isProviderConfigured(provider: Exclude<AIProvider, 'fallback'>) {
  return provider === 'groq' ? Boolean(GROQ_API_KEY) : Boolean(NVIDIA_API_KEY);
}

function getProviderConfig(provider: Exclude<AIProvider, 'fallback'>) {
  if (provider === 'groq') {
    return {
      provider,
      apiUrl: GROQ_API_URL,
      model: GROQ_MODEL,
      apiKey: GROQ_API_KEY,
    };
  }

  return {
    provider,
    apiUrl: NVIDIA_API_URL,
    model: NVIDIA_MODEL,
    apiKey: NVIDIA_API_KEY,
  };
}

function getProviderPriority(): Array<Exclude<AIProvider, 'fallback'>> {
  const groqThenNvidia: Array<Exclude<AIProvider, 'fallback'>> = ['groq', 'nvidia'];
  const nvidiaThenGroq: Array<Exclude<AIProvider, 'fallback'>> = ['nvidia', 'groq'];

  if (AI_PROVIDER_PREFERENCE === 'groq') {
    return groqThenNvidia.filter((provider) => isProviderConfigured(provider));
  }

  if (AI_PROVIDER_PREFERENCE === 'nvidia') {
    return nvidiaThenGroq.filter((provider) => isProviderConfigured(provider));
  }

  return groqThenNvidia.filter((provider) => isProviderConfigured(provider));
}

export function isAIConfigured() {
  return getProviderPriority().length > 0;
}

export function getActiveAIProvider(): AIProvider {
  return getProviderPriority()[0] || 'fallback';
}

export function isNvidiaAIConfigured() {
  return isAIConfigured();
}

async function invokeTextWithProvider(provider: Exclude<AIProvider, 'fallback'>, messages: ChatMessage[], maxTokens: number, temperature: number) {
  const config = getProviderConfig(provider);
  const payload =
    provider === 'nvidia'
      ? {
          model: config.model,
          messages,
          max_tokens: maxTokens,
          temperature,
          top_p: 0.95,
          stream: false,
          chat_template_kwargs: { enable_thinking: true },
        }
      : {
          model: config.model,
          messages,
          max_tokens: maxTokens,
          temperature,
          top_p: 0.95,
          stream: false,
        };

  const response = await axios.post(config.apiUrl, payload, {
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    timeout: 30000,
  });

  return extractTextContent(response.data?.choices?.[0]?.message?.content);
}

async function invokeText(messages: ChatMessage[], maxTokens: number, temperature: number) {
  const providers = getProviderPriority();
  let lastError: unknown = null;

  for (const provider of providers) {
    try {
      const text = await invokeTextWithProvider(provider, messages, maxTokens, temperature);
      return { provider, text };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('No AI provider is configured');
}

async function invokeJson<T>(messages: ChatMessage[], maxTokens: number, temperature: number) {
  const result = await invokeText(messages, maxTokens, temperature);
  const json = extractFirstJsonBlock(result.text);
  return {
    provider: result.provider,
    data: JSON.parse(json) as T,
  };
}

export async function generateMealPlanWithAI(input: MealPlanAIInput) {
  return invokeJson<{
    coachNote: string;
    shoppingList: string[];
    days: Array<{
      day: number;
      meals: Array<{
        mealType: string;
        name: string;
        ingredients: Array<{ name: string; qty: number; unit: string }>;
        macros: { calories: number; protein: number; carbs: number; fat: number };
        prepTimeMin: number;
        recipeSteps: string[];
      }>;
    }>;
  }>(
    [
      {
        role: 'system',
        content:
          'You are a sports nutrition planner. Return only valid JSON. Build a practical 7-day plan with Indian grocery availability, realistic prep times, and macros close to the target.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          task: 'Generate a 7-day meal plan.',
          schema: {
            coachNote: 'string',
            shoppingList: ['string'],
            days: [
              {
                day: 1,
                meals: [
                  {
                    mealType: 'Breakfast',
                    name: 'string',
                    ingredients: [{ name: 'string', qty: 1, unit: 'g' }],
                    macros: { calories: 400, protein: 30, carbs: 45, fat: 12 },
                    prepTimeMin: 15,
                    recipeSteps: ['string'],
                  },
                ],
              },
            ],
          },
          requirements: {
            mealsPerDay: input.mealsPerDay,
            goal: input.goal,
            dietaryPreference: input.dietaryPreference,
            cuisinePreference: input.cuisinePreference,
            allergies: input.allergies || [],
            macroTargets: input.macros,
            notes: [
              'Keep the daily calories within plus or minus 8 percent of the target.',
              'Use clear meal names and 2 to 4 recipe steps.',
              'Each day must include exactly the requested number of meals.',
            ],
          },
        }),
      },
    ],
    3200,
    0.55,
  );
}

export async function generateDreamPhysiquePlanWithAI(input: DreamPhysiqueAIInput) {
  return invokeJson<{
    summary: string;
    estimatedWeeks: number;
    estimatedMonths: number;
    phases: Array<{
      name: string;
      durationWeeks: number;
      calorieTarget: string;
      focus: string;
      checkpoint: string;
    }>;
    trainingPriorities: string[];
    nutritionPriorities: string[];
    exerciseDemos: Array<{
      name: string;
      focus: string;
      formCue: string;
      movementPattern: 'squat' | 'hinge' | 'push' | 'pull' | 'lunge' | 'core';
      whyItHelps: string;
    }>;
  }>(
    [
      {
        role: 'system',
        content:
          'You are an evidence-based physique coach. Return only valid JSON with concise, realistic phases and priorities.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          task: 'Build a realistic physique roadmap.',
          schema: {
            summary: 'string',
            estimatedWeeks: 16,
            estimatedMonths: 4,
            phases: [
              {
                name: 'string',
                durationWeeks: 6,
                calorieTarget: 'string',
                focus: 'string',
                checkpoint: 'string',
              },
            ],
            trainingPriorities: ['string'],
            nutritionPriorities: ['string'],
            exerciseDemos: [
              {
                name: 'string',
                focus: 'string',
                formCue: 'string',
                movementPattern: 'squat',
                whyItHelps: 'string',
              },
            ],
          },
          profile: input,
          rules: [
            'Be realistic about timelines.',
            'Do not promise impossible fat loss rates.',
            'Keep 2 to 4 phases maximum.',
            'Each checklist item should be actionable and short.',
            'Provide exactly 4 to 6 exercise demos that match the physique goal.',
          ],
        }),
      },
    ],
    1800,
    0.45,
  );
}

export async function chatWithCoach(input: {
  messages: CoachChatMessage[];
  context?: {
    membershipPlan?: string;
    goal?: string;
  };
}) {
  const cleanedMessages = input.messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .slice(-14)
    .map((message) => ({
      role: message.role,
      content: String(message.content || '').slice(0, 3000),
    }))
    .filter((message) => message.content.trim().length > 0) as ChatMessage[];

  if (cleanedMessages.length === 0) {
    throw new Error('Provide at least one message to start the coach chat.');
  }

  const systemContext = [
    'You are FiTusion Coach, an expert fitness and nutrition assistant.',
    'Keep responses practical, supportive, and concise.',
    'Use clear sections when giving plans.',
    'Never promise medical outcomes and avoid unsafe guidance.',
    input.context?.membershipPlan ? `Membership plan: ${input.context.membershipPlan}` : '',
    input.context?.goal ? `Current user goal: ${input.context.goal}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const result = await invokeText(
    [
      {
        role: 'system',
        content: systemContext,
      },
      ...cleanedMessages,
    ],
    1500,
    0.55,
  );

  return {
    provider: result.provider,
    reply: result.text,
  };
}
