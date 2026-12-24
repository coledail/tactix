import React, { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";

import Dialog from "@/components/common/Dialog";
import LoadingPlaceholder from "@/components/layout/LoadingPlaceholder";
import LocalStorageKey from "@/constants/LocalStorageKey";
import languages from "@/i18n/languages";

import EngineOptionsArea from "./EngineOptionsArea";
import ClassificationOptionsArea from "./ClassificationOptionsArea";
import BoardAndPieces from "@/components/settings/BoardAndPieces";

import SettingsDialogProps from "./SettingsDialogProps";
import * as styles from "./SettingsDialog.module.css";

import iconIconsEngine from "@assets/img/icons/engine.svg";

function SettingsDialog({ onClose }: SettingsDialogProps) {
    const { t, i18n } = useTranslation(["analysis", "common"]);
    const [ appearanceOpen, setAppearanceOpen ] = useState(false);
    const selectedLanguage = i18n.language?.split("-")[0].toLowerCase();
    const language = languages.find(option => option.id === selectedLanguage)?.id ?? "en";

    function changeLanguage(event: React.ChangeEvent<HTMLSelectElement>) {
        const id = event.target.value;
        void i18n.changeLanguage(id);
        localStorage.setItem(LocalStorageKey.PREFERRED_LANGUAGE, id);
    }

    return <Dialog
        className={styles.settingsDialog}
        onClose={onClose}
    >
        <div className={styles.header} style={{ paddingRight: "50px" }}>
            <img
                src={iconIconsEngine}
                height={30}
            />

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
                <label className={styles.setting}>
                    {t("language", { ns: "common" })}
                    <select className={styles.languageSelect} value={language} onChange={changeLanguage}>
                        {languages.map(option => <option key={option.id} value={option.id} lang={option.id}>
                            {option.label}
                        </option>)}
                    </select>
                </label>
                <EngineOptionsArea/>
                <ClassificationOptionsArea/>
            </>}
        </div>
    </Dialog>;
}

export default SettingsDialog;
