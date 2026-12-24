const { resolve } = require("node:path");
const ReactRefreshPlugin = require("@pmmmwh/react-refresh-webpack-plugin");
const pages = require("./webpack.static");

const sharedSource = resolve(__dirname, "../shared/src");
const publicPath = "/tactix/";

module.exports = {
    ...pages,
    mode: "development",
    devtool: "eval-cheap-module-source-map",
    output: {
        ...pages.output,
        path: resolve(__dirname, "dist/dev"),
        publicPath,
        clean: false
    },
    // Resolve shared imports directly so changes do not need a separate tsc build.
    resolve: {
        ...pages.resolve,
        alias: { ...pages.resolve.alias, shared: sharedSource }
    },
    module: {
        rules: [
            { include: sharedSource, resolve: { alias: { "@": sharedSource } } },
            ...pages.module.rules.map(rule => rule.use === "babel-loader" ? {
                ...rule,
                use: {
                    loader: "babel-loader",
                    options: {
                        envName: "development",
                        plugins: [require.resolve("react-refresh/babel")]
                    }
                }
            } : rule)
        ]
    },
    // Serve the large engine files from disk instead of copying on each save.
    plugins: [new ReactRefreshPlugin({ overlay: false })],
    devServer: {
        host: "127.0.0.1",
        port: "auto",
        open: publicPath,
        hot: true,
        client: { overlay: { errors: true, warnings: false } },
        static: ["engines", "locales", "img/pieces"].map(name => ({
            directory: resolve(__dirname, "public", name),
            publicPath: publicPath + name,
            serveIndex: false
        })),
        watchFiles: ["static.html"],
        setupMiddlewares(middlewares) {
            middlewares.push({
                name: "tactix-pages",
                middleware(req, res, next) {
                    if (req.path === "/" || req.path === "/tactix")
                        return res.redirect(publicPath);
                    if (req.path === publicPath || req.path === publicPath + "index.html")
                        return res.sendFile(resolve(__dirname, "static.html"));
                    if (req.path === publicPath + "LICENSE.txt")
                        return res.sendFile(resolve(__dirname, "../LICENSE"));
                    next();
                }
            });
            return middlewares;
        }
    }
};
