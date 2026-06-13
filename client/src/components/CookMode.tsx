import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, Play, Pause, RotateCcw, Timer, CheckSquare } from 'lucide-react';
import type { Meal } from './PlanView';

interface CookModeProps {
  meal: Meal;
  onClose: () => void;
}

export const CookMode: React.FC<CookModeProps> = ({ meal, onClose }) => {
  const [completedSteps, setCompletedSteps] = useState<boolean[]>(
    new Array(meal.steps.length).fill(false)
  );

  // Timer states
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [ariaAnnouncement, setAriaAnnouncement] = useState<string>('');

  const timerRef = useRef<any>(null);

  const toggleStep = (idx: number) => {
    setCompletedSteps(prev => {
      const next = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  };

  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Chime 1 (D5)
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gain1.gain.setValueAtTime(0, audioCtx.currentTime);
      gain1.gain.linearRampToValueAtTime(0.4, audioCtx.currentTime + 0.05);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc1.start(audioCtx.currentTime);
      osc1.stop(audioCtx.currentTime + 0.35);

      // Chime 2 (A5)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.12); // A5
      gain2.gain.setValueAtTime(0, audioCtx.currentTime + 0.12);
      gain2.gain.linearRampToValueAtTime(0.4, audioCtx.currentTime + 0.17);
      gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.55);
      osc2.start(audioCtx.currentTime + 0.12);
      osc2.stop(audioCtx.currentTime + 0.55);

      setAriaAnnouncement('Timer complete!');
    } catch (err) {
      console.warn('Audio synthesis failed:', err);
    }
  };

  const startTimer = (idx: number, seconds: number) => {
    if (activeStepIdx === idx && timerRunning) {
      // Pause
      setTimerRunning(false);
      setAriaAnnouncement('Timer paused.');
    } else if (activeStepIdx === idx && !timerRunning) {
      // Resume
      setTimerRunning(true);
      setAriaAnnouncement('Timer resumed.');
    } else {
      // Start new
      setActiveStepIdx(idx);
      setTimeLeft(seconds);
      setTimerRunning(true);
      setAriaAnnouncement(`Timer started for ${Math.floor(seconds / 60)} minutes.`);
    }
  };

  const resetTimer = (seconds: number) => {
    setTimeLeft(seconds);
    setTimerRunning(false);
    setAriaAnnouncement('Timer reset.');
  };

  useEffect(() => {
    if (timerRunning && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setTimerRunning(false);
            playChime();
            // Automatically complete step
            if (activeStepIdx !== null) {
              setCompletedSteps(curr => {
                const next = [...curr];
                next[activeStepIdx] = true;
                return next;
              });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning, timeLeft, activeStepIdx]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = Math.round(
    (completedSteps.filter(Boolean).length / meal.steps.length) * 100
  );

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 p-4 md:p-0">
      {/* Visually Hidden Aria Live Announcer */}
      <div className="sr-only" aria-live="assertive">
        {ariaAnnouncement}
      </div>

      {/* Header & Back Button */}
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
            COOK MODE • {meal.slot}
          </span>
          <h1 className="text-xl md:text-2xl font-black text-slate-100 leading-tight">
            {meal.name}
          </h1>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-2">
        <div className="flex justify-between items-center text-xs font-bold text-slate-400">
          <span>Meal Checklist Progress</span>
          <span className="text-emerald-400">{progressPercent}% done</span>
        </div>
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-300"
          />
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-4">
        {meal.steps.map((step, idx) => {
          const isCompleted = completedSteps[idx];
          const hasTimer = step.timerSeconds !== null && step.timerSeconds > 0;
          const isTimerActive = activeStepIdx === idx;
          
          return (
            <div
              key={idx}
              className={`glass-panel rounded-2xl p-5 border transition-all duration-300 ${
                isCompleted
                  ? 'border-emerald-500/30 bg-emerald-950/5'
                  : isTimerActive && timerRunning
                  ? 'border-indigo-500/40 bg-indigo-950/5 shadow-md shadow-indigo-950/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex gap-4">
                {/* Checkbox Trigger */}
                <button
                  type="button"
                  onClick={() => toggleStep(idx)}
                  className={`shrink-0 mt-0.5 rounded-full focus:outline-none transition-colors ${
                    isCompleted ? 'text-emerald-400' : 'text-slate-600 hover:text-slate-400'
                  }`}
                  aria-label={isCompleted ? `Mark step ${idx + 1} incomplete` : `Mark step ${idx + 1} complete`}
                >
                  {isCompleted ? (
                    <CheckSquare className="w-6 h-6 fill-current text-emerald-500 text-slate-950" />
                  ) : (
                    <div className="w-6 h-6 border-2 border-slate-700 rounded-lg" />
                  )}
                </button>

                {/* Step Text & Timer */}
                <div className="flex-grow space-y-3">
                  <p
                    className={`text-sm md:text-base leading-relaxed ${
                      isCompleted ? 'text-slate-500 line-through' : 'text-slate-200'
                    }`}
                  >
                    <span className="font-extrabold text-emerald-500 mr-1.5">{idx + 1}.</span>
                    {step.text}
                  </p>

                  {/* Step Timer Control Block */}
                  {hasTimer && step.timerSeconds && (
                    <div className="flex flex-wrap items-center gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800 max-w-sm">
                      <div className="flex items-center gap-1.5 text-slate-300 font-mono text-sm bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                        <Timer size={14} className="text-indigo-400" />
                        <span>{isTimerActive ? formatTime(timeLeft) : formatTime(step.timerSeconds)}</span>
                      </div>
                      
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => startTimer(idx, step.timerSeconds!)}
                          className={`p-1.5 rounded-lg border text-xs font-bold transition-all flex items-center justify-center ${
                            isTimerActive && timerRunning
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300 hover:bg-amber-500/30'
                              : 'bg-indigo-500/20 border-indigo-500 text-indigo-300 hover:bg-indigo-500/30'
                          }`}
                          aria-label={isTimerActive && timerRunning ? 'Pause timer' : 'Start timer'}
                        >
                          {isTimerActive && timerRunning ? <Pause size={14} /> : <Play size={14} />}
                        </button>

                        <button
                          type="button"
                          onClick={() => resetTimer(step.timerSeconds!)}
                          className="p-1.5 rounded-lg border border-slate-700 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all"
                          aria-label="Reset timer"
                        >
                          <RotateCcw size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
