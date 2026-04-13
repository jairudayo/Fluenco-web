import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { lessonScenario } from "@/data/mockData";

const StudentLesson = () => {
  const navigate = useNavigate();
  const [currentPhase, setCurrentPhase] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const phases = lessonScenario.phases;
  const phase = phases[currentPhase];
  const progress = ((currentPhase + (finished ? 1 : 0)) / phases.length) * 100;

  const handleSelect = (index: number) => {
    if (showFeedback) return;
    setSelected(index);
    setShowFeedback(true);
    if (phase.options[index].correct) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentPhase < phases.length - 1) {
      setCurrentPhase((p) => p + 1);
      setSelected(null);
      setShowFeedback(false);
    } else {
      setFinished(true);
    }
  };

  if (finished) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-6">
          <div className="text-5xl">{lessonScenario.icon}</div>
          <h1 className="text-2xl font-bold">{lessonScenario.title} — Completo!</h1>
          <div className="fluenco-card space-y-3">
            <p className="text-4xl font-bold text-accent">{score}/{phases.length}</p>
            <p className="text-sm text-muted-foreground">respostas corretas</p>
            <p className="text-sm font-medium">
              +{score * 25} Francs ganhos! 💰
            </p>
          </div>
          <button
            onClick={() => navigate("/aluno")}
            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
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
          <button onClick={() => navigate("/aluno")} className="text-sm text-primary-foreground/80 hover:text-primary-foreground">
            ← Voltar
          </button>
        }
      />
      <main className="container py-6 max-w-lg space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-xl">{lessonScenario.icon}</span>
            <span className="font-semibold">{lessonScenario.title}</span>
            <span className="ml-auto text-xs text-muted-foreground">Fase {currentPhase + 1}/{phases.length}</span>
          </div>
          <ProgressBar value={progress} />
        </div>

        <div className="fluenco-card space-y-4">
          <div className="rounded-lg bg-muted p-3">
            <p className="text-sm italic text-muted-foreground">{phase.context}</p>
          </div>
          <p className="font-medium">"{phase.phrase}"</p>

          <div className="space-y-2">
            {phase.options.map((opt, i) => {
              let style = "border-border hover:border-primary/30";
              if (showFeedback) {
                if (opt.correct) style = "border-success bg-success/10 text-success font-medium";
                else if (i === selected) style = "border-destructive bg-destructive/10 text-destructive";
                else style = "border-border opacity-50";
              } else if (i === selected) {
                style = "border-primary bg-primary/5";
              }
              return (
                <button
                  key={i}
                  onClick={() => handleSelect(i)}
                  disabled={showFeedback}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ${style}`}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>
        </div>

        {showFeedback && (
          <button
            onClick={handleNext}
            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
          >
            {currentPhase < phases.length - 1 ? "Próxima fase" : "Finalizar lição"}
          </button>
        )}
      </main>
    </div>
  );
};

export default StudentLesson;
