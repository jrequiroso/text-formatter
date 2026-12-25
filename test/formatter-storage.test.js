const assert = require("node:assert/strict");
const test = require("node:test");

const {
    createTextStorage,
    openStorage,
    storageKeys
} = require("../formatter-storage");

function createFakeStorage() {
    const values = new Map();
    return {
        getItem(key) {
            return values.has(key) ? values.get(key) : null;
        },
        setItem(key, value) {
            values.set(key, String(value));
        }
    };
}

test("formatter and editor text are persisted under separate keys", () => {
    const rawStorage = createFakeStorage();
    const textStorage = createTextStorage(rawStorage);

    textStorage.writeFormatterInput("formatter text");
    textStorage.writeEditorInput("editor text");

    assert.notEqual(storageKeys.formatterInput, storageKeys.editorInput);
    assert.equal(textStorage.readFormatterInput(), "formatter text");
    assert.equal(textStorage.readEditorInput(), "editor text");
});

test("editor-only saved text does not restore into formatter input", () => {
    const rawStorage = createFakeStorage();
    const textStorage = createTextStorage(rawStorage);

    textStorage.writeEditorInput("editor draft");

    assert.equal(textStorage.readFormatterInput(), "");
    assert.equal(textStorage.readEditorInput(), "editor draft");
});

test("openStorage falls back to memory when the browser blocks storage access", () => {
    const originalWarn = console.warn;
    console.warn = () => {};
    try {
        const storage = openStorage(() => { throw new Error("SecurityError"); });
        const textStorage = createTextStorage(storage);
        assert.equal(textStorage.readEditorInput(), "");
        textStorage.writeEditorInput("draft");
        assert.equal(textStorage.readEditorInput(), "draft");
    } finally {
        console.warn = originalWarn;
    }
});

test("theme and tab ignore missing or unknown stored values", () => {
    const rawStorage = createFakeStorage();
    const textStorage = createTextStorage(rawStorage);
    assert.equal(textStorage.readTheme("dark"), "dark");
    assert.equal(textStorage.readActiveTab(), "formatter");

    textStorage.writeTheme("light");
    textStorage.writeActiveTab("editor");
    assert.equal(textStorage.readTheme("dark"), "light");
    assert.equal(textStorage.readActiveTab(), "editor");

    rawStorage.setItem(storageKeys.activeTab, "bogus");
    rawStorage.setItem(storageKeys.theme, "bogus");
    assert.equal(textStorage.readActiveTab(), "formatter");
    assert.equal(textStorage.readTheme("light"), "light");
});
