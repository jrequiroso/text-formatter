const { createApp } = Vue;
const {
    applyCasePresetToText,
    applyStyle,
    casePresets,
    cleanMarkdownText,
    countText,
    normalizeToPlainText,
    replaceCurlyQuotes,
    styleGroups,
    toggleStyle,
    variants
} = TextFormatterCore;

const textStorage = TextFormatterStorage.createTextStorage(
    TextFormatterStorage.openStorage(() => window.localStorage)
);

const SAMPLE_TEXT = "Sample Text 123";
const PREVIEW_LENGTH = 160;
// Share of the screen the Quick styles box may fill by itself. Dragging it can go further.
const INPUT_AUTO_HEIGHT = 0.4;
const NOTICE_MS = 6000;
const BASIC_STYLES = ["Bold (Sans)", "Italic (Sans)", "Underline"];
const COPY_FEEDBACK_MS = 1500;
const MODIFIER_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

// Works on pages without navigator.clipboard, such as plain HTTP on a local network.
function copyWithSelection(text) {
    const previousFocus = document.activeElement;
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.readOnly = true;
    helper.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    if (previousFocus) {
        previousFocus.focus({ preventScroll: true });
    }
    if (!copied) {
        throw new Error("The browser refused the copy command.");
    }
}

async function writeClipboard(text) {
    if (navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(text);
            return;
        } catch (error) {
            console.warn("Clipboard API failed, trying the copy command:", error);
        }
    }
    copyWithSelection(text);
}

createApp({
    data() {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        return {
            input: textStorage.readFormatterInput(),
            clearedInput: "",
            editor_input: textStorage.readEditorInput(),
            copyFeedback: null,
            expandedCards: [],
            theme: textStorage.readTheme(systemTheme),
            tabs: [
                { id: "formatter", label: "Quick styles" },
                { id: "editor", label: "Editor" }
            ],
            active_tab: textStorage.readActiveTab(),
            styleGroups,
            styleNames: Object.values(styleGroups).flat(),
            casePresets,
            modifierKey: MODIFIER_KEY,
            menus: [
                { id: "style", label: "Style ▾", ariaLabel: "Style" },
                { id: "case", label: "Case ▾", ariaLabel: "Case" },
                { id: "clean", label: "Clean up ▾", ariaLabel: "Clean up", className: "wide-only" },
                { id: "more", label: "•••", ariaLabel: "More tools", className: "phone-only" }
            ],
            openMenu: null,
            menuLeft: 0,
            lastStyle: null,
            notice: null,
            isWriting: false,
            selectedText: "",
            history: new TextFormatterHistory.EditorHistory(),
            activeTypingStyle: null
        };
    },
    computed: {
        isLongInput() {
            return this.input.length > PREVIEW_LENGTH || this.input.split("\n").length > 3;
        },
        editorStatus() {
            if (this.activeTypingStyle) {
                return `Typing in ${this.activeTypingStyle}`;
            }
            return this.selectedText
                ? `Selected: ${this.countLabel(this.selectedText)}`
                : this.countLabel(this.editor_input);
        },
        copyStatus() {
            if (!this.copyFeedback) {
                return "";
            }
            return this.copyFeedback.ok ? "Copied." : "Copy failed. Select the text and copy it manually.";
        }
    },
    mounted() {
        this.applyThemeClass();
        this.recordHistory();
        // The select event misses collapsed selections and mobile selection handles.
        document.addEventListener("selectionchange", this.updateSelection);
        document.addEventListener("pointerdown", this.handleOutsidePress);
        this.fitToVisibleArea();
        this.fitQuickInput();
        window.visualViewport?.addEventListener("resize", this.fitToVisibleArea);
        window.visualViewport?.addEventListener("scroll", this.fitToVisibleArea);
    },
    beforeUnmount() {
        document.removeEventListener("selectionchange", this.updateSelection);
        document.removeEventListener("pointerdown", this.handleOutsidePress);
        window.visualViewport?.removeEventListener("resize", this.fitToVisibleArea);
        window.visualViewport?.removeEventListener("scroll", this.fitToVisibleArea);
        clearTimeout(this.copyTimer);
        clearTimeout(this.noticeTimer);
    },
    watch: {
        input(value) {
            textStorage.writeFormatterInput(value);
            this.$nextTick(this.fitQuickInput);
        },
        editor_input(value) {
            textStorage.writeEditorInput(value);
        },
        active_tab(value) {
            this.closeMenu();
            textStorage.writeActiveTab(value);
            // The box has no size to measure while its tab is hidden.
            this.$nextTick(this.fitQuickInput);
        }
    },
    methods: {
        styled(text, styleName) {
            return applyStyle(text, styleName);
        },
        isCapitalsOnly(styleName) {
            return Boolean(variants[styleName]) && !variants[styleName].a;
        },
        styleLabel(styleName) {
            return applyStyle(this.isCapitalsOnly(styleName) ? styleName.toUpperCase() : styleName, styleName);
        },
        countLabel(text) {
            const { words, characters } = countText(text);
            const format = (count, noun) => `${count.toLocaleString("en")} ${noun}${count === 1 ? "" : "s"}`;
            return `${format(words, "word")} · ${format(characters, "character")}`;
        },

        // Page controls
        fitToVisibleArea() {
            // iPhones draw the keyboard over the page without resizing it, which would hide the toolbar.
            const viewport = window.visualViewport;
            if (!viewport || viewport.scale > 1.01) {
                return;
            }
            const style = document.documentElement.style;
            style.setProperty("--visible-height", `${viewport.height}px`);
            style.setProperty("--visible-top", `${viewport.offsetTop}px`);
            this.fitQuickInput();
        },
        // Grows the Quick styles box with its text, unless the user has dragged it to a size.
        fitQuickInput() {
            const box = this.$refs.quickInput;
            const wasDragged = this.quickInputHeight && box.style.height !== this.quickInputHeight;
            if (this.active_tab !== "formatter" || wasDragged) {
                return;
            }

            const panel = box.closest(".quick-styles");
            const panelScroll = panel.scrollTop;
            const boxScroll = box.scrollTop;
            const limit = (window.visualViewport?.height || window.innerHeight) * INPUT_AUTO_HEIGHT;

            box.style.height = "auto";
            const borders = box.offsetHeight - box.clientHeight;
            box.style.height = `${Math.round(Math.min(box.scrollHeight + borders, limit))}px`;
            this.quickInputHeight = box.style.height;

            panel.scrollTop = panelScroll;
            box.scrollTop = boxScroll;
        },
        showNotice(text, { canUndo = false } = {}) {
            clearTimeout(this.noticeTimer);
            this.notice = { text, canUndo };
            this.noticeTimer = setTimeout(() => {
                this.notice = null;
            }, NOTICE_MS);
        },
        applyThemeClass() {
            document.body.classList.toggle("dark", this.theme === "dark");
        },
        toggleTheme() {
            this.theme = this.theme === "dark" ? "light" : "dark";
            this.applyThemeClass();
            textStorage.writeTheme(this.theme);
        },
        handleTabKeydown(event) {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                return;
            }
            event.preventDefault();
            this.active_tab = this.active_tab === "formatter" ? "editor" : "formatter";
            document.getElementById(`tab-${this.active_tab}`).focus();
        },
        clearInput() {
            this.clearedInput = this.input;
            this.$refs.quickInput.style.height = this.quickInputHeight = "";
            this.input = "";
        },
        restoreInput() {
            this.input = this.clearedInput;
            this.clearedInput = "";
        },

        // Quick styles
        previewText(styleName) {
            const text = this.input || SAMPLE_TEXT;
            if (!this.isLongInput || this.expandedCards.includes(styleName)) {
                return applyStyle(text, styleName);
            }
            // Styling only the visible part keeps typing fast when the text is long.
            const start = Array.from(text.split("\n").slice(0, 3).join("\n")).slice(0, PREVIEW_LENGTH).join("");
            return `${applyStyle(start, styleName)}…`;
        },
        toggleCard(styleName) {
            this.expandedCards = this.expandedCards.includes(styleName)
                ? this.expandedCards.filter((name) => name !== styleName)
                : [...this.expandedCards, styleName];
        },
        editCard(styleName) {
            const replacesText = Boolean(this.editor_input);
            this.active_tab = "editor";
            this.transformEditor(() => applyStyle(this.input, styleName), { all: true });
            if (replacesText) {
                this.showNotice("Editor text replaced.", { canUndo: true });
            }
        },
        copyLabel(key) {
            if (!this.copyFeedback || this.copyFeedback.key !== key) {
                return "Copy";
            }
            return this.copyFeedback.ok ? "Copied!" : "Failed";
        },
        async tryCopy(text) {
            try {
                await writeClipboard(text);
                return true;
            } catch (error) {
                console.error("Clipboard copy failed:", error);
                return false;
            }
        },
        async copyCard(key) {
            const ok = await this.tryCopy(applyStyle(this.input, key));
            clearTimeout(this.copyTimer);
            this.copyFeedback = { key, ok };
            this.copyTimer = setTimeout(() => {
                this.copyFeedback = null;
            }, COPY_FEEDBACK_MS);
        },

        // Editor input
        handleEditorBeforeInput(event) {
            if (event.inputType === "historyUndo" || event.inputType === "historyRedo") {
                // The browser's own undo stack does not know about style changes.
                event.preventDefault();
                if (event.inputType === "historyUndo") {
                    this.undoEditor();
                } else {
                    this.redoEditor();
                }
                return;
            }

            if (event.inputType === "deleteContentBackward" && event.cancelable && this.deleteLinedCharacter(event.target)) {
                event.preventDefault();
                return;
            }

            // Composed text cannot be cancelled; handleCompositionEnd styles it.
            const canStyle = this.activeTypingStyle
                && event.inputType === "insertText"
                && event.data
                && event.cancelable
                && !event.isComposing;
            if (!canStyle) {
                return;
            }

            event.preventDefault();
            const textarea = event.target;
            this.replaceTypedText(event.data, textarea.selectionStart, textarea.selectionEnd);
        },
        // Backspace would remove only the line mark, so remove its character too.
        deleteLinedCharacter({ value, selectionStart, selectionEnd }) {
            if (selectionStart !== selectionEnd) {
                return false;
            }
            const match = value.slice(0, selectionStart).match(/\P{M}\p{M}*[\u0332\u0336]\p{M}*$/u);
            if (!match) {
                return false;
            }
            this.$refs.editorTextarea.setRangeText("", selectionStart - match[0].length, selectionStart, "end");
            this.syncFromTextarea({ typing: true });
            return true;
        },
        handleCompositionStart() {
            this.isStyledComposition = Boolean(this.activeTypingStyle);
        },
        handleCompositionEnd(event) {
            if (!this.isStyledComposition) {
                return;
            }
            this.isStyledComposition = false;

            const textarea = event.target;
            const end = textarea.selectionEnd;
            const start = end - event.data.length;
            const isTextBeforeCaret = event.data && textarea.value.slice(start, end) === event.data;
            if (this.activeTypingStyle && isTextBeforeCaret) {
                this.replaceTypedText(event.data, start, end);
            } else {
                this.syncFromTextarea({ typing: true });
            }
        },
        handleEditorInput(event) {
            if (this.isStyledComposition) {
                return;
            }
            const inputType = event.inputType || "";
            // Vue sends an input event with no type when a composition ends.
            const typing = !inputType || /^(insertText|insertCompositionText|deleteContent)/.test(inputType);
            this.syncFromTextarea({ typing });
        },
        handleEditorKeydown(event) {
            if (event.key === "Escape") {
                this.closeMenu();
                this.activeTypingStyle = null;
                return;
            }
            if (!(event.ctrlKey || event.metaKey) || event.altKey) {
                return;
            }

            const key = event.key.toLowerCase();
            const shortcuts = {
                z: () => (event.shiftKey ? this.redoEditor() : this.undoEditor()),
                y: () => this.redoEditor(),
                b: () => this.useStyle("Bold (Sans)"),
                i: () => this.useStyle("Italic (Sans)"),
                u: () => this.useStyle("Underline")
            };
            if (Object.hasOwn(shortcuts, key)) {
                event.preventDefault();
                shortcuts[key]();
            }
        },
        replaceTypedText(text, start, end) {
            const styled = applyStyle(normalizeToPlainText(text), this.activeTypingStyle);
            this.$refs.editorTextarea.setRangeText(styled, start, end, "end");
            this.syncFromTextarea({ typing: true });
        },

        // Editor state
        syncFromTextarea(historyOptions) {
            // Undo in an older notice would now undo this newer change instead.
            this.notice = null;
            this.editor_input = this.$refs.editorTextarea.value;
            this.updateSelection();
            this.recordHistory(historyOptions);
        },
        recordHistory(options) {
            const { value, selectionStart, selectionEnd } = this.$refs.editorTextarea;
            this.history.record({ text: value, selectionStart, selectionEnd }, options);
        },
        updateSelection() {
            const { value, selectionStart, selectionEnd } = this.$refs.editorTextarea;
            this.selectedText = value.slice(selectionStart, selectionEnd);
        },
        focusEditor() {
            // On touch screens, focus opens the keyboard, so only keep focus that is already there.
            if (window.matchMedia("(hover: hover)").matches) {
                this.$refs.editorTextarea.focus({ preventScroll: true });
            }
        },
        restoreSnapshot(snapshot) {
            if (!snapshot) {
                return;
            }
            const textarea = this.$refs.editorTextarea;
            const { scrollTop } = textarea;
            this.notice = null;
            textarea.value = snapshot.text;
            textarea.setSelectionRange(snapshot.selectionStart, snapshot.selectionEnd);
            textarea.scrollTop = scrollTop;
            this.editor_input = snapshot.text;
            this.updateSelection();
            this.focusEditor();
        },
        undoEditor() {
            this.restoreSnapshot(this.history.undo());
        },
        redoEditor() {
            this.restoreSnapshot(this.history.redo());
        },

        // Editor tools
        toggleMenu(menuId, event) {
            if (this.openMenu === menuId) {
                this.closeMenu();
                return;
            }
            const button = event.currentTarget;
            this.menuButton = button;
            this.openMenu = menuId;
            this.menuLeft = button.offsetLeft;
            // A click made with the keyboard has no click count; move focus into the menu for it.
            if (event.detail === 0) {
                this.$nextTick(() => this.$refs.menu.querySelector("button:not(:disabled)").focus());
            }
        },
        closeMenu(returnFocus = false) {
            this.openMenu = null;
            if (returnFocus) {
                this.menuButton.focus();
            }
        },
        handleOutsidePress(event) {
            const isInside = [this.$refs.menu, this.$refs.toolbar].some((element) => element?.contains(event.target));
            if (!isInside) {
                this.closeMenu();
            }
        },
        runTool(tool) {
            this.closeMenu();
            tool();
        },
        // Styles the selection, or turns typing in the style on or off when nothing is selected.
        useStyle(styleName) {
            if (!BASIC_STYLES.includes(styleName)) {
                this.lastStyle = styleName;
            }

            const { value, selectionStart, selectionEnd } = this.$refs.editorTextarea;
            if (selectionStart === selectionEnd) {
                this.activeTypingStyle = this.activeTypingStyle === styleName ? null : styleName;
                this.focusEditor();
                return;
            }

            const selected = value.slice(selectionStart, selectionEnd);
            if (toggleStyle(selected, styleName) === selected) {
                const reason = this.isCapitalsOnly(styleName) ? "has capital letters only" : "has no form of these characters";
                this.showNotice(`${styleName} ${reason}, so nothing changed.`);
                this.focusEditor();
                return;
            }
            this.transformEditor((text) => toggleStyle(text, styleName));
        },
        // Changes the selected text, or all text when nothing is selected.
        transformEditor(transformer, { all = false, name = "" } = {}) {
            const textarea = this.$refs.editorTextarea;
            const { value, selectionStart, selectionEnd, scrollTop } = textarea;
            const useSelection = !all && selectionStart !== selectionEnd;

            // Saves the current selection so that undo restores it.
            this.recordHistory();

            if (useSelection) {
                const replacement = transformer(value.slice(selectionStart, selectionEnd));
                textarea.setRangeText(replacement, selectionStart, selectionEnd, "select");
            } else {
                const replacement = transformer(value);
                const caret = Math.min(transformer(value.slice(0, selectionEnd)).length, replacement.length);
                textarea.value = replacement;
                textarea.setSelectionRange(caret, caret);
            }

            textarea.scrollTop = scrollTop;
            this.syncFromTextarea();
            this.focusEditor();
            if (name && !useSelection && textarea.value !== value) {
                this.showNotice(`${name} changed all text.`, { canUndo: true });
            }
        },
        removeFormat() {
            this.transformEditor(normalizeToPlainText, { name: "Remove Format" });
        },
        clearEditor() {
            this.transformEditor(() => "", { all: true });
            this.showNotice("Text cleared.", { canUndo: true });
        },
        replaceCurlyQuotesInEditor() {
            this.transformEditor(replaceCurlyQuotes, { name: "Straight Quotes" });
        },
        cleanMarkdownInEditor() {
            this.transformEditor(cleanMarkdownText, { name: "Convert Markdown" });
        },
        applyCasePreset(presetName) {
            this.transformEditor((text) => applyCasePresetToText(text, presetName), { name: presetName });
        },
        async copyEditor() {
            const text = this.editor_input;
            const ok = await this.tryCopy(text);
            this.showNotice(ok
                ? `Copied ${this.countLabel(text)}.`
                : "Copy failed. Select the text and copy it manually.");
        }
    }
}).mount("#app");
