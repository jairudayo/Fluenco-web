import { Link } from "react-router-dom";

interface HeaderProps {
  rightContent?: React.ReactNode;
}

const Header = ({ rightContent }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="container flex h-14 items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Fluen<span className="text-primary">co</span>
        </Link>
        {rightContent && <div className="flex items-center gap-3">{rightContent}</div>}
      </div>
    </header>
  );
};

export default Header;
