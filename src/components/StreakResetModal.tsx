import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  streakAnterior: number;
}

const StreakResetModal = ({ open, onOpenChange, streakAnterior }: Props) => {
  const navigate = useNavigate();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">Seu streak foi zerado 😔</DialogTitle>
          <DialogDescription className="text-center pt-2">
            Você não completou nenhuma lição ontem e seu streak de{" "}
            <span className="font-bold text-foreground">{streakAnterior} dias</span> foi perdido.
            Que tal recomeçar hoje?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <button
            onClick={() => {
              onOpenChange(false);
              navigate("/aluno/licoes");
            }}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
          >
            Começar agora
          </button>
          <button
            onClick={() => onOpenChange(false)}
            className="w-full rounded-lg bg-muted px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
          >
            Fechar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StreakResetModal;
