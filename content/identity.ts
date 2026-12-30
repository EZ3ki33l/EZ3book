export const IDENTITY: {
  handle: string;
  // Adresse publiée dans les mentions légales : la boîte doit exister chez OVH.
  email: string;
  // Empreinte de public/pgp-key.asc (tests/unit/pgp-key.test.ts vérifie qu'elles concordent).
  pgpFingerprint: string;
} = {
  handle: "EZ3ki33l",
  email: "contact@ez3ki33l.ovh",
  pgpFingerprint: "8830 7E0C 46C8 4771 133A C26B FC9B DED8 25E9 4D14",
};
