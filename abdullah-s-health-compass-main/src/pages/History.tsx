import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Trash2, FileText } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Link } from "react-router-dom";

type Row = {
  id: string;
  symptoms_text: string;
  qa_transcript: { question: string; answer: string }[];
  results: { name: string; probability: number; explanation: string }[];
  created_at: string;
};

const colorFor = (pct: number) => {
  if (pct >= 30) return "hsl(0 75% 55%)";
  if (pct >= 15) return "hsl(28 90% 55%)";
  if (pct >= 7) return "hsl(45 95% 50%)";
  return "hsl(172 64% 40%)";
};

const History = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("diagnoses")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setRows((data as any) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const remove = async (id: string) => {
    const { error } = await supabase.from("diagnoses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setRows((r) => r.filter((x) => x.id !== id));
    toast.success("Deleted");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto px-5 py-8">
        <h1 className="text-4xl font-extrabold mb-2">Diagnosis History</h1>
        <p className="text-muted-foreground mb-8">Your previous diagnoses, full conversations and results.</p>

        {loading && <p className="text-muted-foreground">Loading…</p>}

        {!loading && rows.length === 0 && (
          <div className="card-soft p-10 text-center">
            <FileText className="mx-auto text-muted-foreground mb-3" size={40} />
            <p className="text-muted-foreground mb-4">No diagnoses yet.</p>
            <Link to="/diagnose" className="gradient-button text-white px-5 py-2.5 rounded-xl font-semibold inline-block">
              Start your first diagnosis
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {rows.map((r) => {
            const isOpen = open === r.id;
            const top = r.results[0];
            return (
              <div key={r.id} className="card-soft overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : r.id)}
                  className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-secondary/30 transition"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground mb-1">
                      {new Date(r.created_at).toLocaleString()}
                    </div>
                    <div className="font-semibold truncate">{r.symptoms_text}</div>
                    {top && (
                      <div className="text-sm mt-1">
                        Top result: <span className="font-medium">{top.name}</span>{" "}
                        <span style={{ color: colorFor(top.probability) }} className="font-bold">
                          ({Math.round(top.probability)}%)
                        </span>
                      </div>
                    )}
                  </div>
                  {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 border-t border-border pt-4 fade-in">
                    <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">Symptoms</h4>
                    <p className="mb-4 text-sm">{r.symptoms_text}</p>

                    <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">Q&amp;A</h4>
                    <div className="space-y-2 mb-4">
                      {r.qa_transcript.map((qa, i) => (
                        <div key={i} className="text-sm">
                          <div className="font-medium">Q: {qa.question}</div>
                          <div className="text-muted-foreground">A: {qa.answer}</div>
                        </div>
                      ))}
                    </div>

                    <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">Results</h4>
                    <div className="space-y-2 mb-4">
                      {r.results.map((c, i) => (
                        <div key={i} className="flex items-start gap-3 text-sm">
                          <span className="w-6 text-muted-foreground">{i + 1}.</span>
                          <span className="flex-1">{c.name}</span>
                          <span className="font-bold tabular-nums" style={{ color: colorFor(c.probability) }}>
                            {Math.round(c.probability)}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => remove(r.id)}
                      className="text-sm text-destructive hover:underline flex items-center gap-1.5"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default History;
