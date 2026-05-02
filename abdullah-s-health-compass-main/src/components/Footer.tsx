import { Heart } from "lucide-react";

export const Footer = () => (
  <footer className="w-full py-6 mt-12 text-center text-sm text-muted-foreground">
    <span>Made by </span>
    <span className="font-semibold" style={{ color: "hsl(var(--primary-deep))" }}>
      Abdullah Oussan
    </span>
    <Heart size={14} className="inline-block ml-1.5 -mt-0.5 text-primary fill-primary" />
  </footer>
);
