const { resolve } = require("node:path");
const { cpSync, readdirSync } = require("node:fs");
const base = require("./webpack.config");
const supportedLanguages = require("./src/i18n/supportedLanguages.json");

// Only the public analysis app belongs on Pages. No .env substitution.
module.exports = {
    ...base,
    mode: "production",
    entry: { tactix: "./src/apps/features/analysis/static.tsx" },
    output: {
        ...base.output,
        path: resolve("dist/tactix"),
        publicPath: "./",
        clean: true
    },
    plugins: [{
        apply(compiler) {
            compiler.hooks.afterEmit.tap("StaticFiles", () => {
                const output = compiler.options.output.path;
                for (const dir of ["engines", "img/pieces"]) {
                    cpSync(resolve("public", dir), resolve(output, dir), { recursive: true });
                }
                const localeRoot = resolve("public", "locales");
                const supportedLanguageSet = new Set(supportedLanguages);
                for (const locale of readdirSync(localeRoot, { withFileTypes: true })) {
                    if (!locale.isDirectory()) continue;
                    const baseLanguage = locale.name.split(/[-_]/, 1)[0].toLowerCase();
                    if (supportedLanguageSet.has(baseLanguage)) {
                        cpSync(resolve(localeRoot, locale.name), resolve(output, "locales", locale.name), { recursive: true });
                    }
                }
                cpSync("static.html", resolve(output, "index.html"));
                cpSync("../LICENSE", resolve(output, "LICENSE.txt"));
            });
        }
    }]
};
