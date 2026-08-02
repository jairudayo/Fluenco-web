import { Link } from "react-router-dom";
import flameLogo from "@/assets/fluenco-flame.png";

interface HeaderProps {
  rightContent?: React.ReactNode;
  streakPulse?: boolean;
}

const Header = ({ rightContent, streakPulse }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 bg-primary text-primary-foreground">
      <div className="container flex h-14 items-center justify-between">
        <Link to="/" className="flex items-center text-xl font-bold tracking-tight text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white p-1" style={{ marginRight: "0.5rem" }}>
            <img src={flameLogo} alt="Fluenco" className="h-full w-full object-contain" />
          </span>
          Fluen<span className="text-accent">co</span>
        </Link>
        {rightContent && (
          <div className={`flex items-center gap-3 ${streakPulse ? "[&_.streak-chip]:animate-pulse-soft" : ""}`}>
            {rightContent}
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
