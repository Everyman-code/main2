import { RotateCcw } from "lucide-react";
import { Disclaimer } from "./Disclaimer";

type Item = { name: string; probability: number; explanation: string };

const colorFor = (pct: number) => {
  if (pct >= 30) return "hsl(0 75% 55%)";
  if (pct >= 15) return "hsl(28 90% 55%)";
  if (pct >= 7) return "hsl(45 95% 50%)";
  return "hsl(172 64% 40%)";
};

export const Results = ({ results, onReset }: { results: Item[]; onReset: () => void }) => {
  return (
    <div className="fade-in">
      <Disclaimer className="mb-6 sticky top-16 z-10" />

      <div className="text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold mb-2">Diagnosis Results</h1>
        <p className="text-muted-foreground">
          Top {results.length} most likely conditions based on your symptoms
        </p>
      </div>

      <div className="space-y-4">
        {results.map((r, i) => {
          const pct = Math.max(0, Math.min(100, Math.round(r.probability)));
          return (
            <div key={i} className="card-soft p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 mt-0.5"
                    style={{ background: "hsl(var(--secondary))", color: "hsl(var(--primary-deep))" }}
                  >
                    {i + 1}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold leading-snug pt-1">
                    {r.name}
                  </h3>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold tabular-nums shrink-0" style={{ color: colorFor(pct) }}>
                  {pct}%
                </div>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden mb-3">
                <div
                  className="h-full transition-all"
                  style={{ width: `${pct}%`, background: colorFor(pct) }}
                />
              </div>
              <p className="text-sm sm:text-base text-foreground/80 leading-relaxed">
                {r.explanation}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex justify-center mt-10">
        <button
          onClick={onReset}
          className="gradient-button text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
        >
          <RotateCcw size={18} /> Start a new diagnosis
        </button>
      </div>
    </div>
  );
};
