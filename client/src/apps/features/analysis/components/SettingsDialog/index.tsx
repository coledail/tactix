import React, { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";

import Dialog from "@/components/common/Dialog";
import LoadingPlaceholder from "@/components/layout/LoadingPlaceholder";
import LocalStorageKey from "@/constants/LocalStorageKey";
import languages from "@/i18n/languages";
import DropdownSetting from "@/components/settings/DropdownSetting";

import EngineOptionsArea from "./EngineOptionsArea";
import ClassificationOptionsArea from "./ClassificationOptionsArea";
import BoardAndPieces from "@/components/settings/BoardAndPieces";

import SettingsDialogProps from "./SettingsDialogProps";
import * as styles from "./SettingsDialog.module.css";

const languageOptions = languages.map(({ id, label }) => ({ value: id, label }));

function SettingsDialog({ onClose }: SettingsDialogProps) {
    const { t, i18n } = useTranslation(["analysis", "common"]);
    const [ appearanceOpen, setAppearanceOpen ] = useState(false);
    const selectedLanguage = i18n.language?.split("-")[0].toLowerCase();
    const language = languageOptions.find(option => option.value === selectedLanguage)
        ?? languageOptions.find(option => option.value === "en");

    function changeLanguage(id: string) {
        void i18n.changeLanguage(id);
        localStorage.setItem(LocalStorageKey.PREFERRED_LANGUAGE, id);
    }

    return <Dialog
        className={styles.settingsDialog}
        onClose={onClose}
    >
        <div className={styles.header} style={{ paddingRight: "50px" }}>
            <button
                className={styles.tab}
                aria-pressed={!appearanceOpen}
                onClick={() => setAppearanceOpen(false)}
            >
                {t("settings.title")}
            </button>
            <button
                className={styles.tab}
                aria-pressed={appearanceOpen}
                onClick={() => setAppearanceOpen(true)}
            >
                {t("settings.appearance.title")}
            </button>
        </div>

        <div key={String(appearanceOpen)} className={styles.content}>
            {appearanceOpen ? (
                <Suspense fallback={<LoadingPlaceholder style={{ height: "auto" }}/>}>
                    <BoardAndPieces/>
                </Suspense>
            ) : <>
                <div className={styles.setting}>
                    <span>{t("language", { ns: "common" })}</span>
                    <DropdownSetting
                        ariaLabel={t("language", { ns: "common" })}
                        options={languageOptions}
                        value={language}
                        onSelect={option => {
                            if (option) changeLanguage(option.value);
                        }}
                    />
                </div>
                <EngineOptionsArea/>
                <ClassificationOptionsArea/>
            </>}
        </div>
    </Dialog>;
}

export default SettingsDialog;
