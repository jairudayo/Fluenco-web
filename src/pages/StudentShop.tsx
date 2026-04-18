import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import StudentBottomNav from "@/components/StudentBottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { molduraClasses } from "@/lib/ranking-utils";

interface Item {
  id: string;
  nome: string;
  descricao: string | null;
  tipo: string;
  preco: number;
  preview: string;
  ordem: number;
}

interface AlunoItem {
  item_id: string;
  ativo: boolean;
}

type Filtro = "todos" | "avatar" | "moldura" | "protecao_streak";

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "avatar", label: "Avatares" },
  { id: "moldura", label: "Molduras" },
  { id: "protecao_streak", label: "Especiais" },
];

const StudentShop = () => {
  const { profile, updateProfile, refreshProfile } = useAuth();
  const [itens, setItens] = useState<Item[]>([]);
  const [comprados, setComprados] = useState<AlunoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [acaoEm, setAcaoEm] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);
    try {
      const [itensRes, compradosRes] = await Promise.all([
        supabase.from("loja_itens").select("*").eq("ativo", true).order("ordem"),
        supabase.from("aluno_itens").select("item_id, ativo").eq("aluno_id", profile.id),
      ]);
      if (itensRes.error) throw itensRes.error;
      if (compradosRes.error) throw compradosRes.error;
      setItens((itensRes.data as Item[]) ?? []);
      setComprados((compradosRes.data as AlunoItem[]) ?? []);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const compradosMap = useMemo(() => {
    const m = new Map<string, boolean>();
    comprados.forEach((c) => m.set(c.item_id, c.ativo));
    return m;
  }, [comprados]);

  const itensFiltrados = useMemo(
    () => (filtro === "todos" ? itens : itens.filter((i) => i.tipo === filtro)),
    [itens, filtro]
  );

  const comprarItem = async (item: Item) => {
    if (!profile || acaoEm) return;
    if (profile.francs < item.preco) return;
    setAcaoEm(item.id);
    try {
      const novoSaldo = profile.francs - item.preco;
      const { error: errFrancs } = await supabase
        .from("profiles")
        .update({ francs: novoSaldo })
        .eq("id", profile.id);
      if (errFrancs) throw errFrancs;

      const { error: errItem } = await supabase
        .from("aluno_itens")
        .insert({ aluno_id: profile.id, item_id: item.id, ativo: false });
      if (errItem) {
        // reverter
        await supabase.from("profiles").update({ francs: profile.francs }).eq("id", profile.id);
        throw errItem;
      }

      if (item.tipo === "protecao_streak") {
        await supabase
          .from("profiles")
          .update({ protecoes_streak: profile.protecoes_streak + 1 })
          .eq("id", profile.id);
        updateProfile({
          francs: novoSaldo,
          protecoes_streak: profile.protecoes_streak + 1,
        });
        toast.success("Proteção de streak adquirida! 🛡️");
      } else {
        updateProfile({ francs: novoSaldo });
        toast.success("Item comprado! Agora você pode equipá-lo.");
      }

      setComprados((c) => [...c, { item_id: item.id, ativo: false }]);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível concluir a compra.");
    } finally {
      setAcaoEm(null);
    }
  };

  const equiparItem = async (item: Item) => {
    if (!profile || acaoEm) return;
    setAcaoEm(item.id);
    try {
      // Desequipar outros do mesmo tipo
      const idsMesmoTipo = comprados
        .filter((c) => c.ativo)
        .map((c) => itens.find((i) => i.id === c.item_id))
        .filter((i): i is Item => !!i && i.tipo === item.tipo)
        .map((i) => i.id);

      if (idsMesmoTipo.length > 0) {
        await supabase
          .from("aluno_itens")
          .update({ ativo: false })
          .eq("aluno_id", profile.id)
          .in("item_id", idsMesmoTipo);
      }

      const { error: errEq } = await supabase
        .from("aluno_itens")
        .update({ ativo: true })
        .eq("aluno_id", profile.id)
        .eq("item_id", item.id);
      if (errEq) throw errEq;

      const campo: "avatar_equipado" | "moldura_equipada" =
        item.tipo === "avatar" ? "avatar_equipado" : "moldura_equipada";
      const patchProfile =
        campo === "avatar_equipado"
          ? { avatar_equipado: item.preview }
          : { moldura_equipada: item.preview };
      await supabase.from("profiles").update(patchProfile).eq("id", profile.id);

      setComprados((c) =>
        c.map((it) => {
          if (idsMesmoTipo.includes(it.item_id)) return { ...it, ativo: false };
          if (it.item_id === item.id) return { ...it, ativo: true };
          return it;
        })
      );
      updateProfile(patchProfile);
      toast.success("Item equipado!");
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível equipar o item.");
      await refreshProfile();
    } finally {
      setAcaoEm(null);
    }
  };

  const renderPreview = (item: Item) => {
    if (item.tipo === "moldura") {
      return (
        <div
          className={`h-16 w-16 rounded-full bg-muted flex items-center justify-center text-2xl ${molduraClasses(
            item.preview
          )}`}
        >
          🧑‍🎓
        </div>
      );
    }
    return <div className="text-5xl">{item.preview}</div>;
  };

  const renderBotao = (item: Item) => {
    const comprado = compradosMap.has(item.id);
    const equipado = compradosMap.get(item.id) === true;
    const semGrana = !comprado && (profile?.francs ?? 0) < item.preco;
    const carregando = acaoEm === item.id;

    if (item.tipo === "protecao_streak") {
      return (
        <button
          onClick={() => comprarItem(item)}
          disabled={semGrana || carregando}
          className="w-full h-9 rounded-lg text-xs font-semibold transition-colors bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {carregando ? "..." : semGrana ? "Sem Francs" : "Comprar"}
        </button>
      );
    }

    if (equipado) {
      return (
        <button disabled className="w-full h-9 rounded-lg text-xs font-semibold bg-success text-success-foreground opacity-90">
          Equipado ✓
        </button>
      );
    }
    if (comprado) {
      return (
        <button
          onClick={() => equiparItem(item)}
          disabled={carregando}
          className="w-full h-9 rounded-lg text-xs font-semibold bg-accent text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
        >
          {carregando ? "..." : "Equipar"}
        </button>
      );
    }
    return (
      <button
        onClick={() => comprarItem(item)}
        disabled={semGrana || carregando}
        className="w-full h-9 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {carregando ? "..." : semGrana ? "Sem Francs" : "Comprar"}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      <main className="container py-6 max-w-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Loja</h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-francs-bg px-3 py-1.5 text-francs-text font-bold text-sm">
            💰 {profile?.francs ?? 0}
          </span>
        </div>

        {/* Filtros */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filtro === f.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="fluenco-card text-center space-y-2">
            <p className="text-sm text-muted-foreground">Erro ao carregar a loja.</p>
            <button onClick={fetchData} className="text-xs font-semibold text-accent hover:underline">
              Tentar novamente
            </button>
          </div>
        ) : itensFiltrados.length === 0 ? (
          <div className="fluenco-card text-center py-8">
            <p className="text-sm text-muted-foreground">Nenhum item nessa categoria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {itensFiltrados.map((item) => (
              <div key={item.id} className="fluenco-card flex flex-col items-center gap-2 text-center">
                <div className="flex-1 flex items-center justify-center min-h-[68px]">
                  {renderPreview(item)}
                </div>
                <p className="text-xs font-semibold text-foreground line-clamp-1">{item.nome}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-francs-text">
                  💰 {item.preco}
                </span>
                {renderBotao(item)}
              </div>
            ))}
          </div>
        )}
      </main>
      <StudentBottomNav />
    </div>
  );
};

export default StudentShop;
