const test = require("node:test");
const assert = require("node:assert/strict");

const {
    analyzeStyledText,
    applyCasePresetToText,
    applyStyle,
    casePresets,
    cleanMarkdownText,
    convertMarkdownEmphasis,
    countText,
    findUniformVariant,
    lineStyles,
    normalizeToPlainText,
    replaceCurlyQuotes,
    styleGroups,
    toggleStyle,
    transformText,
    variantMetadata,
    variants
} = require("../formatter-core.js");

test("transformText returns the original text when the map is missing", () => {
    assert.equal(transformText("Hello", null), "Hello");
    assert.equal(transformText("", variants["Bold (Sans)"]), "");
});

test("normalizeToPlainText round-trips common variants", () => {
    const bold = transformText("Hello 123", variants["Bold (Sans)"]);
    const monospace = transformText("Stack_42", variants.Monospace);

    assert.equal(normalizeToPlainText(bold), "Hello 123");
    assert.equal(normalizeToPlainText(monospace), "Stack_42");
});

test("Dark Bubble only styles uppercase letters and digits to avoid lossy normalization", () => {
    const darkBubble = variants["Dark Bubble"];

    assert.equal(transformText("ABC123", darkBubble), "🅐🅑🅒①②③");
    assert.equal(transformText("abc123", darkBubble), "abc①②③");
    assert.equal(normalizeToPlainText("🅐🅑🅒①②③"), "ABC123");
});

test("case presets work on uniformly styled text and preserve the style on happy paths", () => {
    const bold = variants["Bold (Sans)"];
    const styled = transformText("Hello World", bold);

    const snake = applyCasePresetToText(styled, "snake_case");
    const camel = applyCasePresetToText(styled, "camelCase");

    assert.equal(normalizeToPlainText(snake), "hello_world");
    assert.equal(normalizeToPlainText(camel), "helloWorld");
    assert.equal(snake, transformText("hello_world", bold));
    assert.equal(camel, transformText("helloWorld", bold));
});

test("length-preserving case presets keep mixed style positions intact", () => {
    const bold = variants["Bold (Sans)"];
    const mixed = transformText("Hello", bold) + " world";

    const snake = applyCasePresetToText(mixed, "snake_case");

    assert.equal(normalizeToPlainText(snake), "hello_world");
    assert.equal(snake, transformText("hello", bold) + "_world");
});

test("length-changing case presets do not over-style mixed input on unhappy paths", () => {
    const italic = variants["Italic (Sans)"];
    const mixed = transformText("hello", italic) + " world test";

    const camel = applyCasePresetToText(mixed, "camelCase");

    assert.equal(normalizeToPlainText(camel), "helloWorldTest");
    assert.equal(camel, "helloWorldTest");
});

test("unknown case presets fail safely and return the original text", () => {
    const input = transformText("Hello", variants["Bold (Sans)"]);

    assert.equal(applyCasePresetToText(input, "not-a-real-preset"), input);
    assert.equal(applyCasePresetToText("", "not-a-real-preset"), "");
});

test("replaceCurlyQuotes converts smart quote pairs to straight quotes", () => {
    const input = "\u201cHello\u201d and \u2018it\u2019s fine\u2019";

    assert.equal(replaceCurlyQuotes(input), "\"Hello\" and 'it's fine'");
    assert.equal(replaceCurlyQuotes("Plain quotes stay \"plain\"."), "Plain quotes stay \"plain\".");
});

test("convertMarkdownEmphasis turns markdown emphasis into unicode styles", () => {
    const input = "**bold**, *italic*, and ***both***";

    assert.equal(convertMarkdownEmphasis(input), [
        transformText("bold", variants["Bold (Sans)"]),
        ", ",
        transformText("italic", variants["Italic (Sans)"]),
        ", and ",
        transformText("both", variants["Bold Italic (Sans)"])
    ].join(""));
});

test("cleanMarkdownText keeps readable content and converts markdown emphasis", () => {
    const input = [
        "# Heading",
        "",
        "This is **bold**, *italic*, `code`, and [a link](https://example.com).",
        "> Quoted line",
        "- [x] Done",
        "- Plain item",
        "",
        "```js",
        "const ok = true;",
        "```"
    ].join("\n");

    assert.equal(cleanMarkdownText(input), [
        transformText("Heading", variants["Bold (Sans)"]),
        "",
        "This is " + transformText("bold", variants["Bold (Sans)"]) + ", " + transformText("italic", variants["Italic (Sans)"]) + ", code, and a link.",
        "Quoted line",
        "- Done",
        "- Plain item",
        "",
        "const ok = true;"
    ].join("\n"));
});

test("cleanMarkdownText preserves pasted line and paragraph breaks", () => {
    const input = [
        "# First",
        "",
        "",
        "Line with **bold**",
        "Next line",
        "",
        "",
        "",
        "- Item"
    ].join("\n");

    assert.equal(cleanMarkdownText(input), [
        transformText("First", variants["Bold (Sans)"]),
        "",
        "",
        "Line with " + transformText("bold", variants["Bold (Sans)"]),
        "Next line",
        "",
        "",
        "",
        "- Item"
    ].join("\n"));
});

test("cleanMarkdownText converts markdown headings to bold unicode text", () => {
    assert.equal(
        cleanMarkdownText("## Section Title ##\nText"),
        transformText("Section Title", variants["Bold (Sans)"]) + "\nText"
    );
});

test("analyzeStyledText and findUniformVariant distinguish styled and plain unhappy paths", () => {
    const italic = variants["Italic (Sans)"];
    const styled = transformText("hello world", italic);
    const mixed = transformText("hello", italic) + " world";

    const styledAnalysis = analyzeStyledText(styled, variantMetadata.reverseMap, variantMetadata.styledCharIndex);
    const mixedAnalysis = analyzeStyledText(mixed, variantMetadata.reverseMap, variantMetadata.styledCharIndex);

    assert.equal(styledAnalysis.plainText, "hello world");
    assert.equal(findUniformVariant(styledAnalysis), "Italic (Sans)");
    assert.equal(findUniformVariant(mixedAnalysis), null);
    assert.equal(casePresets["snake_case"](styledAnalysis.plainText), "hello_world");
});

test("title case handles apostrophes and accented letters", () => {
    assert.equal(applyCasePresetToText("don't stop élan it’s", "Title Case"), "Don't Stop Élan It’s");
});

test("sentence case starts a new sentence after a blank line or opening quote", () => {
    assert.equal(
        applyCasePresetToText("one. two\n\nthree\n\n\"four\"", "Sentence case"),
        "One. Two\n\nThree\n\n\"Four\""
    );
});

test("word-joining presets keep accented letters and join contractions", () => {
    assert.equal(applyCasePresetToText("café olé", "camelCase"), "caféOlé");
    assert.equal(applyCasePresetToText("don't stop", "snake_case"), "dont_stop");
});

test("word-joining presets convert each line separately", () => {
    assert.equal(applyCasePresetToText("first line\n\nsecond line", "snake_case"), "first_line\n\nsecond_line");
});

test("case presets keep a uniform style when characters shift or lack a styled form", () => {
    const bold = variants["Bold (Sans)"];
    const italic = variants["Italic (Sans)"];
    const bubble = variants.Bubble;

    // Same length before and after, but the characters no longer line up.
    assert.equal(
        applyCasePresetToText(transformText("HelloWorld 1!", bold), "kebab-case"),
        transformText("hello-world-1", bold)
    );
    // Italic has no digits, and Bubble shares its digits with Dark Bubble.
    assert.equal(applyCasePresetToText(transformText("my  item 1", italic), "snake_case"), transformText("my_item_1", italic));
    assert.equal(applyCasePresetToText(transformText("my  item 1", bubble), "snake_case"), transformText("my_item_1", bubble));
    assert.equal(applyCasePresetToText(transformText("item 1", bubble), "UPPERCASE"), transformText("ITEM", bubble) + " ①");
});

test("cleanMarkdownText leaves underscores inside words and URLs alone", () => {
    const input = "my_var_name and https://x.com/a_b_c/*d*";
    assert.equal(cleanMarkdownText(input), input);
    assert.equal(cleanMarkdownText("_a_ _b_"), transformText("a b", variants["Italic (Sans)"]));
    assert.equal(cleanMarkdownText("*foo_bar*"), transformText("foo_bar", variants["Italic (Sans)"]));
});

test("cleanMarkdownText never formats code", () => {
    assert.equal(cleanMarkdownText("`snake_case_name` and `**x**`"), "snake_case_name and **x**");
    assert.equal(cleanMarkdownText("**`x1`**"), "x1");
    assert.equal(
        cleanMarkdownText("```py\n# comment\n* a\nx = a*b*c\n```\nafter"),
        "# comment\n* a\nx = a*b*c\nafter"
    );
    assert.equal(cleanMarkdownText("```\n```\nafter"), "after");
    assert.equal(cleanMarkdownText("```\n# unclosed"), "# unclosed");
});

test("cleanMarkdownText handles escapes, nested parentheses, and nested lists", () => {
    assert.equal(cleanMarkdownText("\\*not emphasis\\*"), "*not emphasis*");
    assert.equal(cleanMarkdownText("[wiki](https://e.org/Foo_(bar)) end"), "wiki end");
    assert.equal(cleanMarkdownText("[![alt](i.png)](https://e.org)"), "alt");
    assert.equal(cleanMarkdownText("* a\n  * b\n  - [ ] c"), "- a\n  - b\n  - c");
});

test("cleanMarkdownText does not pair emphasis markers across paragraphs", () => {
    assert.equal(cleanMarkdownText("**a\n\nb**"), "**a\n\nb**");
});

test("every style glyph is a real character that converts back to its letter", () => {
    Object.entries(variants).forEach(([name, map]) => {
        Object.entries(map).forEach(([plain, styled]) => {
            assert.doesNotMatch(styled, /\p{Cn}/u, `${name} ${plain}`);
            assert.equal(normalizeToPlainText(styled), plain, `${name} ${plain}`);
        });
    });
});

test("the broken Script o from earlier versions converts back to a letter", () => {
    assert.equal(normalizeToPlainText("\u{1d4c4}k"), "ok");
});

test("styleGroups lists every style once", () => {
    const grouped = Object.values(styleGroups).flat();
    assert.deepEqual([...grouped].sort(), [...Object.keys(variants), ...Object.keys(lineStyles)].sort());
});

test("new letter styles use the expected glyphs", () => {
    assert.equal(applyStyle("CHIRZ az", "Fraktur"), "ℭℌℑℜℨ 𝔞𝔷");
    assert.equal(applyStyle("Az", "Bold Fraktur"), "𝕬𝖟");
    assert.equal(applyStyle("Fox", "Small Caps"), "Fᴏx");
    assert.equal(applyStyle("ABc", "Squared"), "🄰🄱c");
});

test("letter styles cover accented letters and convert back unchanged", () => {
    const text = "café naïve Ñ 한 e\u0301";
    const bold = applyStyle(text, "Bold (Sans)");
    assert.equal(bold.startsWith("𝗰𝗮𝗳𝗲\u0301 "), true);
    assert.equal(normalizeToPlainText(bold), "café naïve Ñ 한 é");
    assert.equal(normalizeToPlainText(text), text);
});

test("line styles mark every character except line breaks and emoji", () => {
    assert.equal(applyStyle("a b\nc", "Strikethrough"), "a\u0336 \u0336b\u0336\nc\u0336");
    assert.equal(applyStyle("👩‍💻👍🏽", "Underline"), "👩‍💻👍🏽");
    assert.equal(applyStyle("a\u0336b", "Strikethrough"), "a\u0336b\u0336");
    assert.equal(normalizeToPlainText(applyStyle("é ok", "Underline")), "é ok");
});

test("toggleStyle combines lines with letters and removes only its own style", () => {
    const bold = toggleStyle("Hi", "Bold (Sans)");
    const both = toggleStyle(bold, "Underline");
    assert.equal(both, "𝗛\u0332𝗶\u0332");
    assert.equal(toggleStyle(both, "Bold (Sans)"), "H\u0332i\u0332");
    assert.equal(toggleStyle(both, "Underline"), bold);
    assert.equal(toggleStyle(bold, "Italic (Sans)"), transformText("Hi", variants["Italic (Sans)"]));
    assert.equal(toggleStyle("", "Underline"), "");
});

test("case presets keep line styles", () => {
    const strike = (text) => applyStyle(text, "Strikethrough");
    assert.equal(applyCasePresetToText(strike("hello big world"), "Title Case"), strike("Hello Big World"));
    assert.equal(applyCasePresetToText(strike("hello  big"), "snake_case"), strike("hello_big"));
    assert.equal(applyCasePresetToText(strike("ab") + " cd", "UPPERCASE"), strike("AB") + " CD");
});

test("cleanMarkdownText converts strikethrough and leaves code inside it exact", () => {
    const strike = (text) => applyStyle(text, "Strikethrough");
    assert.equal(cleanMarkdownText("~~old~~ new"), strike("old") + " new");
    assert.equal(cleanMarkdownText("~~**x**~~"), strike(transformText("x", variants["Bold (Sans)"])));
    assert.equal(cleanMarkdownText("~~a `b_c`~~"), strike("a ") + "b_c");
});

test("countText ignores styling", () => {
    const styled = applyStyle(applyStyle("two words", "Bold (Sans)"), "Underline");
    assert.deepEqual(countText(styled), { words: 2, characters: 9 });
    assert.deepEqual(countText(""), { words: 0, characters: 0 });
});
