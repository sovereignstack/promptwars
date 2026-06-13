import { GoogleGenAI } from '@google/genai';
import { INGREDIENTS } from '../data/ingredients';

// Initialize SDK: if GEMINI_API_KEY env is set, use it. Otherwise, use Vertex AI mode.
let ai: GoogleGenAI;
const project = process.env.GCP_PROJECT_ID || 'promptwars-499219';

if (process.env.GEMINI_API_KEY) {
  console.log('Gemini: Initializing Developer API client with API Key.');
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.log(`Gemini: Initializing Vertex AI client for project ${project} in us-central1.`);
  ai = new GoogleGenAI({
    vertexai: true,
    project: project,
    location: 'us-central1'
  });
}

const MODEL_NAME = 'gemini-2.5-flash';

export interface DayInput {
  numPeople: number;
  cookTime: 'quick' | 'medium' | 'elaborate';
  energy: 'low' | 'medium' | 'high';
  diet: 'veg' | 'nonveg' | 'vegan' | 'jain' | 'eggetarian';
  allergies: string[];
  exclusions: string[];
  budgetInr: number;
  pantry: string[];
  recentMeals: string[];
  meals: ('breakfast' | 'lunch' | 'dinner')[];
}

export interface RawIngredient {
  name: string;
  quantity: number;
  unit: 'g' | 'kg' | 'ml' | 'l' | 'item' | 'dozen';
}

export interface RawStep {
  text: string;
  timerSeconds: number | null;
}

export interface RawSwap {
  ingredient: string;
  alternative: string;
  reason: 'diet' | 'allergy' | 'pantry';
}

export interface RawMeal {
  slot: 'breakfast' | 'lunch' | 'dinner';
  name: string;
  servings: number;
  prepTimeMin: number;
  ingredients: RawIngredient[];
  steps: RawStep[];
  swaps: RawSwap[];
}

/**
 * Strips markdown fences from a code block output if present.
 */
function cleanJsonResponse(text: string): string {
  return text
    .replace(/^```json\s*/i, '')
    .replace(/```$/, '')
    .trim();
}

/**
 * Builds the catalog list injection string.
 */
function getCatalogInjectionText(): string {
  return Object.keys(INGREDIENTS).join(', ');
}

/**
 * Generates a full meal plan (Breakfast, Lunch, Dinner).
 */
export async function generateGeminiPlan(input: DayInput): Promise<RawMeal[]> {
  const catalogKeys = getCatalogInjectionText();
  
  const prompt = `You are a professional meal-planning engine for a home cook in India.
Given the user's day preferences, generate a personal day cooking plan for the requested meals: ${input.meals.join(', ')}.

Catalog of priced ingredients (use these names EXACTLY in lowercase in the "ingredients" list wherever possible):
[ ${catalogKeys} ]

User Input Constraints:
- Servings: Scale ingredient quantities exactly for ${input.numPeople} people.
- Diet preference: "${input.diet}"
  * Hard rules:
    - veg: No chicken, mutton, fish, or beef. No eggs.
    - nonveg: Allows any meat/egg.
    - vegan: No meat, eggs, milk, curd, paneer, or any dairy.
    - jain: No meat, egg, onion, garlic, or root vegetables (like potato).
    - eggetarian: No meat, but eggs and dairy are allowed.
- Allergies: Exclude any ingredients related to: ${input.allergies.join(', ') || 'none'}.
- Excluded ingredients: Do not use or mention these ingredients: ${input.exclusions.join(', ') || 'none'}.
- Available pantry items: Prefer using these items if possible (since they are on hand): ${input.pantry.join(', ') || 'none'}.
- Cook Time available: "${input.cookTime}" (quick: ~15-20 min simple dishes, medium: ~30 min, elaborate: 45 min+).
- Energy level: "${input.energy}" (fewer steps / less prep effort when energy is low).
- Recent dishes to avoid: Do not repeat these dishes: ${input.recentMeals.join(', ') || 'none'}.

Response Format:
Return ONLY a valid JSON array of objects (no markdown, no prefix, no trailing comments). Each object must strictly match this structure:
{
  "slot": "breakfast" | "lunch" | "dinner",
  "name": "Name of Indian Dish (e.g. Rava Upma, Chana Masala, Egg Bhurji)",
  "servings": ${input.numPeople},
  "prepTimeMin": number (estimation of total active time),
  "ingredients": [
    {
      "name": "ingredient name (e.g. onion, tomato, paneer, or plain text if not in catalog)",
      "quantity": number,
      "unit": "g" | "kg" | "ml" | "l" | "item" | "dozen"
    }
  ],
  "steps": [
    {
      "text": "Detailed instruction step",
      "timerSeconds": number | null (Provide integer seconds if step involves waiting: boil, simmer, rest, soak, bake. Otherwise null)
    }
  ],
  "swaps": [
    {
      "ingredient": "original ingredient name",
      "alternative": "dietary/allergy/pantry replacement name",
      "reason": "diet" | "allergy" | "pantry"
    }
  ]
}

Ensure the output is valid JSON and contains only the array.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text?.trim() || '[]';
    const cleanText = cleanJsonResponse(text);
    const parsed = JSON.parse(cleanText) as RawMeal[];
    if (!Array.isArray(parsed)) return [];

    return parsed;
  } catch (err) {
    console.error('Failed to generate Gemini plan:', err);
    return [];
  }
}

/**
 * Regenerates a single meal for a slot, avoiding the previous dish.
 */
export async function regenerateGeminiMeal(
  input: DayInput,
  slot: 'breakfast' | 'lunch' | 'dinner',
  previousDishName: string
): Promise<RawMeal | null> {
  const catalogKeys = getCatalogInjectionText();
  
  const prompt = `You are a professional meal-planning engine for a home cook in India.
Generate a single, different meal for the slot "${slot}".
Suggest a DIFFERENT dish from "${previousDishName}" for this slot.

Catalog of priced ingredients (use these names EXACTLY in lowercase in the "ingredients" list wherever possible):
[ ${catalogKeys} ]

User Input Constraints:
- Servings: Scale ingredient quantities exactly for ${input.numPeople} people.
- Diet preference: "${input.diet}"
  * Hard rules:
    - veg: No chicken, mutton, fish, or beef. No eggs.
    - nonveg: Allows any meat/egg.
    - vegan: No meat, eggs, milk, curd, paneer, or any dairy.
    - jain: No meat, egg, onion, garlic, or root vegetables (like potato).
    - eggetarian: No meat, but eggs and dairy are allowed.
- Allergies: Exclude any ingredients related to: ${input.allergies.join(', ') || 'none'}.
- Excluded ingredients: Do not use or mention these ingredients: ${input.exclusions.join(', ') || 'none'}.
- Available pantry items: Prefer using these items if possible (since they are on hand): ${input.pantry.join(', ') || 'none'}.
- Cook Time available: "${input.cookTime}" (quick: ~15-20 min simple dishes, medium: ~30 min, elaborate: 45 min+).
- Energy level: "${input.energy}" (fewer steps / less prep effort when energy is low).
- Recent dishes to avoid: Do not repeat these dishes: ${previousDishName}, ${input.recentMeals.join(', ') || 'none'}.

Response Format:
Return ONLY a valid JSON object (no markdown, no prefix, no trailing comments). The object must strictly match this structure:
{
  "slot": "${slot}",
  "name": "Name of Different Indian Dish",
  "servings": ${input.numPeople},
  "prepTimeMin": number,
  "ingredients": [
    {
      "name": "ingredient name",
      "quantity": number,
      "unit": "g" | "kg" | "ml" | "l" | "item" | "dozen"
    }
  ],
  "steps": [
    {
      "text": "Detailed step",
      "timerSeconds": number | null
    }
  ],
  "swaps": [
    {
      "ingredient": "original ingredient name",
      "alternative": "dietary/allergy/pantry replacement name",
      "reason": "diet" | "allergy" | "pantry"
    }
  ]
}

Ensure the output is valid JSON and contains only the single object.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text?.trim() || '{}';
    const cleanText = cleanJsonResponse(text);
    const parsed = JSON.parse(cleanText) as RawMeal;
    
    if (parsed && parsed.name && parsed.ingredients) {
      return parsed;
    }
    return null;
  } catch (err) {
    console.error(`Failed to regenerate Gemini meal for slot ${slot}:`, err);
    return null;
  }
}
