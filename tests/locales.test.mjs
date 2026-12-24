import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const locales = new URL("../client/public/locales/", import.meta.url);
const languages = JSON.parse(readFileSync(new URL("../client/src/i18n/supportedLanguages.json", import.meta.url), "utf8"));

function translationShape(value, path) {
    if (typeof value === "string") {
        assert.ok(value.trim(), path + " is empty");
        return (value.match(/{{[^}]+}}|<\/?\w+>/g) || []).sort();
    }
    return Object.fromEntries(Object.entries(value).map(([key, child]) =>
        [key, translationShape(child, path + "." + key)]
    ));
}

for (const file of readdirSync(new URL("en/", locales))) {
    function shape(language) {
        const path = language + "/" + file;
        return translationShape(JSON.parse(readFileSync(new URL(path, locales), "utf8")), path);
    }

    for (const language of languages.filter(code => code !== "en")) {
        test(language + "/" + file + " matches English keys, placeholders and links", () => {
            assert.deepEqual(shape(language), shape("en"));
        });
    }
}
