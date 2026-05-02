import { Link, useNavigate } from "react-router-dom";
import { History, LogOut, ArrowLeft } from "lucide-react";
import { Logo } from "./Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const Header = ({ variant = "app" }: { variant?: "app" | "landing" }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="w-full border-b border-border/60 bg-background/70 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-5 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <Logo size={36} />
          <span className="font-bold text-lg" style={{ color: "hsl(var(--primary-deep))" }}>
            DiagnosAI
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-sm">
          {variant === "landing" ? (
            user && (
              <Link
                to="/diagnose"
                className="px-3 py-2 rounded-lg hover:bg-secondary transition text-foreground/80"
              >
                Start
              </Link>
            )
          ) : (
            <>
              {user && (
                <>
                  <Link
                    to="/history"
                    className="px-3 py-2 rounded-lg hover:bg-secondary transition flex items-center gap-1.5 text-foreground/80"
                  >
                    <History size={16} /> History
                  </Link>
                  <button
                    onClick={signOut}
                    className="px-3 py-2 rounded-lg hover:bg-secondary transition flex items-center gap-1.5 text-foreground/80"
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </>
              )}
              {!user && (
                <Link to="/" className="px-3 py-2 rounded-lg hover:bg-secondary transition flex items-center gap-1.5 text-foreground/80">
                  <ArrowLeft size={16} /> Home
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
