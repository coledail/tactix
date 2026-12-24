import { CSSProperties, MouseEventHandler } from "react";

interface TextFieldProps {
    id?: string;
    wrapperClassName?: string;
    wrapperStyle?: CSSProperties;
    className?: string;
    style?: CSSProperties;
    placeholder?: string;
    value?: string;
    multiline?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    password?: boolean;
    onChange?: (value: string) => void;
    onClick?: MouseEventHandler<HTMLInputElement | HTMLTextAreaElement>;
}

export default TextFieldProps;