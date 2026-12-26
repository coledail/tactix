import React from "react";
import { useTranslation } from "react-i18next";

import { Classification } from "shared/constants/Classification";
import { classificationImages, classificationNames } from "@analysis/constants/classifications";
import useSettingsStore from "@/stores/SettingsStore";
import SwitchSetting from "@/components/settings/SwitchSetting";
import Separator from "@/components/common/Separator";
import * as categoryStyles from "@/components/settings/Category.module.css";
import * as styles from "../SettingsDialog.module.css";

const options = [
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.TRICKY,
    Classification.THEORY
] as const;

function ClassificationOptionsArea() {
    const { t } = useTranslation("analysis");
    const { settings, setSettings } = useSettingsStore();
    const { classifications, engine } = settings.analysis;

    return <div className={categoryStyles.wrapper}>
        <b className={categoryStyles.header}>
            {t("settings.classifications.title")}
        </b>
        <Separator className={categoryStyles.separator} />

        <div className={styles.setting}>
            <span>{t("settings.classifications.hide")}</span>
            <SwitchSetting
                ariaLabel={t("settings.classifications.hide")}
                checked={classifications.hide}
                onChange={checked => setSettings(draft => {
                    draft.analysis.classifications.hide = checked;
                    return draft;
                })}
            />
        </div>

        {options.map(option => {
            const theory = option === Classification.THEORY;
            const label = t(theory ? "settings.classifications.theory" : classificationNames[option]);
            return <div className={styles.setting} key={option}>
                <div className={styles.subsetting}>
                    <img className={styles.settingIcon} src={classificationImages[option]} alt=""/>
                    <span>{label}</span>
                </div>
                <SwitchSetting
                    ariaLabel={label}
                    checked={classifications.included[option]}
                    disabled={!theory && engine.lines < 2}
                    onChange={checked => setSettings(draft => {
                        draft.analysis.classifications.included[option] = checked;
                        return draft;
                    })}
                />
            </div>;
        })}
    </div>;
}

export default ClassificationOptionsArea;
