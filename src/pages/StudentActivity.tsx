import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { activityQuestions } from "@/data/mockData";

const StudentActivity = () => {
  const navigate = useNavigate();
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [finished, setFinished] = useState(false);

  const question = activityQuestions[currentQ];
  const progress = ((currentQ + (finished ? 1 : 0)) / activityQuestions.length) * 100;

  const handleNext = () => {
    if (currentQ < activityQuestions.length - 1) {
      setCurrentQ((p) => p + 1);
    } else {
      setFinished(true);
    }
  };

  const correctCount = activityQuestions.filter((q) => {
    const ans = answers[q.id];
    if (q.type === "multiple_choice") return ans === q.correct;
    if (q.type === "fill_blank") return typeof ans === "string" && ans.toLowerCase().trim() === q.correct?.toLowerCase();
    return true; // open answer always "correct"
  }).length;

  if (finished) {
    const score = Math.round((correctCount / activityQuestions.length) * 100);
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-6">
          <div className="text-5xl">{score >= 70 ? "🎉" : "📚"}</div>
          <h1 className="text-2xl font-bold">Resultado</h1>
          <div className="fluenco-card space-y-3">
            <p className="text-4xl font-bold text-primary">{score}%</p>
            <p className="text-sm text-muted-foreground">
              {correctCount} de {activityQuestions.length} questões corretas
            </p>
            <p className="text-sm font-medium">
              {score >= 70 ? "Très bien ! Continue assim! 🇫🇷" : "Continue praticando, você vai melhorar!"}
            </p>
          </div>
          <button
            onClick={() => navigate("/aluno")}
            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Voltar ao dashboard
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={() => navigate("/aluno")} className="text-sm text-muted-foreground hover:text-foreground">
            ← Voltar
          </button>
        }
      />
      <main className="container py-6 max-w-lg space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Questão {currentQ + 1} de {activityQuestions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>

        <div className="fluenco-card space-y-4">
          <p className="font-medium">{question.statement}</p>

          {question.type === "multiple_choice" && (
            <div className="space-y-2">
              {question.options?.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setAnswers((p) => ({ ...p, [question.id]: i }))}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${
                    answers[question.id] === i
                      ? "border-primary bg-primary/5 text-primary font-medium"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {question.type === "fill_blank" && (
            <input
              type="text"
              placeholder="Digite sua resposta..."
              value={(answers[question.id] as string) || ""}
              onChange={(e) => setAnswers((p) => ({ ...p, [question.id]: e.target.value }))}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            />
          )}

          {question.type === "open_answer" && (
            <textarea
              placeholder="Escreva sua resposta em francês..."
              rows={4}
              value={(answers[question.id] as string) || ""}
              onChange={(e) => setAnswers((p) => ({ ...p, [question.id]: e.target.value }))}
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors resize-none"
            />
          )}
        </div>

        <button
          onClick={handleNext}
          className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
        >
          {currentQ < activityQuestions.length - 1 ? "Próxima" : "Finalizar"}
        </button>
      </main>
    </div>
  );
};

export default StudentActivity;
