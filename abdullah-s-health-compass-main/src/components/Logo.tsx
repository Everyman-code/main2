import { Stethoscope } from "lucide-react";

export const Logo = ({ size = 40 }: { size?: number }) => (
  <div
    className="flex items-center justify-center rounded-xl"
    style={{
      width: size,
      height: size,
      background: "var(--gradient-button)",
      boxShadow: "var(--shadow-button)",
    }}
  >
    <Stethoscope className="text-white" style={{ width: size * 0.55, height: size * 0.55 }} />
  </div>
);
