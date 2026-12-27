import React, { useLayoutEffect, useRef } from "react";

import ContextMenuProps from "./ContextMenuProps";
import * as styles from "./ContextMenu.module.css";

function ContextMenu({
    position,
    menuStyle,
    optionStyle,
    options
}: ContextMenuProps) {
    const menu = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const element = menu.current!;
        const { width, height } = element.getBoundingClientRect();
        element.style.left = Math.max(0, Math.min(position.x, window.innerWidth - width)) + "px";
        element.style.top = Math.max(0, position.y + height > window.innerHeight ? position.y - height : position.y) + "px";
    }, [position]);

    return <div
        ref={menu}
        className={styles.wrapper}
        style={menuStyle}
    >
        {
            options.map(option => (
                <span
                    key={option.icon}
                    className={styles.option}
                    style={optionStyle}
                    onClick={() => option.onSelect?.()}
                >
                    <img src={option.icon} height={20} />

                    {option.label}
                </span>
            ))
        }
    </div>;
}

export default ContextMenu;