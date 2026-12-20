"use client";

import { useEffect } from "react";
import { localeFromLanguages } from "@/lib/i18n/locales";

export function LanguageRedirect() {
  useEffect(() => {
    window.location.replace(`/${localeFromLanguages(navigator.languages)}/`);
  }, []);
  return null;
}
