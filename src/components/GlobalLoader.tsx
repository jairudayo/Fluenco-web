import flameLogo from "@/assets/fluenco-flame.png";

const GlobalLoader = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-6">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2 shadow-sm">
        <img src={flameLogo} alt="Fluenco" className="h-full w-full object-contain" />
      </span>
      <h1 className="text-4xl font-extrabold tracking-tight text-primary animate-pulse-soft">
        Fluen<span className="text-accent">co</span>
      </h1>
      <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
};

export default GlobalLoader;
