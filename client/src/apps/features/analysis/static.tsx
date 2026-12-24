import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";
import { useTranslation } from "react-i18next";

import Analysis from "./pages/Analysis";
import LocalStorageKey from "@/constants/LocalStorageKey";
import languages from "@/i18n/languages";
import "@/i18n";
import "@/index.css";
import * as styles from "./static.module.css";

const client = new QueryClient();

function App() {
    const { i18n } = useTranslation("common", { useSuspense: false });
    const selectedLanguage = i18n.language?.split("-")[0].toLowerCase();
    const language = languages.find(option => option.id === selectedLanguage)?.id ?? "en";

    function changeLanguage(event: React.ChangeEvent<HTMLSelectElement>) {
        const id = event.target.value;
        i18n.changeLanguage(id);
        localStorage.setItem(LocalStorageKey.PREFERRED_LANGUAGE, id);
    }

    return <QueryClientProvider client={client}>
        <main className={styles.site}>
            <header className={styles.header}>
                <strong>tactix</strong>
                <div className={styles.headerActions}>
                    <label className={styles.language}>
                        Language
                        <select value={language} onChange={changeLanguage}>
                            {languages.map(option => <option key={option.id} value={option.id} lang={option.id}>
                                {option.label}
                            </option>)}
                        </select>
                    </label>
                    <a href="../">Back to Cole's Studio</a>
                    <details className={styles.about}>
                        <summary>About</summary>
                        <div className={styles.aboutPanel}>
                            <p>
                                Based on <a href="https://github.com/WintrCat/wintrchess">WintrChess</a> and Stockfish. Original copyright © wintrchess.com and contributors. Modified by Cole Dail, Dec 2026. No warranty. Redistribution under GPLv3. Unaffiliated with Chess.com.
                            </p>
                            <div className={styles.aboutLinks}>
                                <a href={TACTIX_SOURCE_URL}>Source</a>
                                <a href="./LICENSE.txt">GPL v3</a>
                                <a href="./THIRD_PARTY_NOTICES.md">Third-party notices</a>
                            </div>
                        </div>
                    </details>
                </div>
            </header>
            <Analysis/>
        </main>
        <ToastContainer/>
    </QueryClientProvider>;
}

ReactDOM.createRoot(document.querySelector(".root")!).render(<App/>);
