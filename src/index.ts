import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { datastore, Plan } from './db/firestore';
import { generateGeminiPlan, regenerateGeminiMeal, DayInput } from './services/gemini';
import { buildGroceryList } from './utils/grocery';
import { optimizeBudget } from './utils/budget';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

// In-memory IP rate limiter for AI calls
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
function ipRateLimit(windowMs: number, maxRequests: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = (req.headers['x-forwarded-for'] as string) || req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    
    let rateData = rateLimitMap.get(ip);
    if (!rateData || now > rateData.resetTime) {
      rateData = { count: 0, resetTime: now + windowMs };
    }
    
    rateData.count++;
    rateLimitMap.set(ip, rateData);
    
    if (rateData.count > maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    next();
  };
}

// Middleware to extract/set anonymous userId from Cookie or custom Header
app.use((req, res, next) => {
  const rawCookies = req.headers.cookie || '';
  const cookies = Object.fromEntries(
    rawCookies.split(';').map(c => {
      const parts = c.trim().split('=');
      return [parts[0], parts.slice(1).join('=')];
    })
  );
  
  let userId = cookies['userId'] || (req.headers['x-user-id'] as string);
  
  if (!userId) {
    // Generate a fresh anonymous userId
    userId = crypto.randomUUID();
    // Set cookie for 1 year
    res.setHeader('Set-Cookie', `userId=${userId}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  
  (req as any).userId = userId.trim();
  next();
});

// Middleware requiring userId
const requireUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const userId = (req as any).userId;
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized: Missing user identification.' });
  }
  next();
};

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API: Generate full cooking plan (Gemini + Pricing + Budget swap + Grocery builder)
app.post('/api/plan', requireUser, ipRateLimit(60000, 30), async (req, res) => {
  const input = req.body as DayInput;
  const userId = (req as any).userId;

  if (!input || !input.meals || !Array.isArray(input.meals) || input.meals.length === 0) {
    return res.status(400).json({ error: 'Invalid or missing day input preferences.' });
  }

  try {
    // 1. Generate core meal suggestions using Gemini
    const rawMeals = await generateGeminiPlan(input);
    if (!rawMeals || rawMeals.length === 0) {
      return res.status(500).json({ error: 'Failed to generate plan from AI.' });
    }

    // Convert pantry keys to normalized format
    const pantryKeys = (input.pantry || []).map((p: string) => p.toLowerCase().trim().replace(/[\s\-\.]+/g, '_'));

    // 2. Perform pricing, conversion and budget substitutions in code
    const optimizeResult = optimizeBudget(
      rawMeals,
      input.budgetInr,
      pantryKeys,
      input.diet,
      input.allergies,
      input.exclusions
    );

    // 3. Compile grocery buy list and flag leftover pack sizes
    const groceryListResult = buildGroceryList(optimizeResult.meals, pantryKeys);

    // 4. Create and persist Plan object
    const planId = crypto.randomUUID();
    const plan: Plan = {
      id: planId,
      userId,
      createdAt: new Date().toISOString(),
      input,
      meals: optimizeResult.meals,
      groceryList: groceryListResult.aisles,
      staplesToCheck: groceryListResult.staplesToCheck,
      totalCostInr: groceryListResult.totalCostInr,
      budgetInr: input.budgetInr,
      feasible: optimizeResult.feasible,
      appliedBudgetSwaps: optimizeResult.appliedBudgetSwaps
    };

    await datastore.savePlan(userId, plan);

    res.json({ success: true, plan });
  } catch (err) {
    console.error('Error generating plan:', err);
    res.status(500).json({ error: 'Failed to process kitchen plan.' });
  }
});

// API: Swap a single slot (Regenerate meal, re-price and optimize)
app.post('/api/swap-meal', requireUser, ipRateLimit(60000, 30), async (req, res) => {
  const { input, slot, previousDishName, currentMeals, planId } = req.body;
  const userId = (req as any).userId;

  if (!input || !slot || !previousDishName || !Array.isArray(currentMeals)) {
    return res.status(400).json({ error: 'Invalid swap meal parameters.' });
  }

  try {
    // 1. Fetch single alternative suggestion from Gemini
    const newRawMeal = await regenerateGeminiMeal(input, slot, previousDishName);
    if (!newRawMeal) {
      return res.status(500).json({ error: 'Failed to swap meal from AI.' });
    }

    // 2. Map and update slots
    const updatedRawMeals = currentMeals.map(m => {
      if (m.slot === slot) {
        return {
          slot: newRawMeal.slot,
          name: newRawMeal.name,
          servings: newRawMeal.servings,
          prepTimeMin: newRawMeal.prepTimeMin,
          ingredients: newRawMeal.ingredients,
          steps: newRawMeal.steps,
          swaps: newRawMeal.swaps
        };
      }
      return m;
    });

    const pantryKeys = (input.pantry || []).map((p: string) => p.toLowerCase().trim().replace(/[\s\-\.]+/g, '_'));

    // 3. Re-run budget optimization on the new merged meal plan
    const optimizeResult = optimizeBudget(
      updatedRawMeals,
      input.budgetInr,
      pantryKeys,
      input.diet,
      input.allergies,
      input.exclusions
    );

    // 4. Re-compile grocery list
    const groceryListResult = buildGroceryList(optimizeResult.meals, pantryKeys);

    // 5. Update saved plan in datastore
    const targetPlanId = planId || crypto.randomUUID();
    const plan: Plan = {
      id: targetPlanId,
      userId,
      createdAt: new Date().toISOString(),
      input,
      meals: optimizeResult.meals,
      groceryList: groceryListResult.aisles,
      staplesToCheck: groceryListResult.staplesToCheck,
      totalCostInr: groceryListResult.totalCostInr,
      budgetInr: input.budgetInr,
      feasible: optimizeResult.feasible,
      appliedBudgetSwaps: optimizeResult.appliedBudgetSwaps
    };

    await datastore.savePlan(userId, plan);

    res.json({ success: true, plan });
  } catch (err) {
    console.error('Error swapping meal:', err);
    res.status(500).json({ error: 'Failed to swap meal.' });
  }
});

// API: Save custom edits of the plan
app.post('/api/save', requireUser, async (req, res) => {
  const plan = req.body as Plan;
  const userId = (req as any).userId;

  if (!plan || !plan.id) {
    return res.status(400).json({ error: 'Invalid plan object.' });
  }

  try {
    plan.userId = userId;
    await datastore.savePlan(userId, plan);
    res.json({ success: true });
  } catch (err) {
    console.error('Error saving plan:', err);
    res.status(550).json({ error: 'Failed to save plan.' });
  }
});

// API: Load a saved plan
app.get('/api/plan/:id', requireUser, async (req, res) => {
  const userId = (req as any).userId;
  const planId = req.params.id;

  try {
    const plan = await datastore.getPlan(userId, planId);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found.' });
    }
    res.json({ plan });
  } catch (err) {
    console.error('Error loading plan:', err);
    res.status(500).json({ error: 'Failed to load plan.' });
  }
});

// Serve frontend static files from client/dist
const distPath = path.join(__dirname, '../client/dist');
app.use(express.static(distPath));

// Fallback all other routes to React SPA index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export default app;
