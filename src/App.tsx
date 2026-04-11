import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import StudentActivity from "./pages/StudentActivity";
import StudentLesson from "./pages/StudentLesson";
import TeacherDashboard from "./pages/TeacherDashboard";
import CreateActivity from "./pages/CreateActivity";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/aluno" element={<StudentDashboard />} />
          <Route path="/aluno/atividade/:id" element={<StudentActivity />} />
          <Route path="/aluno/licao/:id" element={<StudentLesson />} />
          <Route path="/professor" element={<TeacherDashboard />} />
          <Route path="/professor/nova-atividade" element={<CreateActivity />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
