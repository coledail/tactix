import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";

import Analysis from "./pages/Analysis";
import "@/i18n";
import "@/index.css";
import * as styles from "./static.module.css";

const client = new QueryClient();

function App() {
    return <QueryClientProvider client={client}>
        <main className={styles.site}>
            <header className={styles.header}>
                <div className={styles.brand}>
                    <strong>tactix</strong>
                    <span className={styles.attribution}>
                        from <a href="../">Cole's Studio</a>
                    </span>
                </div> 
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
            </header>
            <Analysis/>
        </main>
        <ToastContainer/>
    </QueryClientProvider>;
}

ReactDOM.createRoot(document.querySelector(".root")!).render(<App/>);
