import React from 'react';
import { Clock, Users, IndianRupee, ArrowLeftRight, CheckSquare, Sparkles, AlertTriangle, Play } from 'lucide-react';
import type { PricedIngredient } from '../utils/pricing';
import type { SwapRecord } from '../utils/budget';

export interface Meal {
  slot: 'breakfast' | 'lunch' | 'dinner';
  name: string;
  servings: number;
  prepTimeMin: number;
  ingredients: PricedIngredient[];
  steps: { text: string; timerSeconds: number | null }[];
  swaps: SwapRecord[];
  costInr: number;
}

export interface PlanData {
  id?: string;
  input?: any;
  meals: Meal[];
  totalCostInr: number;
  budgetInr: number;
  feasible: boolean;
  appliedBudgetSwaps: SwapRecord[];
}

interface PlanViewProps {
  plan: PlanData;
  onSwapMeal: (slot: 'breakfast' | 'lunch' | 'dinner') => void;
  onStartCooking: (meal: Meal) => void;
  onGoToGrocery: () => void;
  onBack: () => void;
  swappingSlot: string | null;
}

export const PlanView: React.FC<PlanViewProps> = ({
  plan,
  onSwapMeal,
  onStartCooking,
  onGoToGrocery,
  onBack,
  swappingSlot
}) => {
  const percentUsed = Math.min(100, Math.round((plan.totalCostInr / plan.budgetInr) * 100));
  const isCloseToBudget = percentUsed >= 85 && percentUsed <= 100;
  const isOverBudget = !plan.feasible;

  // Calculate savings from budget swaps
  const totalSavings = plan.appliedBudgetSwaps.reduce((sum, s) => sum + s.deltaInr, 0);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 p-4 md:p-0">
      {/* Header and Back Link */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBack}
            className="text-xs font-semibold text-slate-400 hover:text-emerald-400 flex items-center gap-1 focus:outline-none transition-colors"
          >
            ← Back to Day Setup
          </button>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100 flex items-center gap-2 pt-1">
            <Sparkles size={24} className="text-emerald-400" /> Today's Cooking Plan
          </h1>
        </div>
        <button
          onClick={onGoToGrocery}
          className="py-3 px-6 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <CheckSquare size={16} /> View Grocery Checklist
        </button>
      </div>

      {/* Budget Meter */}
      <div className="glass-panel rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex justify-between items-center">
          <div className="space-y-0.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Budget Progress Meter</h2>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-100">₹{plan.totalCostInr}</span>
              <span className="text-xs text-slate-500">used of ₹{plan.budgetInr} limit</span>
            </div>
          </div>
          <div>
            {isOverBudget ? (
              <span className="inline-flex items-center gap-1 py-1.5 px-3 rounded-xl bg-rose-500/20 border border-rose-500 text-rose-300 text-xs font-bold">
                <AlertTriangle size={14} /> Over Budget (Gap: ₹{Math.round((plan.totalCostInr - plan.budgetInr) * 100) / 100})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 py-1.5 px-3 rounded-xl bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs font-bold">
                ✓ Feasible Budget
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden">
          <div
            style={{ width: `${percentUsed}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              isOverBudget
                ? 'bg-rose-500'
                : isCloseToBudget
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
          />
        </div>

        {/* Applied Swaps & Savings banner */}
        {plan.appliedBudgetSwaps.length > 0 && (
          <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/40 space-y-2 text-xs text-slate-300">
            <div className="font-bold text-emerald-400 flex items-center gap-1">
              🎉 Cost-saving adjustments applied (Saved ₹{totalSavings}!):
            </div>
            <ul className="list-disc pl-4 space-y-1">
              {plan.appliedBudgetSwaps.map((swap, idx) => (
                <li key={idx}>
                  Swapped <span className="font-semibold capitalize">{swap.ingredient.replace(/_/g, ' ')}</span> to{' '}
                  <span className="font-semibold text-emerald-400 capitalize">{swap.alternative.replace(/_/g, ' ')}</span> (saved ₹{swap.deltaInr})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Meals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plan.meals.map((meal) => {
          const isSwapping = swappingSlot === meal.slot;
          
          return (
            <div key={meal.slot} className="glass-card rounded-2xl flex flex-col justify-between overflow-hidden relative border border-slate-800">
              
              {/* Card Header */}
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-slate-900 text-emerald-400 tracking-wider">
                    {meal.slot}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-slate-400 font-semibold">
                    <Clock size={12} /> {meal.prepTimeMin} mins
                  </div>
                </div>

                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-slate-100 leading-tight">
                    {meal.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="flex items-center gap-0.5"><Users size={12} /> {meal.servings} servings</span>
                    <span>•</span>
                    <span className="flex items-center text-emerald-400 font-bold">
                      <IndianRupee size={12} /> {meal.costInr}
                    </span>
                  </div>
                </div>

                {/* Ingredients Inline List */}
                <div className="space-y-1 pt-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ingredients</span>
                  <ul className="space-y-1 max-h-40 overflow-y-auto text-xs text-slate-300 pr-1">
                    {meal.ingredients.map((ing, idx) => (
                      <li key={idx} className="flex justify-between items-center py-0.5 border-b border-slate-800/50">
                        <span className="capitalize flex items-center gap-1">
                          {ing.name}
                          {ing.inPantry && (
                            <span className="text-[10px] bg-emerald-950 text-emerald-400 font-bold px-1.5 py-0.2 rounded-md">Pantry</span>
                          )}
                          {ing.isStaple && (
                            <span className="text-[10px] bg-slate-800 text-slate-400 font-bold px-1.5 py-0.2 rounded-md">Staple</span>
                          )}
                          {ing.isUnmatched && (
                            <span className="text-[10px] bg-rose-950 text-rose-400 font-bold px-1.5 py-0.2 rounded-md" title="Default price applied">Est.</span>
                          )}
                        </span>
                        <span className="text-slate-400 font-medium">{ing.quantity} {ing.unit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-900/40 border-t border-slate-800/50 flex gap-2">
                <button
                  onClick={() => onSwapMeal(meal.slot)}
                  disabled={isSwapping}
                  className="flex-1 py-2 px-3 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 transition-all"
                >
                  <ArrowLeftRight size={12} />
                  {isSwapping ? 'Swapping...' : 'Swap Meal'}
                </button>
                <button
                  onClick={() => onStartCooking(meal)}
                  className="flex-1 py-2 px-3 bg-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <Play size={12} className="fill-current" />
                  Cook Mode
                </button>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
};
