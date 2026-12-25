(function (root, factory) {
    const exported = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = exported;
    }

    if (root) {
        root.TextFormatterStorage = exported;
    }
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    const storageKeys = Object.freeze({
        formatterInput: "textFormatter.formatterInput",
        editorInput: "textFormatter.editorInput",
        theme: "textFormatter.theme",
        activeTab: "textFormatter.activeTab"
    });

    function createMemoryStorage() {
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

    // Browsers that block site data throw as soon as window.localStorage is read,
    // so the caller passes a function instead of the storage object.
    function openStorage(getStorage) {
        try {
            return getStorage() || createMemoryStorage();
        } catch (error) {
            console.warn("Browser storage is blocked. Text will not be saved:", error);
            return createMemoryStorage();
        }
    }

    function readChoice(storage, key, choices, fallback) {
        const value = readStoredText(storage, key);
        return choices.includes(value) ? value : fallback;
    }

    function readStoredText(storage, key) {
        try {
            return storage.getItem(key) || "";
        } catch (error) {
            console.warn("Text restore failed:", error);
            return "";
        }
    }

    function writeStoredText(storage, key, value) {
        try {
            storage.setItem(key, value || "");
        } catch (error) {
            console.warn("Text save failed:", error);
        }
    }

    function createTextStorage(storage) {
        return {
            readFormatterInput() {
                return readStoredText(storage, storageKeys.formatterInput);
            },
            writeFormatterInput(value) {
                writeStoredText(storage, storageKeys.formatterInput, value);
            },
            readEditorInput() {
                return readStoredText(storage, storageKeys.editorInput);
            },
            writeEditorInput(value) {
                writeStoredText(storage, storageKeys.editorInput, value);
            },
            readTheme(fallback) {
                return readChoice(storage, storageKeys.theme, ["light", "dark"], fallback);
            },
            writeTheme(value) {
                writeStoredText(storage, storageKeys.theme, value);
            },
            readActiveTab() {
                return readChoice(storage, storageKeys.activeTab, ["formatter", "editor"], "formatter");
            },
            writeActiveTab(value) {
                writeStoredText(storage, storageKeys.activeTab, value);
            }
        };
    }

    return {
        createTextStorage: createTextStorage,
        openStorage: openStorage,
        storageKeys: storageKeys
    };
}));
