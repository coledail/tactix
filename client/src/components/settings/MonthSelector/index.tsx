import React, { useState } from "react";

import { useTranslation } from "react-i18next";
import Button from "../../common/Button";

import MonthSelectorProps from "./MonthSelectorProps";
import * as styles from "./MonthSelector.module.css";

import iconInterfaceBack from "@assets/img/interface/previous.svg";
import iconInterfaceNext from "@assets/img/interface/next.svg";

function MonthSelector({ 
    onMonthChange, 
    allowFuture, 
    locked
}: MonthSelectorProps) {
    const { t, i18n } = useTranslation("common");
    const [ date, setDate ] = useState(() => new Date());
    const year = date.getFullYear();
    const month = date.getMonth();
    const nextDisabled = locked || (!allowFuture && new Date(year, month + 1, 1) > new Date());

    function incrementMonth(offset: number) {
        const next = new Date(year, month + offset, 1);
        setDate(next);
        onMonthChange?.(next.getMonth() + 1, next.getFullYear());
    }

    return <div className={styles.wrapper}>
        <Button
            className={styles.selectorButton}
            icon={iconInterfaceBack}
            disabled={locked}
            tooltipContent={t("previousMonth")}
            iconSize="22px"
            onClick={() => incrementMonth(-1)}
        />

        <span>{date.toLocaleDateString(i18n.resolvedLanguage, { month: "long", year: "numeric" })}</span>

        <Button
            className={styles.selectorButton}
            icon={iconInterfaceNext}
            disabled={nextDisabled}
            tooltipContent={t("nextMonth")}
            iconSize="22px"
            onClick={() => incrementMonth(1)}
        />
    </div>;
}

export default MonthSelector;