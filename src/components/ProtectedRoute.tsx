import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  role: "aluno" | "professor" | "admin";
}

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (profile) {
    if (profile.status === "pending") {
      return <Navigate to="/aguardando-aprovacao" replace />;
    }
    if (profile.role !== role) {
      const redirect = profile.role === "professor" ? "/professor" : profile.role === "admin" ? "/admin" : "/aluno";
      return <Navigate to={redirect} replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
