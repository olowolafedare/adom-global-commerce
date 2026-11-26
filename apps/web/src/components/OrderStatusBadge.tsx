import { Badge } from "@/components/ui/badge";
import { stageLabel, stageIndex } from "@/lib/adom";

const COLORS: Record<number, string> = {
  0: "bg-muted text-muted-foreground",
  1: "bg-secondary text-secondary-foreground",
  2: "bg-secondary text-secondary-foreground",
  3: "bg-adom-moss/20 text-primary",
  4: "bg-primary text-primary-foreground",
  5: "bg-adom-amber text-adom-deep",
  6: "bg-primary/15 text-primary",
};

export function OrderStatusBadge({ stage }: { stage?: string }) {
  const idx = stageIndex(stage);
  return (
    <Badge className={`${COLORS[idx] ?? COLORS[0]} shrink-0 whitespace-nowrap`}>
      {stageLabel(stage)}
    </Badge>
  );
}
