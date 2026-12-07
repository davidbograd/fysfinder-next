// Updated: 2026-12-07 - Crossfade Vis nummer / Kopier, and unmask the number with a short blur.
"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { CrossfadeLabel } from "@/components/ui/crossfade-label";
import { Phone, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhoneButtonProps {
  phoneNumber: string;
  onClick?: () => void;
}

export function PhoneButton({ phoneNumber, onClick }: PhoneButtonProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const userAgent = window.navigator.userAgent.toLowerCase();
      setIsMobile(
        /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
          userAgent
        )
      );
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const maskPhoneNumber = (number: string) => {
    const cleanNumber = number.replace(/[^\d+]/g, "");
    const hasCountryCode = cleanNumber.startsWith("+45");
    const localNumber = hasCountryCode
      ? cleanNumber.slice(3)
      : cleanNumber.replace(/\D/g, "");

    const visibleLocalPart = localNumber
      .slice(0, 4)
      .replace(/(\d{2})(?=\d)/g, "$1 ");

    if (hasCountryCode)
      return `+45 ${visibleLocalPart} XX...`;

    return `${visibleLocalPart} XX...`;
  };

  const handlePhoneAction = async () => {
    if (!isRevealed) {
      // First click - reveal number and track
      setIsRevealed(true);
      onClick?.();
      return;
    }

    // Second click - handle mobile call or copy
    if (isMobile) {
      window.location.href = `tel:${phoneNumber}`;
    } else {
      try {
        await navigator.clipboard.writeText(phoneNumber);
        setIsCopied(true);
        setTimeout(() => {
          setIsCopied(false);
        }, 4000);
      } catch (err) {
        console.error("Failed to copy phone number: ", err);
      }
    }
  };

  return (
    <Button
      variant="outline"
      className="flex w-full items-center justify-between"
      onClick={handlePhoneAction}
    >
      <div className="flex min-w-0 items-center">
        <Phone className="mr-2 h-4 w-4 shrink-0 text-gray-400" />
        <span className="grid min-w-0">
          <span
            className={cn(
              "col-start-1 row-start-1 truncate transition-[opacity,filter] duration-[160ms] ease-[var(--ease-icon)] motion-reduce:transition-none",
              isRevealed
                ? "pointer-events-none opacity-0 blur-[2px]"
                : "opacity-100 blur-none"
            )}
            aria-hidden={isRevealed}
          >
            {maskPhoneNumber(phoneNumber)}
          </span>
          <span
            className={cn(
              "col-start-1 row-start-1 truncate transition-[opacity,filter] duration-[160ms] ease-[var(--ease-icon)] motion-reduce:transition-none",
              isRevealed
                ? "opacity-100 blur-none"
                : "pointer-events-none opacity-0 blur-[2px]"
            )}
            aria-hidden={!isRevealed}
          >
            {phoneNumber}
          </span>
        </span>
      </div>
      <span className="ml-2 grid text-sm text-gray-400">
        <CrossfadeLabel active={!isRevealed}>
          <Eye className="h-4 w-4" />
          Vis nummer
        </CrossfadeLabel>
        <CrossfadeLabel active={isRevealed && isMobile}>Ring op</CrossfadeLabel>
        <CrossfadeLabel active={isRevealed && !isMobile && !isCopied}>
          Kopier
        </CrossfadeLabel>
        <CrossfadeLabel active={isRevealed && !isMobile && isCopied}>
          Kopieret
        </CrossfadeLabel>
      </span>
    </Button>
  );
}
