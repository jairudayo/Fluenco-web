import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";

const AwaitingApproval = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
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
      <main className="container flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-8">
        <div className="w-full max-w-md fluenco-card text-center space-y-4">
          <div className="text-5xl">⏳</div>
          <h1 className="text-2xl font-bold">Conta em análise</h1>
          <p className="text-sm text-muted-foreground">
            {profile?.nome ? `Olá, ${profile.nome}! ` : ""}
            Sua conta de professor foi recebida e está aguardando aprovação da equipe Fluenco.
            Você receberá acesso assim que for liberada.
          </p>
          <p className="text-xs text-muted-foreground">
            Em caso de dúvida, entre em contato com a coordenação do CEL.
          </p>
        </div>
      </main>
    </div>
  );
};

export default AwaitingApproval;