import React from "react";

import LogMessageTheme from "./Theme";
import LogMessageProps from "./LogMessageProps";
import * as styles from "./LogMessage.module.css";

import iconInterfaceError from "@assets/img/interface/error.svg";

const themeColours: Record<LogMessageTheme, string> = {
    info: "var(--color-info-background)",
    success: "var(--color-success-background)",
    warn: "var(--color-warning-background)",
    error: "var(--color-danger-background)"
};

function LogMessage({
    children,
    className,
    style,
    theme,
    includeIcon = true
}: LogMessageProps) {
    return <span
        className={`${styles.wrapper} ${className}`}
        style={{
            backgroundColor: theme
                ? themeColours[theme]
                : themeColours["error"],
            ...style
        }}
    >
        {includeIcon
            && <img
                src={iconInterfaceError}
                height={25}
            />
        }

        <span className={styles.message}>
            {children}
        </span>
    </span>;
}

export default LogMessage;