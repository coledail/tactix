import { CSSProperties, ReactNode } from "react";

interface DialogProps {
    children?: ReactNode;
    style?: CSSProperties;
    className?: string;
    onClose?: () => void;
}

export default DialogProps;