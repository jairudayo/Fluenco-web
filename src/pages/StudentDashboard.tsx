import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { currentStudent, pendingActivities, dailyLessons, classRanking } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={handleLogout} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
            Sair
          </button>
        }
      />
      <main className="container py-6 space-y-6 max-w-2xl">
        {/* Student info bar */}
        <div className="fluenco-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
              {currentStudent.avatar}
            </div>
            <div>
              <p className="font-semibold text-sm">{currentStudent.name}</p>
              <p className="text-xs text-muted-foreground">Francês 2B — Tarde</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-streak-bg px-3 py-1 text-streak-text font-semibold text-xs">
              🔥 {currentStudent.streak} dias
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-francs-bg px-3 py-1 text-francs-text font-semibold text-xs">
              💰 {currentStudent.francs} Francs
            </span>
          </div>
        </div>

        {/* Pending activities */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Atividades pendentes</h2>
          <div className="space-y-2">
            {pendingActivities.map((act) => (
              <div key={act.id} className="fluenco-card flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">{act.title}</p>
                  <p className="text-xs text-muted-foreground">{act.teacher} · Prazo: {act.deadline}</p>
                </div>
                <Link
                  to={`/aluno/atividade/${act.id}`}
                  className="shrink-0 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                >
                  Responder
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Daily lessons */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Lições do dia</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dailyLessons.map((lesson) => (
              <div key={lesson.id} className="fluenco-card space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{lesson.icon}</span>
                  <div>
                    <p className="font-semibold text-sm">{lesson.title}</p>
                    <p className="text-xs text-muted-foreground">{lesson.description}</p>
                  </div>
                </div>
                <ProgressBar value={lesson.progress} />
                <Link
                  to="/aluno/licao/au-marche"
                  className="block w-full text-center rounded-lg border border-primary py-2 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors"
                >
                  {lesson.progress > 0 ? "Continuar" : "Começar"}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Class ranking */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Ranking da turma</h2>
          <div className="fluenco-card divide-y divide-border">
            {classRanking.map((student) => (
              <div key={student.position} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className={`w-6 text-center font-bold text-sm ${student.position <= 3 ? "text-accent" : "text-muted-foreground"}`}>
                  {student.position}º
                </span>
                <div className="h-8 w-8 rounded-full bg-muted text-muted-foreground font-semibold flex items-center justify-center text-xs">
                  {student.avatar}
                </div>
                <span className="flex-1 text-sm font-medium">{student.name}</span>
                <span className="text-sm font-semibold text-primary">{student.points} pts</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default StudentDashboard;
