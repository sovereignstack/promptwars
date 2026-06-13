import { useState, useEffect } from 'react';
import { DaySetup } from './components/DaySetup';
import type { DayInput } from './components/DaySetup';
import { PlanView } from './components/PlanView';
import type { PlanData, Meal } from './components/PlanView';
import { CookMode } from './components/CookMode';
import { GroceryList } from './components/GroceryList';
import { buildGroceryList } from './utils/grocery';
import { WifiOff, ShieldAlert, Sparkles } from 'lucide-react';

type ScreenState = 'setup' | 'plan' | 'cook' | 'grocery';

function App() {
  const [screen, setScreen] = useState<ScreenState>('setup');
  const [plan, setPlan] = useState<PlanData | null>(null);
  const [activeMeal, setActiveMeal] = useState<Meal | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [swappingSlot, setSwappingSlot] = useState<'breakfast' | 'lunch' | 'dinner' | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Try to restore plan from cache if present
    const cachedPlan = localStorage.getItem('current_kitchen_plan');
    if (cachedPlan) {
      try {
        const parsed = JSON.parse(cachedPlan);
        setPlan(parsed);
        setScreen('plan');
      } catch (err) {
        console.warn('Failed to parse cached plan:', err);
      }
    }

    // Capture PWA Install trigger
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if app is already run in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const triggerInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  const handleGeneratePlan = async (input: DayInput) => {
    if (!isOnline) {
      setError('You are currently offline. Generation requires internet connectivity.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to generate plan.');
      }

      const data = await response.json();
      setPlan(data.plan);
      localStorage.setItem('current_kitchen_plan', JSON.stringify(data.plan));
      setScreen('plan');
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwapMeal = async (slot: 'breakfast' | 'lunch' | 'dinner') => {
    if (!isOnline) {
      setError('Regeneration requires active network connection.');
      return;
    }
    if (!plan) return;

    const mealToSwap = plan.meals.find(m => m.slot === slot);
    if (!mealToSwap) return;

    setSwappingSlot(slot);
    setError(null);

    try {
      const response = await fetch('/api/swap-meal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: plan.input,
          slot,
          previousDishName: mealToSwap.name,
          currentMeals: plan.meals.map(m => ({
            slot: m.slot,
            name: m.name,
            servings: m.servings,
            prepTimeMin: m.prepTimeMin,
            ingredients: m.ingredients.map(i => ({ name: i.name, quantity: i.quantity, unit: i.unit })),
            steps: m.steps,
            swaps: m.swaps
          })),
          planId: plan.id
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to swap meal.');
      }

      const data = await response.json();
      setPlan(data.plan);
      localStorage.setItem('current_kitchen_plan', JSON.stringify(data.plan));
    } catch (err: any) {
      setError(err.message || 'Failed to swap meal. Try again.');
    } finally {
      setSwappingSlot(null);
    }
  };

  const handleStartCooking = (meal: Meal) => {
    setActiveMeal(meal);
    setScreen('cook');
  };

  const handleGoToGrocery = () => {
    setScreen('grocery');
  };

  const handleBackToPlan = () => {
    setScreen('plan');
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to discard your current plan?')) {
      localStorage.removeItem('current_kitchen_plan');
      setPlan(null);
      setScreen('setup');
    }
  };

  // Compile full local grocery data object based on current state (works fully offline)
  const getOfflineGroceryData = () => {
    if (!plan) return { aisles: [], staplesToCheck: [], totalCostInr: 0 };
    const pantryKeys = (plan.input?.pantry || []).map((p: string) => p.toLowerCase().trim().replace(/[\s\-\.]+/g, '_'));
    return buildGroceryList(plan.meals, pantryKeys);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Top Banner (Install PWA / Offline Warning) */}
      <header className="sticky top-0 z-50 w-full space-y-1">
        {/* Offline Warning Banner */}
        {!isOnline && (
          <div className="bg-rose-600/90 text-white text-xs font-bold text-center py-2.5 px-4 flex items-center justify-center gap-2 backdrop-blur-md transition-all">
            <WifiOff size={14} />
            <span>You are currently offline. Checklist updates work, but plan generation is disabled.</span>
          </div>
        )}

        {/* Install App Alert */}
        {deferredPrompt && !isInstalled && (
          <div className="bg-emerald-500 text-slate-950 text-xs font-bold text-center py-2 px-4 flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5">
              <Sparkles size={14} className="fill-current" /> Add "Today's Kitchen Plan" to your Home Screen for offline access!
            </span>
            <button
              onClick={triggerInstall}
              className="py-1 px-3 bg-slate-950 text-emerald-400 rounded-lg text-[10px] font-black uppercase hover:bg-slate-900 transition-colors"
            >
              Install App
            </button>
          </div>
        )}
      </header>

      {/* Main Body */}
      <main className="flex-grow py-8 px-4 md:px-8 max-w-7xl mx-auto w-full">
        {/* Display Error Message */}
        {error && (
          <div className="glass-panel border-rose-500/30 bg-rose-950/10 rounded-2xl p-4 mb-6 flex items-center gap-3 text-sm text-rose-400">
            <ShieldAlert size={20} className="shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-slate-400 hover:text-slate-200 font-bold">✕</button>
          </div>
        )}

        {/* Dynamic Screen Transitions */}
        {screen === 'setup' && (
          <DaySetup onSubmit={handleGeneratePlan} loading={loading} />
        )}

        {screen === 'plan' && plan && (
          <PlanView
            plan={plan}
            onSwapMeal={handleSwapMeal}
            onStartCooking={handleStartCooking}
            onGoToGrocery={handleGoToGrocery}
            onBack={handleReset}
            swappingSlot={swappingSlot}
          />
        )}

        {screen === 'cook' && activeMeal && (
          <CookMode meal={activeMeal} onClose={handleBackToPlan} />
        )}

        {screen === 'grocery' && plan && (
          <GroceryList groceryData={getOfflineGroceryData()} onClose={handleBackToPlan} />
        )}
      </main>

      {/* Footer */}
      <footer className="w-full text-center py-6 border-t border-slate-900 bg-slate-950/80 text-xs text-slate-500">
        <p>© 2026 Today's Kitchen Plan • Installable PWA with offline cooking guide</p>
      </footer>
    </div>
  );
}

export default App;
