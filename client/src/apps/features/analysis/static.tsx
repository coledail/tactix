import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";

import Analysis from "./pages/Analysis";
import "@/i18n";
import "@/index.css";
import * as styles from "./static.module.css";

const client = new QueryClient();

ReactDOM.createRoot(document.querySelector(".root")!).render(
    <HashRouter>
        <QueryClientProvider client={client}>
            <main className={styles.site}>
                <header>
                    <strong>tactix</strong>
                    <a href="../">back to Cole’s Studio</a>
                </header>
                <Analysis/>
                <footer>
                    Based on WintrChess and Stockfish.
                    {" "}Unaffiliated with Chess.com.
                    {" "}<a href="https://github.com/coledail/tactix">Source</a>
                    {" "}<a href="./LICENSE.txt">GPL v3</a>
                </footer>
            </main>
            <ToastContainer/>
        </QueryClientProvider>
    </HashRouter>
);
