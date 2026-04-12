import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { teacherData } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";

const TeacherDashboard = () => {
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
          <button onClick={handleLogout} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Sair
          </button>
        }
      />
      <main className="container py-6 space-y-6 max-w-2xl">
        {/* Teacher info */}
        <div className="fluenco-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-secondary/10 text-secondary font-bold flex items-center justify-center text-sm">
              MD
            </div>
            <div>
              <p className="font-semibold text-sm">Profa. {teacherData.name}</p>
              <p className="text-xs text-muted-foreground">{teacherData.classes.length} turmas</p>
            </div>
          </div>
          <Link
            to="/professor/nova-atividade"
            className="rounded-lg bg-secondary px-4 py-2 text-xs font-semibold text-secondary-foreground hover:opacity-90 transition-opacity"
          >
            + Nova atividade
          </Link>
        </div>

        {/* Classes */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Minhas turmas</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {teacherData.classes.map((cls) => (
              <div key={cls.id} className="fluenco-card text-center space-y-1">
                <p className="font-semibold text-sm">{cls.name}</p>
                <p className="text-xs text-muted-foreground">{cls.students} alunos</p>
              </div>
            ))}
          </div>
        </section>

        {/* Activities */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Atividades criadas</h2>
          <div className="space-y-2">
            {teacherData.activities.map((act) => {
              const pct = Math.round((act.submitted / act.total) * 100);
              return (
                <div key={act.id} className="fluenco-card space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-sm">{act.title}</p>
                      <p className="text-xs text-muted-foreground">{act.class} · Prazo: {act.deadline}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      {act.submitted}/{act.total}
                    </span>
                  </div>
                  {/* Simple delivery bar */}
                  <div className="h-2 w-full rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${pct >= 80 ? "bg-primary" : pct >= 50 ? "bg-warning" : "bg-destructive"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Delivery chart (CSS-based) */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Taxa de entrega</h2>
          <div className="fluenco-card">
            <div className="space-y-3">
              {teacherData.activities.map((act) => {
                const pct = Math.round((act.submitted / act.total) * 100);
                return (
                  <div key={act.id} className="flex items-center gap-3">
                    <span className="w-36 truncate text-xs text-muted-foreground">{act.title.substring(0, 20)}...</span>
                    <div className="flex-1 h-6 rounded bg-muted relative">
                      <div
                        className="h-full rounded bg-secondary/80 flex items-center justify-end px-2"
                        style={{ width: `${pct}%` }}
                      >
                        <span className="text-[10px] font-semibold text-secondary-foreground">{pct}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default TeacherDashboard;
