import React, { useState } from 'react';
import { ChevronLeft, ShoppingCart, Check, Info } from 'lucide-react';
import type { GroceryListResult, GroceryItem, AisleGroup } from '../utils/grocery';

interface GroceryListProps {
  groceryData: GroceryListResult;
  onClose: () => void;
}

export const GroceryList: React.FC<GroceryListProps> = ({ groceryData, onClose }) => {
  // Track checked state of individual items
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [checkedStaples, setCheckedStaples] = useState<Record<string, boolean>>({});

  const toggleItem = (name: string) => {
    setCheckedItems(prev => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const toggleStaple = (name: string) => {
    setCheckedStaples(prev => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  // Calculate remaining shopping cost
  const totalCost = groceryData.totalCostInr;
  const shoppedCost = Object.entries(checkedItems).reduce((sum, [name, checked]: [string, boolean]) => {
    if (!checked) return sum;
    // Find the item price in the list
    for (const aisle of groceryData.aisles) {
      const match = aisle.items.find((i: GroceryItem) => i.name === name);
      if (match) {
        return sum + match.costInr;
      }
    }
    return sum;
  }, 0);

  const remainingCost = Math.round((totalCost - shoppedCost) * 100) / 100;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 p-4 md:p-0">
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
        <button
          onClick={onClose}
          className="p-2 hover:bg-slate-800/80 rounded-xl text-slate-400 hover:text-slate-100 transition-colors"
          aria-label="Back to Meal Plan"
        >
          <ChevronLeft size={24} />
        </button>
        <div>
          <span className="text-[10px] font-black uppercase text-emerald-400 tracking-widest">
            BUYING CHECKLIST
          </span>
          <h1 className="text-xl md:text-2xl font-black text-slate-100 leading-tight flex items-center gap-2">
            <ShoppingCart size={22} className="text-emerald-400" /> Kitchen Grocery List
          </h1>
        </div>
      </div>

      {/* Shopping Progress Summary */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-2 gap-4 border border-slate-800">
        <div className="space-y-1 border-r border-slate-800">
          <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Total Cart Cost</span>
          <div className="text-xl font-black text-slate-200">₹{totalCost}</div>
        </div>
        <div className="space-y-1 pl-2">
          <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Remaining to Buy</span>
          <div className="text-xl font-black text-emerald-400">₹{remainingCost}</div>
        </div>
      </div>

      {/* Aisle Groups */}
      <div className="space-y-6">
        {groceryData.aisles.length === 0 ? (
          <div className="text-center py-12 text-slate-500 italic glass-panel rounded-2xl border border-slate-800">
            No grocery items to buy. You have everything in your pantry!
          </div>
        ) : (
          groceryData.aisles.map((aisle: AisleGroup) => (
            <div key={aisle.aisleName} className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-widest text-emerald-400 px-1">
                {aisle.aisleName}
              </h3>
              
              <div className="glass-panel rounded-2xl overflow-hidden divide-y divide-slate-800/50 border border-slate-800">
                {aisle.items.map((item: GroceryItem) => {
                  const isChecked = !!checkedItems[item.name];
                  const hasLeftovers = item.leftoverQuantity > 0;
                  
                  return (
                    <div
                      key={item.name}
                      onClick={() => toggleItem(item.name)}
                      className={`flex justify-between items-start p-4 hover:bg-slate-900/40 cursor-pointer transition-all duration-150 ${
                        isChecked ? 'bg-slate-950/20' : ''
                      }`}
                    >
                      <div className="flex gap-3">
                        {/* Checkbox Trigger */}
                        <div
                          className={`shrink-0 mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                              : 'border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {isChecked && <Check size={14} className="stroke-[3.5]" />}
                        </div>

                        {/* Item Info */}
                        <div className="space-y-1">
                          <span
                            className={`text-sm font-semibold capitalize ${
                              isChecked ? 'text-slate-500 line-through' : 'text-slate-200'
                            }`}
                          >
                            {item.name}
                          </span>
                          
                          {/* Leftover Packaging Flag */}
                          {hasLeftovers && !isChecked && (
                            <div className="text-[10px] text-indigo-400 flex items-center gap-1">
                              <Info size={10} />
                              Buy pack of {item.purchasedQuantity}{item.purchasedUnit} (leaves {item.leftoverQuantity}{item.leftoverUnit} leftovers)
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Cost and Quantity */}
                      <div className="text-right space-y-0.5 shrink-0">
                        <div
                          className={`text-xs font-mono font-bold ${
                            isChecked ? 'text-slate-500' : 'text-slate-300'
                          }`}
                        >
                          {isChecked ? (
                            <span>Bought</span>
                          ) : (
                            <span>{item.neededQuantity}{item.neededUnit}</span>
                          )}
                        </div>
                        <div
                          className={`text-[10px] font-bold ${
                            isChecked ? 'text-slate-600' : 'text-slate-500'
                          }`}
                        >
                          ₹{item.costInr}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* Staples Section */}
        {groceryData.staplesToCheck.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 px-1">
              Check if you're low on staples
            </h3>
            
            <div className="glass-panel rounded-2xl overflow-hidden divide-y divide-slate-800/50 border border-slate-800">
              {groceryData.staplesToCheck.map((staple: string) => {
                const isChecked = !!checkedStaples[staple];
                
                return (
                  <div
                    key={staple}
                    onClick={() => toggleStaple(staple)}
                    className="flex items-center gap-3 p-4 hover:bg-slate-900/40 cursor-pointer transition-all"
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        isChecked
                          ? 'bg-slate-700 border-slate-700 text-slate-300'
                          : 'border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {isChecked && <Check size={14} className="stroke-[3.5]" />}
                    </div>
                    <span
                      className={`text-sm font-semibold capitalize ${
                        isChecked ? 'text-slate-500 line-through' : 'text-slate-300'
                      }`}
                    >
                      {staple}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
