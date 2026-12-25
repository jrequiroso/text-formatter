const assert = require("node:assert/strict");
const test = require("node:test");

const { EditorHistory } = require("../formatter-history");

function snapshot(text, start = text.length, end = start) {
    return { text, selectionStart: start, selectionEnd: end };
}

function setup(options = {}) {
    const clock = { time: 0 };
    const history = new EditorHistory({ now: () => clock.time, ...options });
    history.record(snapshot(""));
    return { clock, history };
}

test("undo and redo return null at the ends of the history", () => {
    const { history } = setup();
    assert.equal(history.undo(), null);
    assert.equal(history.redo(), null);
});

test("quick typing is one undo step per word", () => {
    const { history } = setup();
    ["h", "hi", "hi ", "hi y", "hi yo"].forEach((text) => history.record(snapshot(text), { typing: true }));

    assert.equal(history.undo().text, "hi ");
    assert.equal(history.undo().text, "");
    assert.equal(history.redo().text, "hi ");
});

test("a typing pause starts a new undo step", () => {
    const { clock, history } = setup();
    history.record(snapshot("a"), { typing: true });
    clock.time = 5000;
    history.record(snapshot("ab"), { typing: true });
    assert.equal(history.undo().text, "a");
});

test("typing after a style change does not swallow the style change", () => {
    const { history } = setup();
    history.record(snapshot("hi"), { typing: true });
    history.record(snapshot("HI"));
    history.record(snapshot("HIx"), { typing: true });
    assert.equal(history.undo().text, "HI");
    assert.equal(history.undo().text, "hi");
});

test("recording the same text only updates the selection", () => {
    const { history } = setup();
    history.record(snapshot("hello"));
    history.record(snapshot("hello", 0, 5));
    history.record(snapshot("HELLO", 0, 5));
    assert.deepEqual(history.undo(), snapshot("hello", 0, 5));
    assert.equal(history.undo().text, "");
});

test("editing after undo drops the redo steps, and the limit drops the oldest", () => {
    const { history } = setup({ limit: 3 });
    ["a", "b", "c"].forEach((text) => history.record(snapshot(text)));
    assert.equal(history.undo().text, "b");
    history.record(snapshot("d"), { typing: true });
    assert.equal(history.canRedo, false);
    assert.equal(history.undo().text, "b");
    assert.equal(history.undo().text, "a");
    assert.equal(history.canUndo, false);
});
