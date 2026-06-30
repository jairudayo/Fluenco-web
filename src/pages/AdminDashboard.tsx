import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { BookOpen, Users, ShieldCheck, CircleDashed } from "lucide-react";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { lessons, CEFR_LEVELS, type CefrLevel } from "@/data/lessons";

interface ProfessorWithCounts {
  id: string;
  nome: string;
  //email?: string;
  status: string;
  role: string;
  criado_em: string;
  turmasCount: number;
  alunosCount: number;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { signOut, profile, refreshProfile } = useAuth();
  const [section, setSection] = useState<"professores" | "licoes">("professores");
  const [professores, setProfessores] = useState<ProfessorWithCounts[]>([]);
  const [activeProfessorTab, setActiveProfessorTab] = useState<"aguardando" | "aprovados">("aguardando");
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | "Todos">("Todos");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectingProfessor, setRejectingProfessor] = useState<ProfessorWithCounts | null>(null);
  const [revokingProfessor, setRevokingProfessor] = useState<ProfessorWithCounts | null>(null);

  const fetchProfessores = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: professoresData, error: professoresErr } = await supabase
        .from("profiles")
        //.select("id, nome, status, role, criado_em, email")
        .select("id, nome, status, role, criado_em")
        .eq("role", "professor")
        .order("nome", { ascending: true });
      if (professoresErr) throw professoresErr;

      const professorIds = (professoresData || []).map((prof: any) => prof.id);
      const { data: turmas, error: turmasErr } = await supabase
        .from("turmas")
        .select("id, professor_id");
      if (turmasErr) throw turmasErr;

      const turmasByProfessor = new Map<string, number>();
      const professorByTurma = new Map<string, string>();
      (turmas || []).forEach((turma: any) => {
        if (!professorIds.includes(turma.professor_id)) return;
        professorByTurma.set(turma.id, turma.professor_id);
        turmasByProfessor.set(turma.professor_id, (turmasByProfessor.get(turma.professor_id) ?? 0) + 1);
      });

      const { data: alunos, error: alunosErr } = await supabase
        .from("profiles")
        .select("turma_id")
        .eq("role", "aluno")
        .not("turma_id", "is", null);
      if (alunosErr) throw alunosErr;

      const alunosByProfessor = new Map<string, number>();
      (alunos || []).forEach((aluno: any) => {
        const professorId = professorByTurma.get(aluno.turma_id);
        if (!professorId) return;
        alunosByProfessor.set(professorId, (alunosByProfessor.get(professorId) ?? 0) + 1);
      });

      setProfessores(
        (professoresData || []).map((prof: any) => ({
          id: prof.id,
          nome: prof.nome,
          //email: prof.email,
          status: prof.status,
          role: prof.role,
          criado_em: prof.criado_em,
          turmasCount: turmasByProfessor.get(prof.id) ?? 0,
          alunosCount: alunosByProfessor.get(prof.id) ?? 0,
        }))
      );
    } catch (err) {
      //console.error(err);
      console.error("fetchProfessores error:", err);
      setError("Falha ao carregar dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfessores();
  }, [fetchProfessores]);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const handleApprove = async (professor: ProfessorWithCounts) => {
    setBusyId(professor.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ status: "active" })
        .eq("id", professor.id);
      if (error) throw error;
      setProfessores((prev) =>
        prev.map((prof) =>
          prof.id === professor.id ? { ...prof, status: "active" } : prof
        )
      );
    } catch (err) {
      console.error(err);
      setError("Não foi possível aprovar o professor.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async () => {
    if (!revokingProfessor) return;
    setBusyId(revokingProfessor.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ status: "pending" })
        .eq("id", revokingProfessor.id);
      if (error) throw error;
      setProfessores((prev) =>
        prev.map((prof) =>
          prof.id === revokingProfessor.id ? { ...prof, status: "pending" } : prof
        )
      );
      setRevokingProfessor(null);
    } catch (err) {
      console.error(err);
      setError("Não foi possível revogar o acesso.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingProfessor) return;
    setBusyId(rejectingProfessor.id);
    try {
      const deleteAuthUser = (supabase.auth as any)?.admin?.deleteUser;
      if (typeof deleteAuthUser === "function") {
        await deleteAuthUser(rejectingProfessor.id);
      }
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", rejectingProfessor.id);
      if (error) throw error;
      setProfessores((prev) => prev.filter((prof) => prof.id !== rejectingProfessor.id));
      setRejectingProfessor(null);
    } catch (err) {
      console.error(err);
      setError("Não foi possível rejeitar o professor.");
    } finally {
      setBusyId(null);
    }
  };

  const pendingProfessores = professores.filter((prof) => prof.status === "pending");
  const approvedProfessores = professores.filter((prof) => prof.status === "active");

  const lessonsByLevel = useMemo(() => {
    const counts = CEFR_LEVELS.reduce<Record<CefrLevel, number>>(
      (acc, level) => ({ ...acc, [level]: 0 }),
      {} as Record<CefrLevel, number>
    );
    lessons.forEach((lesson) => {
      counts[lesson.level] = (counts[lesson.level] ?? 0) + 1;
    });
    return counts;
  }, []);

  const filteredLessons = useMemo(() => {
    return selectedLevel === "Todos"
      ? lessons
      : lessons.filter((lesson) => lesson.level === selectedLevel);
  }, [selectedLevel]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        rightContent={
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            Sair
          </Button>
        }
      />
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Administração</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Painel de Controle</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Gerencie professores aprovados, solicitações pendentes e revise todas as lições situacionais registradas.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={section === "professores" ? "default" : "outline"}
              size="sm"
              onClick={() => setSection("professores")}
            >
              Professores
            </Button>
            <Button
              variant={section === "licoes" ? "default" : "outline"}
              size="sm"
              onClick={() => setSection("licoes")}
            >
              Lições
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-6 lg:self-start">
            <div className="mb-6 inline-flex items-center gap-3 rounded-3xl bg-primary/5 px-4 py-4">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Conta admin</p>
                <p className="text-xs text-muted-foreground">Acesso completo</p>
              </div>
            </div>
            <nav className="space-y-2">
              <button
                type="button"
                className={`w-full rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                  section === "professores"
                    ? "bg-primary text-white shadow"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
                onClick={() => setSection("professores")}
              >
                Professores
              </button>
              <button
                type="button"
                className={`w-full rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${
                  section === "licoes"
                    ? "bg-primary text-white shadow"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
                onClick={() => setSection("licoes")}
              >
                Lições
              </button>
            </nav>
          </aside>

          <section className="space-y-6">
            {section === "professores" ? (
              <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">Professores</h2>
                    <p className="text-sm text-muted-foreground">
                      Aprove solicitações e gerencie o acesso dos docentes.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <div className="rounded-2xl bg-primary/5 px-3 py-2 text-sm font-medium text-primary">
                      Total de professores: {professores.length}
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
                      Aprovados: {approvedProfessores.length}
                    </div>
                    <div className="rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
                      Aguardando: {pendingProfessores.length}
                    </div>
                  </div>
                </div>

                <Tabs value={activeProfessorTab} onValueChange={(value) => setActiveProfessorTab(value as any)}>
                  <TabsList className="grid w-full grid-cols-2 rounded-full border border-slate-200 bg-slate-100 p-1">
                    <TabsTrigger value="aguardando" className="rounded-full text-sm font-semibold text-slate-700 data-[state=active]:bg-primary data-[state=active]:text-white">
                      Aguardando aprovação
                    </TabsTrigger>
                    <TabsTrigger value="aprovados" className="rounded-full text-sm font-semibold text-slate-700 data-[state=active]:bg-primary data-[state=active]:text-white">
                      Aprovados
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="aguardando" className="pt-4">
                    <div className="overflow-x-auto rounded-3xl border border-slate-200">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nome</TableHead>
                            {/*<TableHead>E-mail</TableHead>*/}
                            <TableHead>Cadastro</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingProfessores.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                                Nenhum professor aguardando aprovação.
                              </TableCell>
                            </TableRow>
                          ) : (
                            pendingProfessores.map((prof) => (
                              <TableRow key={prof.id}>
                                <TableCell>{prof.nome}</TableCell>
                                {/*<TableCell>{prof.email ?? "—"}</TableCell>*/}
                                <TableCell>{prof.criado_em ? format(new Date(prof.criado_em), "dd/MM/yyyy") : "—"}</TableCell>
                                <TableCell className="flex flex-col gap-2 py-4 text-right sm:flex-row sm:justify-end">
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={busyId === prof.id}
                                    onClick={() => handleApprove(prof)}
                                  >
                                    Aprovar
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => setRejectingProfessor(prof)}
                                  >
                                    Rejeitar
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  <TabsContent value="aprovados" className="pt-4">
                    <div className="overflow-x-auto rounded-3xl border border-slate-200">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nome</TableHead>
                            {/*<TableHead>E-mail</TableHead>*/}
                            <TableHead>Data de aprovação</TableHead>
                            <TableHead>Turmas</TableHead>
                            <TableHead>Alunos</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {approvedProfessores.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                                Nenhum professor aprovado ainda.
                              </TableCell>
                            </TableRow>
                          ) : (
                            approvedProfessores.map((prof) => (
                              <TableRow key={prof.id}>
                                <TableCell>{prof.nome}</TableCell>
                                {/*<TableCell>{prof.email ?? "—"}</TableCell>*/}
                                <TableCell>{prof.criado_em ? format(new Date(prof.criado_em), "dd/MM/yyyy") : "—"}</TableCell>
                                <TableCell>{prof.turmasCount}</TableCell>
                                <TableCell>{prof.alunosCount}</TableCell>
                                <TableCell className="flex justify-end py-4">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={busyId === prof.id}
                                    onClick={() => setRevokingProfessor(prof)}
                                  >
                                    Revogar acesso
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="grid gap-4 md:grid-cols-3">
                  <Card className="border-slate-200 bg-slate-50">
                    <CardHeader>
                      <div className="flex items-center gap-2 text-slate-900">
                        <BookOpen className="h-5 w-5 text-primary" />
                        <CardTitle className="text-base">Total de lições</CardTitle>
                      </div>
                      <CardDescription>{lessons.length} lição{lessons.length !== 1 ? "s" : ""}</CardDescription>
                    </CardHeader>
                  </Card>
                  <Card className="border-slate-200 bg-slate-50">
                    <CardHeader>
                      <div className="flex items-center gap-2 text-slate-900">
                        <Users className="h-5 w-5 text-primary" />
                        <CardTitle className="text-base">Níveis</CardTitle>
                      </div>
                      <CardDescription>Distribuição por CEFR</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                      {CEFR_LEVELS.map((level) => (
                        <div key={level} className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-sm">
                          <span>{level}</span>
                          <span className="font-semibold text-slate-900">{lessonsByLevel[level] ?? 0}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                  <Card className="border-slate-200 bg-slate-50">
                    <CardHeader>
                      <div className="flex items-center gap-2 text-slate-900">
                        <CircleDashed className="h-5 w-5 text-primary" />
                        <CardTitle className="text-base">Filtrar</CardTitle>
                      </div>
                      <CardDescription>Escolha um nível para a tabela</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <select
                        value={selectedLevel}
                        onChange={(event) => setSelectedLevel(event.target.value as CefrLevel | "Todos")}
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30"
                      >
                        <option value="Todos">Todos</option>
                        {CEFR_LEVELS.map((level) => (
                          <option key={level} value={level}>{level}</option>
                        ))}
                      </select>
                    </CardContent>
                  </Card>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold">Lições situacionais</h2>
                      <p className="text-sm text-muted-foreground">
                        Todas as lições são carregadas diretamente dos arquivos JSON.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-2 text-sm text-slate-700">
                      Filtrado por: <span className="font-semibold">{selectedLevel}</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Título</TableHead>
                          <TableHead>Nível</TableHead>
                          <TableHead>Fases</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredLessons.map((lesson) => (
                          <TableRow key={lesson.id}>
                            <TableCell>{lesson.id}</TableCell>
                            <TableCell>{lesson.title}</TableCell>
                            <TableCell>{lesson.level}</TableCell>
                            <TableCell>{lesson.phases.length}</TableCell>
                            <TableCell>
                              <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                Ativa
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <AlertDialog open={Boolean(rejectingProfessor)} onOpenChange={(open) => !open && setRejectingProfessor(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Rejeitar professor</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza de que deseja rejeitar {rejectingProfessor?.nome}? Esta ação removerá o professor do painel e do registro de acesso.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleReject}>
                {busyId === rejectingProfessor?.id ? "Processando..." : "Confirmar rejeição"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={Boolean(revokingProfessor)} onOpenChange={(open) => !open && setRevokingProfessor(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Revogar acesso</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza de que deseja revogar o acesso de {revokingProfessor?.nome}? O professor será movido para pendente até nova aprovação.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleRevoke}>
                {busyId === revokingProfessor?.id ? "Processando..." : "Confirmar revogação"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default AdminDashboard;
