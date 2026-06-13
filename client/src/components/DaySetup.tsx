import React, { useState } from 'react';
import { Sparkles, Users, Clock, Flame, Coins, ShieldAlert, Ban, Info, Plus, X } from 'lucide-react';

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

interface DaySetupProps {
  onSubmit: (input: DayInput) => void;
  loading: boolean;
}

const COMMON_ALLERGIES = ['Dairy', 'Nuts', 'Wheat', 'Eggs', 'Seafood', 'Soy'];
const POPULAR_PANTRY = ['onion', 'tomato', 'potato', 'rice', 'wheat_flour', 'cooking_oil', 'salt', 'milk', 'curd', 'garlic', 'ginger'];

export const DaySetup: React.FC<DaySetupProps> = ({ onSubmit, loading }) => {
  const [numPeople, setNumPeople] = useState<number>(2);
  const [cookTime, setCookTime] = useState<'quick' | 'medium' | 'elaborate'>('medium');
  const [energy, setEnergy] = useState<'low' | 'medium' | 'high'>('medium');
  const [diet, setDiet] = useState<'veg' | 'nonveg' | 'vegan' | 'jain' | 'eggetarian'>('veg');
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);
  const [customExclusion, setCustomExclusion] = useState<string>('');
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [budgetInr, setBudgetInr] = useState<number>(300);
  const [pantry, setPantry] = useState<string[]>(['salt', 'cooking_oil']);
  const [customPantry, setCustomPantry] = useState<string>('');
  const [recentMealInput, setRecentMealInput] = useState<string>('');
  const [recentMeals, setRecentMeals] = useState<string[]>([]);
  const [selectedMeals, setSelectedMeals] = useState<('breakfast' | 'lunch' | 'dinner')[]>([
    'breakfast',
    'lunch',
    'dinner',
  ]);

  const toggleAllergy = (allergy: string) => {
    setSelectedAllergies(prev =>
      prev.includes(allergy) ? prev.filter(a => a !== allergy) : [...prev, allergy]
    );
  };

  const handleAddExclusion = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (customExclusion.trim()) {
      const clean = customExclusion.trim().toLowerCase();
      if (!exclusions.includes(clean)) {
        setExclusions(prev => [...prev, clean]);
      }
      setCustomExclusion('');
    }
  };

  const removeExclusion = (item: string) => {
    setExclusions(prev => prev.filter(i => i !== item));
  };

  const togglePantry = (item: string) => {
    setPantry(prev =>
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const handleAddCustomPantry = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (customPantry.trim()) {
      const clean = customPantry.trim().toLowerCase().replace(/\s+/g, '_');
      if (!pantry.includes(clean)) {
        setPantry(prev => [...prev, clean]);
      }
      setCustomPantry('');
    }
  };

  const handleAddRecentMeal = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (recentMealInput.trim()) {
      const clean = recentMealInput.trim();
      if (!recentMeals.includes(clean)) {
        setRecentMeals(prev => [...prev, clean]);
      }
      setRecentMealInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, type: 'pantry' | 'exclusion' | 'recent') => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (type === 'pantry') {
        handleAddCustomPantry();
      } else if (type === 'exclusion') {
        handleAddExclusion();
      } else if (type === 'recent') {
        handleAddRecentMeal();
      }
    }
  };

  const toggleMeal = (meal: 'breakfast' | 'lunch' | 'dinner') => {
    setSelectedMeals(prev =>
      prev.includes(meal)
        ? prev.length > 1
          ? prev.filter(m => m !== meal)
          : prev
        : [...prev, meal]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      numPeople,
      cookTime,
      energy,
      diet,
      allergies: selectedAllergies,
      exclusions,
      budgetInr,
      pantry,
      recentMeals,
      meals: selectedMeals,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-4xl mx-auto space-y-8 p-4 md:p-0">
      {/* Header Banner */}
      <div className="text-center md:text-left space-y-3 pb-4">
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400 bg-clip-text text-transparent">
          Today's Kitchen Plan
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-2xl">
          Enter your availability, budget, and pantry details to generate a customized cooking plan with checkable steps, timers, and grocery checklist.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Preferences */}
        <div className="space-y-6">
          {/* Servings & Meals */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <Users size={20} /> Group size & Meals
            </h2>
            
            <div className="space-y-2">
              <label htmlFor="numPeople" className="block text-sm font-medium text-slate-300">
                Number of people (Servings): <span className="text-emerald-400 font-bold">{numPeople}</span>
              </label>
              <input
                id="numPeople"
                type="range"
                min="1"
                max="10"
                value={numPeople}
                onChange={(e) => setNumPeople(parseInt(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-800 appearance-none focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>1 Person</span>
                <span>10 People</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-sm font-medium text-slate-300">Meals to plan:</span>
              <div className="flex gap-3">
                {(['breakfast', 'lunch', 'dinner'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMeal(m)}
                    className={`flex-1 py-2 px-3 rounded-xl border text-sm font-semibold capitalize transition-all ${
                      selectedMeals.includes(m)
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Time & Energy */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <Clock size={20} /> Effort Available
            </h2>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-300">Time available:</span>
              <div className="grid grid-cols-3 gap-2">
                {(['quick', 'medium', 'elaborate'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCookTime(t)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-all ${
                      cookTime === t
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {t === 'quick' ? '< 20m' : t === 'medium' ? '20-45m' : '45m+'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-sm font-medium text-slate-300 flex items-center gap-1">
                <Flame size={14} className="text-amber-500" /> Energy level:
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as const).map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setEnergy(e)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold capitalize transition-all ${
                      energy === e
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Budget Feasibility */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <Coins size={20} /> Budget Limit
            </h2>
            <div className="space-y-2">
              <label htmlFor="budgetInr" className="block text-sm font-medium text-slate-300 flex justify-between">
                <span>Maximum Day Budget:</span>
                <span className="text-emerald-400 font-extrabold text-base">₹{budgetInr}</span>
              </label>
              <input
                id="budgetInr"
                type="range"
                min="100"
                max="1500"
                step="50"
                value={budgetInr}
                onChange={(e) => setBudgetInr(parseInt(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-800 appearance-none focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>₹100 (Thrifty)</span>
                <span>₹1500 (Feast)</span>
              </div>
              <p className="text-xs text-slate-400 italic flex items-center gap-1 pt-1">
                <Info size={12} className="shrink-0" />
                Note: Pantry items & staple seasonings are treated as ₹0 cost.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Dietary, Allergies, Pantry */}
        <div className="space-y-6">
          {/* Diet & Allergies */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <ShieldAlert size={20} /> Diet & Allergies
            </h2>

            <div className="space-y-2">
              <label htmlFor="diet" className="block text-sm font-medium text-slate-300">Diet Preference:</label>
              <select
                id="diet"
                value={diet}
                onChange={(e) => setDiet(e.target.value as any)}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="veg">Vegetarian (Veg)</option>
                <option value="nonveg">Non-Vegetarian (Non-Veg)</option>
                <option value="vegan">Vegan</option>
                <option value="jain">Jain (No root veg, onion, garlic)</option>
                <option value="eggetarian">Eggetarian</option>
              </select>
            </div>

            <div className="space-y-2 pt-2">
              <span className="block text-sm font-medium text-slate-300">Allergies (Excludes matching ingredients):</span>
              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGIES.map((allergy) => (
                  <button
                    key={allergy}
                    type="button"
                    onClick={() => toggleAllergy(allergy)}
                    className={`py-1.5 px-3 rounded-full text-xs font-semibold border transition-all ${
                      selectedAllergies.includes(allergy)
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {allergy}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Exclusions */}
            <div className="space-y-2 pt-2">
              <label htmlFor="exclusions-input" className="block text-sm font-medium text-slate-300">Custom ingredient exclusions:</label>
              <div className="flex gap-2">
                <input
                  id="exclusions-input"
                  type="text"
                  placeholder="e.g. ginger, coriander"
                  value={customExclusion}
                  onChange={(e) => setCustomExclusion(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, 'exclusion')}
                  className="flex-grow rounded-xl bg-slate-900 border border-slate-800 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddExclusion}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 text-sm font-bold flex items-center justify-center"
                >
                  <Plus size={16} />
                </button>
              </div>

              {exclusions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {exclusions.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 py-1 px-2.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium capitalize"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeExclusion(item)}
                        className="text-slate-500 hover:text-slate-300 focus:outline-none"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Pantry Stock */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <Ban size={20} /> Pantry Inventory (₹0 Cost)
            </h2>
            <p className="text-xs text-slate-400">
              Select items you already have on-hand. We will exclude their cost from calculations.
            </p>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {POPULAR_PANTRY.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => togglePantry(item)}
                  className={`py-1.5 px-3 rounded-xl border text-xs font-semibold capitalize transition-all ${
                    pantry.includes(item)
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {item.replace(/_/g, ' ')}
                </button>
              ))}
            </div>

            {/* Custom Pantry Items List */}
            {pantry.filter(item => !POPULAR_PANTRY.includes(item)).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/40">
                {pantry.filter(item => !POPULAR_PANTRY.includes(item)).map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 py-1 px-2.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium capitalize"
                  >
                    {item.replace(/_/g, ' ')}
                    <button
                      type="button"
                      onClick={() => togglePantry(item)}
                      className="text-emerald-500 hover:text-emerald-300 focus:outline-none"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Custom Pantry Items */}
            <div className="space-y-2 pt-2">
              <label htmlFor="custom-pantry-input" className="block text-sm font-medium text-slate-300">Add other pantry item:</label>
              <div className="flex gap-2">
                <input
                  id="custom-pantry-input"
                  type="text"
                  placeholder="e.g. paneer, moong_dal"
                  value={customPantry}
                  onChange={(e) => setCustomPantry(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, 'pantry')}
                  className="flex-grow rounded-xl bg-slate-900 border border-slate-800 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPantry}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 text-sm font-bold flex items-center justify-center"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Recent Meals to Avoid */}
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
              <Ban size={20} /> Exclude Recent Dishes
            </h2>
            <p className="text-xs text-slate-400">
              List meals you ate recently to ensure Gemini generates different recipes.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Khichdi, Idli Sambar"
                value={recentMealInput}
                onChange={(e) => setRecentMealInput(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, 'recent')}
                className="flex-grow rounded-xl bg-slate-900 border border-slate-800 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleAddRecentMeal}
                className="py-2 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 text-sm font-bold flex items-center justify-center"
              >
                <Plus size={16} />
              </button>
            </div>
            {recentMeals.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {recentMeals.map((meal) => (
                  <span
                    key={meal}
                    className="inline-flex items-center gap-1 py-1 px-2.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-medium"
                  >
                    {meal}
                    <button
                      type="button"
                      onClick={() => setRecentMeals(prev => prev.filter(m => m !== meal))}
                      className="text-slate-500 hover:text-slate-300 focus:outline-none"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-center pt-4">
        <button
          type="submit"
          disabled={loading}
          className="w-full md:w-auto md:px-12 py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 text-slate-950 hover:from-emerald-400 hover:to-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed font-extrabold rounded-2xl text-lg shadow-xl shadow-emerald-950/20 tracking-wide transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-slate-950" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Crafting Kitchen Plan...
            </>
          ) : (
            <>
              <Sparkles size={22} className="fill-current" />
              Generate My Kitchen Plan
            </>
          )}
        </button>
      </div>
    </form>
  );
};
