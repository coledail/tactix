import React from "react";
import { useTranslation } from "react-i18next";

import AnalysisTab from "@analysis/constants/AnalysisTab";
import useAnalysisTabStore from "@analysis/stores/AnalysisTabStore";
import Button from "@/components/common/Button";

import labIcon from "@assets/img/interface/lab.svg";
import reportIcon from "@assets/img/interface/report.svg";
import engineIcon from "@assets/img/icons/engine.svg";
import * as styles from "./TabBar.module.css";

function TabBar() {
    const { t } = useTranslation("analysis");

    const { activeTab, setActiveTab } = useAnalysisTabStore();

    return <div className={styles.wrapper}>
        <Button
            className={styles.button}
            icon={reportIcon}
            iconSize="18px"
            pressed={activeTab == AnalysisTab.REPORT}
            onClick={() => setActiveTab(AnalysisTab.REPORT)}
        >
            {t("analysisTabBar.report")}
        </Button>

        <Button
            className={styles.button}
            icon={engineIcon}
            iconSize="18px"
            pressed={activeTab == AnalysisTab.ANALYSIS}
            onClick={() => setActiveTab(AnalysisTab.ANALYSIS)}
        >
            {t("analysisTabBar.analysis")}
        </Button>
        <Button
            className={styles.button}
            icon={labIcon} iconSize="18px"
            pressed={activeTab === AnalysisTab.LAB}
            onClick={() => setActiveTab(AnalysisTab.LAB)}
        >
            {t("analysisTabBar.lab")}
        </Button>
    </div>;
}

export default TabBar;
