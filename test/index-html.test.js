const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");

test("every text box opts out of browser form restore", () => {
    // On reopen, browsers refill boxes by position, which can put the editor text
    // in the formatter. The app restores each box from its own storage key.
    const textareas = html.match(/<textarea[^>]*>/g) || [];
    assert.equal(textareas.length, 2);
    textareas.forEach((tag) => assert.match(tag, /\sautocomplete="off"/));
});

test("the Vue root element has no bindings, because Vue ignores them there", () => {
    const [root] = html.match(/<div id="app"[^>]*>/);
    assert.doesNotMatch(root, /\s(?::|@|v-bind|v-on)/);
});
