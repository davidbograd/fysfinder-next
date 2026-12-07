// On a phone the rating takes its own row, so a long title cannot push it off screen.
import { StarRating } from "@/components/ui/star-rating";
import { PublishedToolRating } from "@/lib/tools/tool-ratings";
import { cn } from "@/lib/utils";

interface ToolRatingSummaryProps {
  rating?: PublishedToolRating | null;
  className?: string;
}

/**
 * Displays the same rating the tool publishes in its JSON-LD, so the visible
 * number can never drift from the marked-up one. Renders nothing for tools that
 * publish no rating yet.
 */
export function ToolRatingSummary({
  rating,
  className,
}: ToolRatingSummaryProps) {
  if (!rating) return null;

  return (
    <StarRating
      value={Number(rating.ratingValue)}
      count={Number(rating.reviewCount)}
      className={cn("shrink-0 max-sm:w-full max-sm:basis-full", className)}
    />
  );
}
