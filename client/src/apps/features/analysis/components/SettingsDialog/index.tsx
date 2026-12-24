import React, { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";

import Dialog from "@/components/common/Dialog";
import LoadingPlaceholder from "@/components/layout/LoadingPlaceholder";

import EngineOptionsArea from "./EngineOptionsArea";
import ClassificationOptionsArea from "./ClassificationOptionsArea";
import BoardAndPieces from "@/apps/settings/components/categories/BoardAndPieces";

import SettingsDialogProps from "./SettingsDialogProps";
import * as styles from "./SettingsDialog.module.css";

import iconIconsEngine from "@assets/img/icons/engine.png";

function SettingsDialog({ onClose }: SettingsDialogProps) {
    const { t } = useTranslation("analysis");
    const [ appearanceOpen, setAppearanceOpen ] = useState(false);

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
                <EngineOptionsArea/>
                <ClassificationOptionsArea/>
            </>}
        </div>
    </Dialog>;
}

export default SettingsDialog;
