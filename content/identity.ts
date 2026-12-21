import type { LocalizedText } from "@/lib/i18n/pick";

export const IDENTITY: {
  handle: string;
  // Empreinte de public/pgp-key.asc (tests/unit/pgp-key.test.ts vérifie qu'elles concordent).
  pgpFingerprint: string;
  contactNote: LocalizedText;
} = {
  handle: "EZ3ki33l",
  pgpFingerprint: "8830 7E0C 46C8 4771 133A C26B FC9B DED8 25E9 4D14",
  contactNote: {
    fr: "Le formulaire est le moyen le plus direct de me joindre.",
    en: "The form is the most direct way to reach me.",
  },
};
