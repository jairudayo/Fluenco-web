import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { teacherData } from "@/data/mockData";

type QuestionType = "multiple_choice" | "fill_blank" | "open_answer";

interface Question {
  type: QuestionType;
  statement: string;
  options: string[];
}

const typeLabels: Record<QuestionType, string> = {
  multiple_choice: "Múltipla escolha",
  fill_blank: "Lacunas",
  open_answer: "Resposta aberta",
};

const CreateActivity = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [selectedClass, setSelectedClass] = useState(teacherData.classes[0].id);
  const [deadline, setDeadline] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [addingType, setAddingType] = useState<QuestionType>("multiple_choice");

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      { type: addingType, statement: "", options: addingType === "multiple_choice" ? ["", "", "", ""] : [] },
    ]);
  };

  const updateQuestion = (index: number, field: string, value: string) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, [field]: value } : q)));
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIndex ? { ...q, options: q.options.map((o, j) => (j === oIndex ? value : o)) } : q
      )
    );
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePublish = () => {
    alert("Atividade publicada com sucesso! (mock)");
    navigate("/professor");
  };

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={() => navigate("/professor")} className="text-sm text-primary-foreground/80 hover:text-primary-foreground">
            ← Voltar
          </button>
        }
      />
      <main className="container py-6 max-w-lg space-y-6">
        <h1 className="text-xl font-bold">Nova atividade</h1>

        <div className="fluenco-card space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold">Título</label>
            <input
              type="text"
              placeholder="Ex: Les verbes du premier groupe"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-semibold">Turma</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              >
                {teacherData.classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold">Prazo</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-bold">Questões ({questions.length})</h2>

          {questions.map((q, qi) => (
            <div key={qi} className="fluenco-card space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">{typeLabels[q.type]}</span>
                <button onClick={() => removeQuestion(qi)} className="text-xs text-destructive hover:underline">
                  Remover
                </button>
              </div>
              <input
                type="text"
                placeholder="Enunciado da questão"
                value={q.statement}
                onChange={(e) => updateQuestion(qi, "statement", e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
              {q.type === "multiple_choice" && (
                <div className="space-y-2">
                  {q.options.map((opt, oi) => (
                    <input
                      key={oi}
                      type="text"
                      placeholder={`Alternativa ${String.fromCharCode(65 + oi)}`}
                      value={opt}
                      onChange={(e) => updateOption(qi, oi, e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="fluenco-card flex items-center gap-2">
          <select
            value={addingType}
            onChange={(e) => setAddingType(e.target.value as QuestionType)}
            className="flex h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm focus:outline-none"
          >
            <option value="multiple_choice">Múltipla escolha</option>
            <option value="fill_blank">Lacunas</option>
            <option value="open_answer">Resposta aberta</option>
          </select>
          <button
            onClick={addQuestion}
            className="rounded-lg bg-muted px-4 py-2 text-xs font-semibold hover:bg-muted/70 transition-colors"
          >
            + Adicionar
          </button>
        </div>

        <button
          onClick={handlePublish}
          className="w-full h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors"
        >
          Publicar atividade
        </button>
      </main>
    </div>
  );
};

export default CreateActivity;
