import React from "react";

import TextFieldProps from "./TextFieldProps";
import * as styles from "./TextField.module.css";

function TextField({
    id,
    wrapperClassName,
    wrapperStyle,
    className,
    style,
    placeholder,
    value,
    multiline,
    readOnly,
    disabled,
    password,
    onChange,
    onClick
}: TextFieldProps) {
    const sharedProps = {
        id,
        className: `${styles.field} ${className}`,
        placeholder,
        style,
        value,
        readOnly,
        disabled
    };

    return <div
        className={`${styles.wrapper} ${wrapperClassName}`}
        style={wrapperStyle}
    >
        {multiline
            ? <textarea
                {...sharedProps}
                onChange={event => onChange?.(event.target.value)}
                onClick={onClick}
            ></textarea>
            : <input
                {...sharedProps}
                type={password ? "password" : "text"}
                onChange={event => onChange?.(event.target.value)}
                onClick={onClick}
            />
        }
    </div>;
}

export default TextField;