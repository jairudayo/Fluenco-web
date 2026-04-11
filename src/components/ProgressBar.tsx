interface ProgressBarProps {
  value: number;
  className?: string;
}

const ProgressBar = ({ value, className = "" }: ProgressBarProps) => {
  return (
    <div className={`h-2 w-full rounded-full bg-muted ${className}`}>
      <div
        className="h-full rounded-full bg-primary transition-all duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
};

export default ProgressBar;
