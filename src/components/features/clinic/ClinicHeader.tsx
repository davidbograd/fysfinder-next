// Updated: 2026-12-07 - Balance the clinic name and use tabular figures for the rating.
import { StarIcon } from "@heroicons/react/24/solid";
import { Clinic } from "@/app/types";
import VerifiedCheck from "@/assets/icons/verified-check.svg";
import Image from "next/image";
import { FaWheelchair } from "react-icons/fa";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ClinicProfileLogo } from "@/components/features/clinic/ClinicProfileLogo";

interface ClinicHeaderProps {
  clinic: Clinic;
}

export function ClinicHeader({ clinic }: ClinicHeaderProps) {
  return (
    <div className="border-b border-gray-200 pb-6 mb-8">
      <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:gap-6">
        {clinic.logo_url?.trim() ? (
          <ClinicProfileLogo
            logoUrl={clinic.logo_url}
            website={null}
            klinikNavn={clinic.klinikNavn}
            className="shrink-0 self-start lg:self-auto"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="mb-4 break-words text-balance text-3xl font-semibold leading-normal md:text-4xl lg:text-5xl">
            {clinic.klinikNavn}
            {clinic.verified_klinik && (
              <TooltipProvider delayDuration={50}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Image
                      src={VerifiedCheck}
                      alt="Verified clinic"
                      width={32}
                      height={32}
                      className="w-5 md:w-6 lg:w-8 h-5 md:h-6 lg:w-8 inline-block align-middle ml-2 -mt-1"
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="font-normal">
                    <p>Denne klinik er verificeret af Fysfinder.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </h1>

          <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
            {/* Review Section */}
            <div className="flex items-center">
              <StarIcon className="h-6 w-6 text-amber-500 mr-2" />
              <span className="mr-2 font-semibold tabular-nums">
                {clinic.avgRating != null ? clinic.avgRating.toFixed(1) : "N/A"}
              </span>
              <span className="text-gray-500">
                ({clinic.ratingCount} anmeldelser)
              </span>
            </div>

            {/* Address + accessibility badges on one line when space allows */}
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-gray-500">
                {clinic.adresse}, {clinic.postnummer} {clinic.lokation}
              </p>
              {(clinic.handicapadgang || clinic.god_adgang_verificeret) && (
                <div className="flex shrink-0 items-center gap-2">
                  {clinic.handicapadgang && (
                    <TooltipProvider delayDuration={50}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <FaWheelchair className="h-4 w-4 text-logo-blue" />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="font-normal">
                          <p>Kørestolsvenlig indgang</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}

                  {clinic.god_adgang_verificeret && (
                    <TooltipProvider delayDuration={50}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Image
                            src="/images/klinik/god-adgang-badge.png"
                            alt="God Adgang badge"
                            width={16}
                            height={16}
                            className="h-4 w-4 cursor-pointer"
                          />
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="font-normal">
                          <p>Klinik er registret hos God Adgang</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
