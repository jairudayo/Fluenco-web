import { Link } from "react-router-dom";

interface HeaderProps {
  rightContent?: React.ReactNode;
  streakPulse?: boolean;
}

const Header = ({ rightContent, streakPulse }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 bg-primary text-primary-foreground">
      <div className="container flex h-14 items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-tight text-white">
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
