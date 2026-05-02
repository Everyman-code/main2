import { useState } from "react";
import { ArrowRight, Send, HeartPulse } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Disclaimer } from "@/components/Disclaimer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Results } from "@/components/Results";

type Question = {
  question: string;
  type: "text" | "scale" | "yesno";
  done?: boolean;
};

type QA = { question: string; answer: string; type: Question["type"] };

type Stage = "input" | "questions" | "analyzing" | "results";

type DiagnosisItem = { name: string; probability: number; explanation: string };

const Diagnose = () => {
  const [stage, setStage] = useState<Stage>("input");
  const [symptoms, setSymptoms] = useState("");
  const [transcript, setTranscript] = useState<QA[]>([]);
  const [currentQ, setCurrentQ] = useState<Question | null>(null);
  const [answer, setAnswer] = useState<string>("");
  const [results, setResults] = useState<DiagnosisItem[]>([]);
  const [busy, setBusy] = useState(false);
  const MAX_Q = 7;
  const MIN_Q = 3;

  const fetchNextQuestion = async (
    sym: string,
    qa: QA[]
  ): Promise<Question> => {
    const { data, error } = await supabase.functions.invoke("diagnose-chat", {
      body: { action: "next_question", symptoms: sym, transcript: qa, minQ: MIN_Q, maxQ: MAX_Q },
    });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data as Question;
  };

  const fetchDiagnosis = async (sym: string, qa: QA[]): Promise<DiagnosisItem[]> => {
    const { data, error } = await supabase.functions.invoke("diagnose-chat", {
      body: { action: "diagnose", symptoms: sym, transcript: qa },
    });
    if (error) throw new Error(error.message);
    if (data?.error) throw new Error(data.error);
    return data.conditions as DiagnosisItem[];
  };

  const startQuestions = async () => {
    if (symptoms.trim().length < 5) {
      toast.error("Please describe your symptoms in a bit more detail.");
      return;
    }
    if (symptoms.length > 4000) {
      toast.error("Symptoms description is too long.");
      return;
    }
    setBusy(true);
    try {
      const q = await fetchNextQuestion(symptoms, []);
      setStage("questions");
      setCurrentQ(q);
      setAnswer("");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async (forceFinish = false) => {
    if (!currentQ) return;
    if (!answer.trim() && !forceFinish) {
      toast.error("Please answer the question.");
      return;
    }
    const newQA: QA[] = [
      ...transcript,
      { question: currentQ.question, answer: answer || "(skipped)", type: currentQ.type },
    ];
    setTranscript(newQA);
    setBusy(true);

    const finishNow = forceFinish || newQA.length >= MAX_Q;

    try {
      if (finishNow) {
        setStage("analyzing");
        setCurrentQ(null);
        const conds = await fetchDiagnosis(symptoms, newQA);
        setResults(conds);
        setStage("results");
        // save
        const { data: sess } = await supabase.auth.getSession();
        if (sess.session) {
          await supabase.from("diagnoses").insert({
            user_id: sess.session.user.id,
            symptoms_text: symptoms,
            qa_transcript: newQA as any,
            results: conds as any,
          });
        }
      } else {
        const q = await fetchNextQuestion(symptoms, newQA);
        if (q.done && newQA.length >= MIN_Q) {
          setStage("analyzing");
          setCurrentQ(null);
          const conds = await fetchDiagnosis(symptoms, newQA);
          setResults(conds);
          setStage("results");
          const { data: sess } = await supabase.auth.getSession();
          if (sess.session) {
            await supabase.from("diagnoses").insert({
              user_id: sess.session.user.id,
              symptoms_text: symptoms,
              qa_transcript: newQA as any,
              results: conds as any,
            });
          }
        } else {
          setCurrentQ(q);
          setAnswer("");
        }
      }
    } catch (e: any) {
      toast.error(e.message);
      setStage("questions");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStage("input");
    setSymptoms("");
    setTranscript([]);
    setCurrentQ(null);
    setAnswer("");
    setResults([]);
  };

  const totalEstimate = Math.min(MAX_Q, Math.max(MIN_Q, transcript.length + 1));
  const progressPct = ((transcript.length) / totalEstimate) * 100 + (currentQ ? 0 : 0);
  const progressFill = `${Math.min(100, ((transcript.length + (currentQ ? 0.5 : 1)) / MAX_Q) * 100)}%`;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 py-8">
        {stage === "input" && (
          <div className="fade-in">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-center mb-3">
              What are you experiencing?
            </h1>
            <p className="text-center text-muted-foreground mb-6">
              Describe your symptoms in your own words. Be as detailed as possible.
            </p>
            <Disclaimer className="mb-6" />
            <div className="card-soft p-6">
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={8}
                maxLength={4000}
                placeholder="e.g. I've had a persistent headache for 3 days, mostly on the right side. I also feel dizzy when I stand up and have been more tired than usual…"
                className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none text-base"
              />
              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-muted-foreground">{symptoms.length}/4000</span>
                <button
                  onClick={startQuestions}
                  disabled={busy}
                  className="gradient-button text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
                >
                  {busy ? "Loading…" : "Continue"}
                  {!busy && <ArrowRight size={18} />}
                </button>
              </div>
            </div>
          </div>
        )}

        {stage === "questions" && currentQ && (
          <div className="fade-in">
            <div className="flex items-center justify-between mb-3 text-sm text-muted-foreground">
              <span className="font-medium">Follow-up Questions</span>
              <span>Question {transcript.length + 1} of up to {MAX_Q}</span>
            </div>
            <div className="h-2 rounded-full bg-secondary mb-6 overflow-hidden">
              <div
                className="h-full gradient-progress transition-all"
                style={{ width: progressFill }}
              />
            </div>

            <div className="card-soft p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-bold mb-6">{currentQ.question}</h2>

              {currentQ.type === "text" && (
                <input
                  autoFocus
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !busy && submitAnswer()}
                  placeholder="Type your answer…"
                  maxLength={500}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              )}

              {currentQ.type === "yesno" && (
                <div className="grid grid-cols-2 gap-3">
                  {["Yes", "No"].map((opt) => (
                    <button
                      key={opt}
                      onClick={() => setAnswer(opt)}
                      className={`py-4 rounded-xl border-2 font-semibold transition ${
                        answer === opt
                          ? "border-primary text-white"
                          : "border-border bg-background hover:border-primary/40"
                      }`}
                      style={answer === opt ? { background: "var(--gradient-button)" } : {}}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {currentQ.type === "scale" && (
                <div>
                  <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
                    {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((n) => (
                      <button
                        key={n}
                        onClick={() => setAnswer(n)}
                        className={`aspect-square rounded-xl border-2 font-semibold transition ${
                          answer === n
                            ? "border-primary text-white"
                            : "border-border bg-background hover:border-primary/40"
                        }`}
                        style={answer === n ? { background: "var(--gradient-button)" } : {}}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-2 px-1">
                    <span>Mild</span><span>Severe</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-8">
                <button
                  disabled={busy || transcript.length < MIN_Q - 1}
                  onClick={() => submitAnswer(true)}
                  className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-40"
                >
                  Get diagnosis now
                </button>
                <button
                  onClick={() => submitAnswer(false)}
                  disabled={busy || !answer}
                  className="gradient-button text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
                >
                  {transcript.length + 1 >= MAX_Q ? "Get Diagnosis" : "Next"}
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {stage === "analyzing" && (
          <div className="fade-in flex flex-col items-center justify-center py-24 text-center">
            <div className="pulse-dot mb-6">
              <HeartPulse size={72} className="text-primary" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Analyzing your symptoms…</h2>
            <p className="text-muted-foreground">
              Our AI is reviewing your responses and generating a diagnosis.
            </p>
          </div>
        )}

        {stage === "results" && (
          <Results results={results} onReset={reset} />
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Diagnose;
