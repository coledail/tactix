import LanguageOption from "@/types/LanguageOption";

import iconFlagsGb from "@assets/img/flags/GB.png";
import iconFlagsIn from "@assets/img/flags/IN.png";
import iconFlagsEs from "@assets/img/flags/ES.png";
import iconFlagsPt from "@assets/img/flags/PT.png";
import iconFlagsCn from "@assets/img/flags/CN.png";

import supportedLanguages from "./supportedLanguages.json";

const languages: LanguageOption[] = [
    {
        id: "en",
        label: "English",
        flag: iconFlagsGb
    },
    {
        id: "hi",
        label: "हिन्दी",
        flag: iconFlagsIn
    },
    {
        id: "es",
        label: "Español",
        flag: iconFlagsEs
    },
    {
        id: "pt",
        label: "Português",
        flag: iconFlagsPt
    },
    {
        id: "zh",
        label: "中文",
        flag: iconFlagsCn
    }
].filter(language => supportedLanguages.includes(language.id));

export default languages;