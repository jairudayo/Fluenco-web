import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import GlobalLoader from "@/components/GlobalLoader";
import Login from "./pages/Login";
import TeacherSignup from "./pages/TeacherSignup";
import AwaitingApproval from "./pages/AwaitingApproval";
import SetPassword from "./pages/SetPassword";
import ChangePassword from "./pages/ChangePassword";
import InviteStudent from "./pages/InviteStudent";
import StudentDashboard from "./pages/StudentDashboard";
import StudentActivity from "./pages/StudentActivity";
import StudentLesson from "./pages/StudentLesson";
import StudentLessons from "./pages/StudentLessons";
import StudentRanking from "./pages/StudentRanking";
import StudentShop from "./pages/StudentShop";
import StudentProfile from "./pages/StudentProfile";
import TeacherDashboard from "./pages/TeacherDashboard";
import CreateActivity from "./pages/CreateActivity";
import TeacherSubmissions from "./pages/TeacherSubmissions";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { loading, user, profile } = useAuth();
  const location = useLocation();
  if (loading) return <GlobalLoader />;

  // Force first-access password change: while must_change_password is true,
  // the only reachable route is /trocar-senha.
  if (user && profile?.must_change_password && location.pathname !== "/trocar-senha") {
    return <Navigate to="/trocar-senha" replace />;
  }

  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/cadastro-professor" element={<TeacherSignup />} />
      <Route path="/aguardando-aprovacao" element={<AwaitingApproval />} />
      <Route path="/definir-senha" element={<SetPassword />} />
      <Route path="/trocar-senha" element={<ChangePassword />} />
      <Route path="/aluno" element={<ProtectedRoute role="aluno"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/aluno/atividade/:id" element={<ProtectedRoute role="aluno"><StudentActivity /></ProtectedRoute>} />
      <Route path="/aluno/licoes" element={<ProtectedRoute role="aluno"><StudentLessons /></ProtectedRoute>} />
      <Route path="/aluno/licao/:id" element={<ProtectedRoute role="aluno"><StudentLesson /></ProtectedRoute>} />
      <Route path="/aluno/ranking" element={<ProtectedRoute role="aluno"><StudentRanking /></ProtectedRoute>} />
      <Route path="/aluno/loja" element={<ProtectedRoute role="aluno"><StudentShop /></ProtectedRoute>} />
      <Route path="/aluno/perfil" element={<ProtectedRoute role="aluno"><StudentProfile /></ProtectedRoute>} />
      <Route path="/professor" element={<ProtectedRoute role="professor"><TeacherDashboard /></ProtectedRoute>} />
      <Route path="/professor/convidar-aluno" element={<ProtectedRoute role="professor"><InviteStudent /></ProtectedRoute>} />
      <Route path="/professor/nova-atividade" element={<ProtectedRoute role="professor"><CreateActivity /></ProtectedRoute>} />
      <Route path="/professor/atividade/:atividadeId/entregas" element={<ProtectedRoute role="professor"><TeacherSubmissions /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
