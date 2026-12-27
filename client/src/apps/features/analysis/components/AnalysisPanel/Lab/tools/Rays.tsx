import React, { useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import { xRays } from "../rays";
import type { ToolProps } from "..";

function Inspector({ node }: ToolProps) {
    const { t } = useTranslation("analysis");
    const rays = useMemo(() => xRays(node.state.fen), [node.state.fen]);
    const [index, setIndex] = useState(0);
    const active = rays[index];

    useLayoutEffect(() => {
        if (!active) return;
        useAnalysisBoardStore.setState({ labArrows: [
            [active.source.square, active.front.square, "#1a8064"],
            [active.front.square, active.target.square, "var(--color-continuation-arrow)"]
        ] });
        return () => useAnalysisBoardStore.setState({ labArrows: undefined });
    }, [active]);

    if (!active) return <p>{t("labRays.empty")}</p>;
    return <>
        <p>{t("labRays.hint")}</p>
        {rays.map(({ source, front, target, kind }, i) =>
            <button key={source.square + target.square} onClick={() => setIndex(i)} aria-pressed={index === i}>
                {t("labRays." + kind)} | {[source, front, target].map(p => p.type.toUpperCase() + " " + p.square).join(" → ")}
            </button>)}
        <p>{t("labRays." + active.kind + "Tip")}</p>
    </>;
}

export default function Rays(props: ToolProps) {
    return <Inspector key={props.node.id} {...props}/>;
}
