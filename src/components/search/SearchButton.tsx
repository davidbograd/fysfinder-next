"use client";
// Updated: 2026-12-07 - Shared button press, and the Find label stays in layout while the spinner runs.

import React, { useState } from "react";
import { useSearch } from "./SearchProvider";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SearchButtonProps {
  text?: string;
  className?: string;
  onSearchExecuted?: (results: unknown) => void;
}

export const SearchButton: React.FC<SearchButtonProps> = ({
  text = "Find",
  className = "",
}) => {
  const [isSearching, setIsSearching] = useState(false);
  const { navigateToSearch } = useSearch();

  const handleClick = async () => {
    setIsSearching(true);

    try {
      await navigateToSearch();
    } catch (error) {
      console.error("Search error:", error);
      alert("Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Button
      onClick={handleClick}
      disabled={isSearching}
      aria-label={isSearching ? "Søger..." : text}
      className={cn(
        "h-auto w-full gap-2 bg-[#0b5b43] px-8 py-3 text-base font-medium text-white shadow-sm hover:bg-[#084c39] hover:shadow-md disabled:opacity-100",
        className
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        <span
          className={cn(
            "inline-flex items-center gap-2",
            isSearching && "invisible"
          )}
          aria-hidden={isSearching}
        >
          <Search className="h-5 w-5" />
          <span>{text}</span>
        </span>
        {isSearching ? (
          <span
            className="absolute inset-0 flex items-center justify-center"
            aria-hidden
          >
            <span className="h-4 w-4 animate-[spin_0.6s_linear_infinite] rounded-full border-b-2 border-white" />
          </span>
        ) : null}
      </span>
    </Button>
  );
};
