import React, { type ComponentProps } from "react";
import { Tooltip as ReactTooltip } from "react-tooltip";

export default function Tooltip(props: ComponentProps<typeof ReactTooltip>) {
    return <ReactTooltip {...props} border="1px solid var(--color-border-strong)"/>;
}
