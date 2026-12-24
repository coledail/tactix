import React from "react";
import { useTranslation } from "react-i18next";

import Button from "@/components/common/Button";

import AnalyzeButtonProps from "./AnalyzeButtonProps";
import * as styles from "./AnalyzeButton.module.css";

import iconAnalysis from "@assets/img/interface/analysis.svg";

function AnalyzeButton({
    style,
    onClick,
    labelKey = "analyzeButton"
}: AnalyzeButtonProps) {
    const { t } = useTranslation("analysis");

    return <Button
        className={styles.analyzeButton}
        style={style}
        icon={iconAnalysis}
        iconSize="26px"
        onClick={onClick}
    >
        {t(labelKey)}
    </Button>;
}

export default AnalyzeButton;