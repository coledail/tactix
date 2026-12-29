import React from "react";
import { Trans, useTranslation } from "react-i18next";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Analysis from "./pages/Analysis";
import returnToGameSelection from "@analysis/lib/returnToGameSelection";
import "@/i18n";
import "@/index.css";
import * as styles from "./static.module.css";

const client = new QueryClient();

function App() {
    const { t, i18n } = useTranslation("common");

    React.useEffect(() => {
        document.documentElement.lang = i18n.resolvedLanguage || i18n.language;
        document.title = "Tactix | " + t("site.title");
    }, [i18n, t]);

    // Mobile keyboards can resize and pan the visual viewport without changing dvh.
    React.useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;

        const style = document.documentElement.style;
        const updateViewport = (event?: Event) => {
            style.setProperty("--viewport-height", viewport.height + "px");
            style.setProperty("--viewport-top", viewport.offsetTop + "px");

            const field = document.activeElement;
            if (event?.type === "resize" && field?.matches("input, textarea")) {
                field.scrollIntoView({ block: "nearest" });
            }
        };

        updateViewport();
        viewport.addEventListener("resize", updateViewport);
        viewport.addEventListener("scroll", updateViewport);
        return () => {
            viewport.removeEventListener("resize", updateViewport);
            viewport.removeEventListener("scroll", updateViewport);
            style.removeProperty("--viewport-height");
            style.removeProperty("--viewport-top");
        };
    }, []);

    return <QueryClientProvider client={client}>
        <main className={styles.site}>
            <header className={styles.header}>
                <button type="button" className={styles.homeButton} onClick={returnToGameSelection}>
                    <span className={styles.brandMark} aria-hidden="true"/>
                    tactix
                </button>
                <details className={styles.about}>
                    <summary>{t("site.about")}</summary>
                    <div className={styles.aboutPanel}>
                        <p className={styles.attribution}>
                            <Trans t={t} i18nKey="site.from" components={{ studio: <a href="../"/> }}/>
                        </p>
                        <p>
                            <Trans t={t} i18nKey="site.credits" components={{
                                project: <a href="https://github.com/WintrCat/wintrchess"/>
                            }}/>
                        </p>
                        <div className={styles.aboutLinks}>
                            <a href={TACTIX_SOURCE_URL}>{t("site.source")}</a>
                            <a href="./LICENSE.txt">GPL v3</a>
                            <a href="./THIRD_PARTY_NOTICES.md">{t("site.notices")}</a>
                        </div>
                    </div>
                </details>
            </header>
            <Analysis/>
        </main>
    </QueryClientProvider>;
}

ReactDOM.createRoot(document.querySelector(".root")!).render(<App/>);
