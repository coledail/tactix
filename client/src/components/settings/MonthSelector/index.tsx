import React from "react";

import { useTranslation } from "react-i18next";
import Button from "../../common/Button";

import MonthSelectorProps from "./MonthSelectorProps";
import * as styles from "./MonthSelector.module.css";

import iconInterfaceBack from "@assets/img/interface/previous.svg";
import iconInterfaceNext from "@assets/img/interface/next.svg";

function MonthSelector({ date, onMonthChange, locked }: MonthSelectorProps) {
    const { t, i18n } = useTranslation("common");
    const year = date.getFullYear();
    const month = date.getMonth();
    const nextMonth = new Date(year, month + 1, 1);

    return <div className={styles.wrapper}>
        <Button
            className={styles.selectorButton}
            icon={iconInterfaceBack}
            disabled={locked}
            tooltipContent={t("previousMonth")}
            iconSize="22px"
            onClick={() => onMonthChange(new Date(year, month - 1, 1))}
        />

        <span>{date.toLocaleDateString(i18n.resolvedLanguage, { month: "long", year: "numeric" })}</span>

        <Button
            className={styles.selectorButton}
            icon={iconInterfaceNext}
            disabled={locked || nextMonth > new Date()}
            tooltipContent={t("nextMonth")}
            iconSize="22px"
            onClick={() => onMonthChange(nextMonth)}
        />
    </div>;
}

export default MonthSelector;