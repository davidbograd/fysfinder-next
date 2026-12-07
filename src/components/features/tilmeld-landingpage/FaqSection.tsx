// Updated: 2026-12-07 - Clinic landing FAQ uses the shared FAQ section (split layout + FAQ schema).
import { FaqSection as StandardFaqSection } from "@/components/features/faq/FaqSection";

interface FaqItem {
  question: string;
  answer: string;
}

const faqItems: FaqItem[] = [
  {
    question: "Er det virkelig gratis at oprette sin klinik på Fysfinder?",
    answer:
      "Ja. Det er 100% gratis at oprette og verificere din klinik på Fysfinder. Du kan til enhver tid vælge at opgradere til Premium, men det er helt frivilligt og uden binding.",
  },
  {
    question: "Hvor mange patienter kan jeg forvente?",
    answer:
      "Det afhænger af dit område, din profil og hvor mange patienter der søger. Mange klinikker oplever løbende nye henvendelser gennem Fysfinder, og en stærk profil kan øge din synlighed yderligere.",
  },
  {
    question: "Hvor lang tid tager det at oprette sig?",
    answer:
      "Det tager under 2 minutter at oprette din klinik, og du kan være live inden for 24 timer.",
  },
  {
    question: "Skal jeg selv gøre noget efter oprettelse?",
    answer:
      "Nej. Når din profil er oprettet, bliver du automatisk synlig for patienter, der søger i dit område.",
  },
  {
    question: "Hvordan kontakter patienter mig?",
    answer:
      "Patienter kan kontakte dig direkte via din profil, hvor de finder dine kontaktoplysninger og kan gå videre til din hjemmeside.",
  },
  {
    question: "Hvordan får jeg flere patienter som fysioterapeut?",
    answer:
      "En effektiv måde er at blive synlig der, hvor patienter aktivt søger. Fysfinder samler patienter, der leder efter fysioterapi i deres lokalområde, og gør det nemt for dem at finde din klinik.",
  },
  {
    question: "Hvordan bliver min klinik fundet på Google?",
    answer:
      "Fysfinder arbejder med SEO og synlighed på Google, så patienter lettere finder fysioterapeuter gennem platformen - uden at du selv skal bruge tid på annoncer eller SEO.",
  },
];

export function FaqSection() {
  return (
    <StandardFaqSection
      layout="split"
      title="Fysfinder FAQ"
      className="w-full bg-background py-16 md:py-20"
      containerClassName="mx-auto w-full max-w-[1440px] px-5 sm:px-6 lg:px-8"
      items={faqItems.map((item) => ({
        question: item.question,
        answer: item.answer,
        answerText: item.answer,
      }))}
    />
  );
}
