import { Scissors, type LucideIcon } from "lucide-react";

// O Cliste atende apenas barbearias. Mantido para telas antigas (admin) que exibem o nicho.
export type Vertical = { id: string; label: string; noun: string; icon: LucideIcon };

const BARBEARIA: Vertical = { id: "barbershop", label: "Barbearia", noun: "Cliente", icon: Scissors };

export function getVertical(_businessType?: string | null): Vertical {
  return BARBEARIA;
}
