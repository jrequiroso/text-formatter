(function (root, factory) {
    const exported = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = exported;
    }

    if (root) {
        root.TextFormatterHistory = exported;
    }
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    // Undo history of { text, selectionStart, selectionEnd } snapshots.
    // Quick typing is merged into one step per word.
    class EditorHistory {
        constructor(options = {}) {
            this.limit = options.limit || 100;
            this.typingPauseMs = options.typingPauseMs || 1000;
            this.now = options.now || Date.now;
            this.entries = [];
            this.index = -1;
            this.typingStepOpen = false;
            this.lastTypedAt = 0;
        }

        get canUndo() {
            return this.index > 0;
        }

        get canRedo() {
            return this.index < this.entries.length - 1;
        }

        record(snapshot, { typing = false } = {}) {
            const current = this.entries[this.index];
            if (current && current.text === snapshot.text) {
                this.entries[this.index] = snapshot;
                this.typingStepOpen = false;
                return;
            }

            const time = this.now();
            const continuesTyping = typing
                && this.typingStepOpen
                && time - this.lastTypedAt < this.typingPauseMs;

            if (continuesTyping) {
                this.entries[this.index] = snapshot;
            } else {
                this.entries = this.entries.slice(0, this.index + 1).concat([snapshot]).slice(-this.limit);
                this.index = this.entries.length - 1;
            }

            const endsWord = /\s/.test(snapshot.text.charAt(snapshot.selectionStart - 1));
            this.typingStepOpen = typing && !endsWord;
            this.lastTypedAt = time;
        }

        undo() {
            return this.canUndo ? this.moveTo(this.index - 1) : null;
        }

        redo() {
            return this.canRedo ? this.moveTo(this.index + 1) : null;
        }

        moveTo(index) {
            this.index = index;
            this.typingStepOpen = false;
            return this.entries[index];
        }
    }

    return {
        EditorHistory: EditorHistory
    };
}));
