import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import GlobalLoader from "@/components/GlobalLoader";

const HomeRedirect = () => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <GlobalLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile?.status === "pending") {
    return <Navigate to="/aguardando-aprovacao" replace />;
  }

  if (profile?.role === "professor") {
    return <Navigate to="/professor" replace />;
  }
  if (profile?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }
  return <Navigate to="/aluno" replace />;
};

export default HomeRedirect;
