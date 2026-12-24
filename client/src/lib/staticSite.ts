// Static deployments place the entry point, locales and engines together.
export const staticSite = !!document.querySelector('meta[name="tactix-static"]');
export const assetRoot = staticSite ? "./" : "/";
