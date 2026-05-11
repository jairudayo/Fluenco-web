import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useAuth();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  const handleVoltar = () => {
    if (profile?.role === "professor") navigate("/professor");
    else if (profile?.role === "admin") navigate("/admin");
    else if (profile?.role === "aluno") navigate("/aluno");
    else navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
      <span className="text-7xl mb-4" role="img" aria-label="Mapa">
        🗺️
      </span>
      <h1 className="text-3xl font-bold text-primary mb-2">
        Oops! Cette page n'existe pas.
      </h1>
      <p className="text-sm text-muted-foreground max-w-sm mb-6">
        A página que você procura não existe ou foi movida.
      </p>
      <button
        onClick={handleVoltar}
        className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
      >
        Voltar ao início
      </button>
    </div>
  );
};

export default NotFound;
