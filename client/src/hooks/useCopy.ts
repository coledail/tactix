import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import copyIcon from "@assets/img/interface/copy.svg";
import checkIcon from "@assets/img/interface/check.svg";
import errorIcon from "@assets/img/interface/error.svg";

function useCopy(value: string, label: string) {
    const { t } = useTranslation("common");
    const [ result, setResult ] = useState<"copied" | "failed">();

    useEffect(() => {
        if (!result) return;
        const timer = setTimeout(() => setResult(undefined), 2000);
        return () => clearTimeout(timer);
    }, [result]);

    async function copy() {
        setResult(undefined);
        try {
            await navigator.clipboard.writeText(value);
            setResult("copied");
        } catch {
            setResult("failed");
        }
    }

    return {
        copy,
        icon: result == "copied" ? checkIcon : result == "failed" ? errorIcon : copyIcon,
        label: result ? t("shareGame." + result) : label
    };
}

export default useCopy;
