import React from "react";

import ButtonProps from "./ButtonProps";
import * as styles from "./Button.module.css";

function Button({
    className,
    style,
    children,
    icon,
    iconSize,
    highlighted,
    tooltipId,
    tooltipContent,
    disabled,
    pressed,
    onClick
}: ButtonProps) {
    return <button
        className={`${styles.button} ${className}`}
        style={{
            filter: disabled
                ? "brightness(0.6)"
                : (highlighted ? "brightness(0.9)" : undefined),
            cursor: disabled ? "default" : undefined,
            ...style
        }}
        disabled={disabled}
        onClick={onClick}
        data-tooltip-id={tooltipId}
        data-tooltip-content={tooltipContent}
        aria-label={tooltipContent}
        aria-pressed={pressed}
    >
        {icon && <img
            src={icon}
            alt=""
            style={{ width: iconSize || "22px", height: iconSize || "22px", flexShrink: 0 }}
        />}

        {children}
    </button>;
}

export default Button;
