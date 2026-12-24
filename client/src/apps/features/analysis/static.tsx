import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";

import Analysis from "./pages/Analysis";
import LanguagesDialog from "@/components/settings/LanguagesDialog";
import "@/i18n";
import "@/index.css";
import * as styles from "./static.module.css";

const client = new QueryClient();

function App() {
    const [languagesOpen, setLanguagesOpen] = useState(false);
    return <QueryClientProvider client={client}>
            <main className={styles.site}>
                <header>
                    <strong>tactix</strong>
                    <div><button className={styles.language} onClick={() => setLanguagesOpen(true)}>Language</button>{" "}<a href="../">Back to Cole's Studio</a></div>
                </header>
                <Analysis/>
                <footer>
                    Based on <a href="https://github.com/WintrCat/wintrchess">WintrChess</a> and Stockfish. Original copyright © wintrchess.com and contributors. Modified by Cole Dail, Dec 2026. No warranty. Redistribution under GPLv3.
                    {" "}Unaffiliated with Chess.com.
                    {" "}<a href={TACTIX_SOURCE_URL}>Source</a>
                    {" "}<a href="./LICENSE.txt">GPL v3</a>
                    {" "}<a href="./THIRD_PARTY_NOTICES.md">Third-party notices</a>
                </footer>
            </main>
            {languagesOpen && <LanguagesDialog onClose={() => setLanguagesOpen(false)}/>}
            <ToastContainer/>
        </QueryClientProvider>;
}

ReactDOM.createRoot(document.querySelector(".root")!).render(<App/>);
