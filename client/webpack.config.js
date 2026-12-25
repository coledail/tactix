const { Configuration, DefinePlugin } = require("webpack");
const { execFileSync } = require("node:child_process");
const { resolve, dirname, sep } = require("path");
const { cpSync, readdirSync, readFileSync, writeFileSync, existsSync } = require("node:fs");
const supportedLanguages = require("./src/i18n/supportedLanguages.json");

function sourceUrl() {
    const repo = "https://github.com/coledail/tactix";
    try {
        const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
        const dirty = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim();
        return !dirty ? repo + "/tree/" + commit : repo;
    } catch {
        return repo;
    }
}
const source = sourceUrl();

function collectDependencyNotices(compilation, output) {
    const packages = new Map();
    for (const module of compilation.modules) {
        if (!module.resource || !module.resource.includes(sep + "node_modules" + sep)) continue;
        let root = dirname(module.resource.split("?")[0]);
        while (root !== dirname(root) && !existsSync(resolve(root, "package.json"))) root = dirname(root);
        if (!existsSync(resolve(root, "package.json"))) continue;
        const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
        if (!pkg.name || !pkg.version) continue;
        const key = pkg.name + "@" + pkg.version;
        if (packages.has(key)) continue;
        const notices = readdirSync(root, { withFileTypes: true })
            .filter(file => file.isFile() && /^(licen[cs]e|copying|notice)([._-].*)?$/i.test(file.name))
            .map(file => readFileSync(resolve(root, file.name), "utf8"));
        packages.set(key, [key + " (" + (pkg.license || "see package") + ")", ...notices].join("\n\n"));
    }
    const text = [...packages.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
    writeFileSync(resolve(output, "DEPENDENCY_LICENSES.txt"), text.join("\n\n--------------------\n\n") + "\n");
}


/**
 * @type {Configuration}
 */
module.exports = {
    entry: { tactix: "./src/apps/features/analysis/static.tsx" },
    output: {
        filename: "[name].bundle.js",
        path: resolve("./dist/tactix"),
        publicPath: "./",
        clean: true
    },
    resolve: {
        extensions: [".js", ".jsx", ".ts", ".tsx", ".json"],
        alias: {
            "@": resolve("./src"),
            "@analysis": resolve("./src/apps/features/analysis"),
            "@assets": resolve("./public")
        }
    },
    module: {
        rules: [
            {
                test: /\.tsx?$/i,
                use: "babel-loader"
            },
            {
                test: /\.css$/i,
                use: [
                    "style-loader",
                    {
                        loader: "css-loader",
                        options: {
                            // Chessground creates its own global class names.
                            modules: { auto: path => !path.includes("@lichess-org" + sep + "chessground") }
                        }
                    }
                ]
            },
            {
                test: /\.(png|svg|gif|ttf|mp3)$/i,
                type: "asset"
            }
        ]
    },
    plugins: [new DefinePlugin({ TACTIX_SOURCE_URL: JSON.stringify(source) }), {
        apply(compiler) {
            compiler.hooks.afterEmit.tap("StaticFiles", compilation => {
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
                cpSync("../THIRD_PARTY_NOTICES.md", resolve(output, "THIRD_PARTY_NOTICES.md"));
                cpSync("../FONT_LICENSE.txt", resolve(output, "FONT_LICENSE.txt"));
                collectDependencyNotices(compilation, output);
            });
        }
    }],
    mode: "production"
};
