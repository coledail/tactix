import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import httpApi from "i18next-http-backend";

import { assetRoot } from "@/lib/assets";
import LocalStorageKey from "@/constants/LocalStorageKey";

import supportedLanguages from "./supportedLanguages.json";

i18next
    .use(initReactI18next)
    .use(httpApi)
    .init({
        fallbackLng: "en",
        ns: ["common", "analysis"],
        defaultNS: "common",
        supportedLngs: supportedLanguages,
        nonExplicitSupportedLngs: true,
        backend: { loadPath: assetRoot + "locales/{{lng}}/{{ns}}.json" }
    })
    .then(() => {
        const preferredLanguage = localStorage.getItem(
            LocalStorageKey.PREFERRED_LANGUAGE
        );

        if (!preferredLanguage) return;
        const baseLanguage = preferredLanguage.split("-")[0].toLowerCase();
        if (!supportedLanguages.includes(baseLanguage)) return;

        i18next.changeLanguage(preferredLanguage);
    });