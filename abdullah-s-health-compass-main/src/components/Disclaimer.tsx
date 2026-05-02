import { ShieldAlert } from "lucide-react";

export const Disclaimer = ({ className = "" }: { className?: string }) => (
  <div
    className={`flex gap-3 items-start p-4 rounded-xl border ${className}`}
    style={{
      background: "hsl(0 80% 97%)",
      borderColor: "hsl(0 70% 88%)",
    }}
    role="note"
  >
    <ShieldAlert className="text-destructive shrink-0 mt-0.5" size={20} />
    <p className="text-sm leading-relaxed text-foreground/85">
      <span className="text-warning">⚠️</span>{" "}
      <span className="font-semibold text-destructive">Disclaimer:</span> This
      tool is for informational purposes only. It is{" "}
      <span className="font-bold">NOT</span> a medical diagnosis. It can be
      wrong. Always consult a qualified healthcare professional.
    </p>
  </div>
);
