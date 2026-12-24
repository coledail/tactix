import React from "react";

import CategoryTabProps from "./CategoryTabProps";
import * as styles from "./CategoryTab.module.css";

function CategoryTab({
    children,
    className,
    style,
    active,
    onClick
}: CategoryTabProps) {
    return <div
        className={`${styles.wrapper} ${className}`}
        style={{
            ...style,
            backgroundColor: active
                ? "var(--color-primary)"
                : undefined,
            boxShadow: active ? "inset 3px 0 0 var(--color-accent)" : undefined
        }}
        onClick={onClick}
    >
        {children}
    </div>;
}

export default CategoryTab;