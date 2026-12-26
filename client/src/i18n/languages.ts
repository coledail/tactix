import LanguageOption from "@/types/LanguageOption";

import supportedLanguages from "./supportedLanguages.json";

const languages: LanguageOption[] = [
    {
        id: "en",
        label: "English"
    },
    {
        id: "hi",
        label: "हिन्दी"
    },
    {
        id: "es",
        label: "Español"
    },
    {
        id: "pt",
        label: "Português"
    },
    {
        id: "zh",
        label: "中文"
    }
].filter(language => supportedLanguages.includes(language.id));

export default languages;