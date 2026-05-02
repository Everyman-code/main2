import { Link } from "react-router-dom";
import { ArrowRight, Brain, HeartPulse } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Disclaimer } from "@/components/Disclaimer";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const { user } = useAuth();
  const ctaTo = user ? "/diagnose" : "/auth";

  return (
    <div className="min-h-screen flex flex-col">
      <Header variant="landing" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-10 sm:py-16 relative">
        {/* decorative ekg + icons */}
        <div className="absolute inset-x-0 top-12 -z-10 pointer-events-none overflow-hidden">
          <svg viewBox="0 0 1200 120" className="w-full h-24 opacity-60">
            <path
              className="ekg-line"
              d="M0,60 L200,60 L230,60 L245,30 L260,90 L275,20 L290,100 L305,60 L500,60 L530,60 L545,40 L560,80 L575,60 L800,60 L830,60 L845,30 L860,90 L875,60 L1200,60"
            />
            <path d="M180,60 a18,16 0 1,1 36,0 c0,12 -18,26 -18,26 c0,0 -18,-14 -18,-26 z"
              fill="none" stroke="hsl(var(--destructive))" strokeWidth="2" opacity="0.35" />
          </svg>
        </div>
        <Brain className="absolute right-6 top-32 text-primary/10" size={120} aria-hidden />
        <HeartPulse className="absolute left-4 bottom-32 text-primary/10" size={110} aria-hidden />

        <section className="text-center pt-8 sm:pt-14 fade-in">
          <h1 className="text-5xl sm:text-7xl font-extrabold leading-[1.05]">
            Describe your<br />symptoms.
          </h1>
          <h1 className="text-5xl sm:text-7xl font-extrabold leading-[1.05] mt-2 gradient-text">
            Get an AI diagnosis.
          </h1>

          <p className="mt-8 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Tell us how you feel in plain language. Our AI asks smart follow-up
            questions, then delivers the top 10 most likely conditions —
            ranked by probability.
          </p>

          <div className="mt-10 flex justify-center">
            <Link
              to={ctaTo}
              className="gradient-button text-white px-8 py-4 rounded-2xl font-semibold text-lg flex items-center gap-2"
            >
              Start Diagnosis <ArrowRight size={20} />
            </Link>
          </div>

          <div className="mt-12 max-w-2xl mx-auto text-left">
            <Disclaimer />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
