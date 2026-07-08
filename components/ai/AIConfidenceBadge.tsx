import { Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function AIConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(Math.max(0, Math.min(1, confidence)) * 100);
  const variant = pct >= 75 ? "emerald" : pct >= 50 ? "electric" : "amber";
  return (
    <Badge variant={variant}>
      <Gauge className="h-3 w-3" /> {pct}% confidence
    </Badge>
  );
}
