import { NavLink } from "react-router-dom";
import { Home, Trophy, GraduationCap, ShoppingBag } from "lucide-react";

const items = [
  { to: "/aluno", label: "Início", Icon: Home, end: true },
  { to: "/aluno/ranking", label: "Ranking", Icon: Trophy, end: false },
  { to: "/aluno/licoes", label: "Lições", Icon: GraduationCap, end: false },
  { to: "/aluno/loja", label: "Loja", Icon: ShoppingBag, end: false },
];

const StudentBottomNav = () => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <ul className="container max-w-2xl flex items-center justify-around h-16">
        {items.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
                  isActive ? "text-accent" : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default StudentBottomNav;
