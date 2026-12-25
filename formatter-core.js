(function (root, factory) {
    const exported = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = exported;
    }

    if (root) {
        root.TextFormatterCore = exported;
    }
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    function addDigits(map, start) {
        const digits = "0123456789";
        for (let i = 0; i < 10; i++) {
            map[digits[i]] = String.fromCodePoint(start + i);
        }
        return map;
    }

    function genMap(upperStart, lowerStart) {
        const map = {};
        for (let i = 0; i < 26; i++) {
            map[String.fromCharCode(65 + i)] = String.fromCodePoint(upperStart + i);
            map[String.fromCharCode(97 + i)] = String.fromCodePoint(lowerStart + i);
        }
        return map;
    }

    function genBubbleMap() {
        const map = genMap(0x24b6, 0x24d0);
        const digitCodePoints = [0x24ea, 0x2460, 0x2461, 0x2462, 0x2463, 0x2464, 0x2465, 0x2466, 0x2467, 0x2468];
        "0123456789".split("").forEach((digit, index) => {
            map[digit] = String.fromCodePoint(digitCodePoints[index]);
        });
        return map;
    }

    function genCapitalsMap(upperStart) {
        const map = {};
        for (let i = 0; i < 26; i++) {
            map[String.fromCharCode(65 + i)] = String.fromCodePoint(upperStart + i);
        }
        return map;
    }

    function genDarkBubbleMap() {
        const map = genCapitalsMap(0x1f150);

        const digitCodePoints = [0x24ea, 0x2460, 0x2461, 0x2462, 0x2463, 0x2464, 0x2465, 0x2466, 0x2467, 0x2468];
        "0123456789".split("").forEach((digit, index) => {
            map[digit] = String.fromCodePoint(digitCodePoints[index]);
        });
        return map;
    }

    function genFullwidthMap() {
        const map = {};
        for (let code = 0x21; code <= 0x7e; code++) {
            const asciiChar = String.fromCharCode(code);
            map[asciiChar] = String.fromCodePoint(code + 0xfee0);
        }
        map[" "] = String.fromCodePoint(0x3000);
        return map;
    }

    function mapFromCodePoints(codePointsByChar) {
        const map = {};
        Object.entries(codePointsByChar).forEach(([char, cp]) => {
            map[char] = String.fromCodePoint(cp);
        });
        return map;
    }

    const scriptMap = mapFromCodePoints({
        A: 0x1d49c, B: 0x212c, C: 0x1d49e, D: 0x1d49f, E: 0x2130, F: 0x2131, G: 0x1d4a2,
        H: 0x210b, I: 0x2110, J: 0x1d4a5, K: 0x1d4a6, L: 0x2112, M: 0x2133, N: 0x1d4a9,
        O: 0x1d4aa, P: 0x1d4ab, Q: 0x1d4ac, R: 0x211b, S: 0x1d4ae, T: 0x1d4af, U: 0x1d4b0,
        V: 0x1d4b1, W: 0x1d4b2, X: 0x1d4b3, Y: 0x1d4b4, Z: 0x1d4b5,
        a: 0x1d4b6, b: 0x1d4b7, c: 0x1d4b8, d: 0x1d4b9, e: 0x212f, f: 0x1d4bb, g: 0x210a,
        h: 0x1d4bd, i: 0x1d4be, j: 0x1d4bf, k: 0x1d4c0, l: 0x1d4c1, m: 0x1d4c2, n: 0x1d4c3,
        o: 0x2134, p: 0x1d4c5, q: 0x1d4c6, r: 0x1d4c7, s: 0x1d4c8, t: 0x1d4c9, u: 0x1d4ca,
        v: 0x1d4cb, w: 0x1d4cc, x: 0x1d4cd, y: 0x1d4ce, z: 0x1d4cf
    });

    const doubleStruckMap = mapFromCodePoints({
        A: 0x1d538, B: 0x1d539, C: 0x2102, D: 0x1d53b, E: 0x1d53c, F: 0x1d53d, G: 0x1d53e,
        H: 0x210d, I: 0x1d540, J: 0x1d541, K: 0x1d542, L: 0x1d543, M: 0x1d544, N: 0x2115,
        O: 0x1d546, P: 0x2119, Q: 0x211a, R: 0x211d, S: 0x1d54a, T: 0x1d54b, U: 0x1d54c,
        V: 0x1d54d, W: 0x1d54e, X: 0x1d54f, Y: 0x1d550, Z: 0x2124,
        a: 0x1d552, b: 0x1d553, c: 0x1d554, d: 0x1d555, e: 0x1d556, f: 0x1d557, g: 0x1d558,
        h: 0x1d559, i: 0x1d55a, j: 0x1d55b, k: 0x1d55c, l: 0x1d55d, m: 0x1d55e, n: 0x1d55f,
        o: 0x1d560, p: 0x1d561, q: 0x1d562, r: 0x1d563, s: 0x1d564, t: 0x1d565, u: 0x1d566,
        v: 0x1d567, w: 0x1d568, x: 0x1d569, y: 0x1d56a, z: 0x1d56b,
        "0": 0x1d7d8, "1": 0x1d7d9, "2": 0x1d7da, "3": 0x1d7db, "4": 0x1d7dc,
        "5": 0x1d7dd, "6": 0x1d7de, "7": 0x1d7df, "8": 0x1d7e0, "9": 0x1d7e1
    });

    const frakturMap = Object.assign(
        genMap(0x1d504, 0x1d51e),
        mapFromCodePoints({ C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 })
    );

    // Unicode has no small-capital x, and few fonts draw the small-capital q.
    const smallCapsMap = mapFromCodePoints({
        a: 0x1d00, b: 0x0299, c: 0x1d04, d: 0x1d05, e: 0x1d07, f: 0xa730, g: 0x0262, h: 0x029c,
        i: 0x026a, j: 0x1d0a, k: 0x1d0b, l: 0x029f, m: 0x1d0d, n: 0x0274, o: 0x1d0f, p: 0x1d18,
        r: 0x0280, s: 0xa731, t: 0x1d1b, u: 0x1d1c, v: 0x1d20, w: 0x1d21, y: 0x028f, z: 0x1d22
    });

    // Letter styles swap each character for a styled one.
    const variants = Object.freeze({
        "Bold (Sans)": addDigits(genMap(0x1d5d4, 0x1d5ee), 0x1d7ec),
        "Italic (Sans)": genMap(0x1d608, 0x1d622),
        "Bold Italic (Sans)": genMap(0x1d63c, 0x1d656),
        "Bold (Serif)": addDigits(genMap(0x1d400, 0x1d41a), 0x1d7ce),
        "Italic (Serif)": Object.assign(genMap(0x1d434, 0x1d44e), { h: String.fromCodePoint(0x210e) }),
        "Bold Italic (Serif)": genMap(0x1d468, 0x1d482),
        "Double-Struck": doubleStruckMap,
        Monospace: addDigits(genMap(0x1d670, 0x1d68a), 0x1d7f6),
        "Sans Serif": addDigits(genMap(0x1d5a0, 0x1d5ba), 0x1d7e2),
        "Script (Cursive)": scriptMap,
        "Bold Script": genMap(0x1d4d0, 0x1d4ea),
        Fullwidth: genFullwidthMap(),
        Bubble: genBubbleMap(),
        "Dark Bubble": genDarkBubbleMap(),
        Fraktur: frakturMap,
        "Bold Fraktur": genMap(0x1d56c, 0x1d586),
        "Small Caps": smallCapsMap,
        Squared: genCapitalsMap(0x1f130)
    });

    // Line styles add a combining mark after each character, so they work on any
    // character and combine with a letter style.
    const lineStyles = Object.freeze({
        Strikethrough: "\u0336",
        Underline: "\u0332"
    });

    const styleGroups = Object.freeze({
        Sans: ["Bold (Sans)", "Italic (Sans)", "Bold Italic (Sans)", "Sans Serif"],
        Serif: ["Bold (Serif)", "Italic (Serif)", "Bold Italic (Serif)"],
        Lines: ["Strikethrough", "Underline"],
        Decorative: [
            "Script (Cursive)", "Bold Script", "Fraktur", "Bold Fraktur", "Small Caps", "Monospace",
            "Double-Struck", "Fullwidth", "Bubble", "Dark Bubble", "Squared"
        ]
    });

    function buildVariantMetadata(allVariants) {
        const reverseMap = {};
        const styledCharIndex = {};

        Object.entries(allVariants).forEach(([variantName, map]) => {
            Object.entries(map).forEach(([plain, styled]) => {
                if (!styled) {
                    return;
                }

                if (reverseMap[styled] === undefined) {
                    reverseMap[styled] = plain;
                }

                if (!styledCharIndex[styled]) {
                    styledCharIndex[styled] = [];
                }

                styledCharIndex[styled].push({ plain, variantName });
            });
        });

        return { reverseMap, styledCharIndex };
    }

    function capitalize(word) {
        const [first = "", ...rest] = Array.from(word);
        return first.toUpperCase() + rest.join("");
    }

    function wordsFromText(text) {
        return text
            .replace(/([\p{L}\p{N}])['\u2019](?=\p{L})/gu, "$1")
            .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
            .split(/[^\p{L}\p{M}\p{N}]+/u)
            .filter(Boolean);
    }

    // Joins the words of each line separately, so line breaks survive.
    function joinWordsPerLine(text, joinWords) {
        return text.split("\n").map(function (line) {
            return joinWords(wordsFromText(line));
        }).join("\n");
    }

    function toTitleCase(text) {
        return text
            .toLowerCase()
            .replace(/[\p{L}\p{M}\p{N}]+(?:['\u2019][\p{L}\p{M}\p{N}]+)*/gu, capitalize);
    }

    function toSentenceCase(text) {
        return text
            .toLowerCase()
            .replace(/(?:^|[.!?]["'\u201d\u2019)\]]*\s|\n[ \t]*\n)[^\p{L}\p{N}]*\p{L}/gu, function (match) {
                return match.toUpperCase();
            });
    }

    function toCamelCase(text) {
        return joinWordsPerLine(text, function (words) {
            return words.map(function (word, index) {
                const lower = word.toLowerCase();
                return index === 0 ? lower : capitalize(lower);
            }).join("");
        });
    }

    function toPascalCase(text) {
        return joinWordsPerLine(text, function (words) {
            return words.map(function (word) {
                return capitalize(word.toLowerCase());
            }).join("");
        });
    }

    function toSnakeCase(text) {
        return joinWordsPerLine(text, function (words) {
            return words.join("_").toLowerCase();
        });
    }

    function toKebabCase(text) {
        return joinWordsPerLine(text, function (words) {
            return words.join("-").toLowerCase();
        });
    }

    function toConstantCase(text) {
        return joinWordsPerLine(text, function (words) {
            return words.join("_").toUpperCase();
        });
    }

    function toAlternatingCase(text) {
        let shouldUpper = false;
        return Array.from(text, function (ch) {
            if (!/[a-z]/i.test(ch)) {
                return ch;
            }
            shouldUpper = !shouldUpper;
            return shouldUpper ? ch.toLowerCase() : ch.toUpperCase();
        }).join("");
    }

    const casePresets = Object.freeze({
        "Title Case": toTitleCase,
        "Sentence case": toSentenceCase,
        lowercase: function (text) { return text.toLowerCase(); },
        UPPERCASE: function (text) { return text.toUpperCase(); },
        camelCase: toCamelCase,
        PascalCase: toPascalCase,
        snake_case: toSnakeCase,
        "kebab-case": toKebabCase,
        CONSTANT_CASE: toConstantCase,
        "alternating case (mOcKiNg)": toAlternatingCase
    });

    const variantMetadata = buildVariantMetadata(variants);
    // Earlier versions wrote this unassigned character for the Script "o".
    // Reading it back lets Remove Format or a new style repair old text.
    variantMetadata.reverseMap["\u{1d4c4}"] = "o";

    function transformCharacter(ch, map) {
        if (map[ch]) {
            return map[ch];
        }
        if (ch <= "\u007f") {
            return ch;
        }
        // Styles have no accented letters, so style the base letter and keep its accents.
        const [base, ...accents] = Array.from(ch.normalize("NFD"));
        return accents.length && map[base] ? map[base] + accents.join("") : ch;
    }

    function transformText(text, map) {
        if (!text || !map) {
            return text || "";
        }
        return Array.from(text, function (ch) {
            return transformCharacter(ch, map);
        }).join("");
    }

    function stripLineStyles(text) {
        return (text || "").replace(/[\u0332\u0336]/g, "");
    }

    function normalizeLetters(text, reverseMap) {
        const activeReverseMap = reverseMap || variantMetadata.reverseMap;
        const isAccent = /[^\P{M}\u0332\u0336]/u;
        let styledBase = "";
        let result = "";

        // Rejoins a letter that was styled with the accents that follow it.
        function flush() {
            result += styledBase.normalize("NFC");
            styledBase = "";
        }

        Array.from(text || "").forEach(function (ch) {
            if (styledBase && isAccent.test(ch)) {
                styledBase += ch;
                return;
            }
            flush();
            if (activeReverseMap[ch]) {
                styledBase = activeReverseMap[ch];
            } else {
                result += ch;
            }
        });

        flush();
        return result;
    }

    function normalizeToPlainText(text, reverseMap) {
        return normalizeLetters(stripLineStyles(text), reverseMap);
    }

    function addLine(text, mark) {
        // A mark inside an emoji sequence would split the emoji.
        const unmarkable = /[\r\n\u200d]|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}/u;
        return text.replace(/\P{M}\p{M}*/gu, function (cluster) {
            return unmarkable.test(cluster) || cluster.includes(mark) ? cluster : cluster + mark;
        });
    }

    function applyStyle(text, styleName) {
        const source = text || "";
        if (lineStyles[styleName]) {
            return addLine(source, lineStyles[styleName]);
        }
        return transformText(normalizeLetters(source), variants[styleName]);
    }

    // Applies the style, or removes it when all of the text already has it.
    function toggleStyle(text, styleName) {
        const source = text || "";
        const styled = applyStyle(source, styleName);
        if (styled !== source) {
            return styled;
        }
        return lineStyles[styleName] ? source.replaceAll(lineStyles[styleName], "") : normalizeLetters(source);
    }

    function countText(text) {
        const plain = normalizeToPlainText(text);
        return {
            words: (plain.match(/\S+/g) || []).length,
            characters: Array.from(plain).length
        };
    }

    function replaceCurlyQuotes(text) {
        return (text || "")
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201c\u201d]/g, "\"");
    }

    // Emphasis content: no space next to the markers, and no blank line inside.
    const emphasisBody = "(?=\\S)((?:(?!\\n[ \\t]*\\n)[\\s\\S])*?\\S)";

    function convertMarkdownEmphasis(text) {
        return [
            [3, "Bold Italic (Sans)"],
            [2, "Bold (Sans)"],
            [1, "Italic (Sans)"]
        ].reduce(function (result, [count, variantName]) {
            const stars = "\\*".repeat(count);
            const underscores = "_".repeat(count);
            const starBody = count === 1 ? "(?=\\S)((?:(?!\\n[ \\t]*\\n)[^*])*?[^*\\s])" : emphasisBody;

            return result
                .replace(new RegExp(stars + starBody + stars, "g"), function (_, content) {
                    return transformText(content, variants[variantName]);
                })
                // Underscores inside a word, as in snake_case_name, are not emphasis.
                .replace(
                    new RegExp("(^|[^\\p{L}\\p{N}_])" + underscores + emphasisBody + underscores + "(?![\\p{L}\\p{N}_])", "gu"),
                    function (_, before, content) {
                        return before + transformText(content, variants[variantName]);
                    }
                );
        }, text || "");
    }

    // Swaps literal text (code, URLs, escaped characters) for placeholders that
    // no Markdown rule or Unicode style can match, then puts it back at the end.
    function createLiteralStore() {
        const literals = [];
        const digitBase = 0xe010;

        return {
            hide(literal) {
                const digits = Array.from(String(literals.length), function (digit) {
                    return String.fromCharCode(digitBase + Number(digit));
                }).join("");
                literals.push(literal);
                return "\ue000" + digits + "\ue001";
            },
            restore(text) {
                return text.replace(/\ue000([\ue010-\ue019]+)\ue001/g, function (placeholder, digits) {
                    const index = Number(Array.from(digits, function (digit) {
                        return digit.charCodeAt(0) - digitBase;
                    }).join(""));
                    return index < literals.length ? literals[index] : placeholder;
                });
            }
        };
    }

    function hideFencedCode(text, hide) {
        const output = [];
        let fence = null;
        let code = [];

        function closeFence() {
            if (code.length) {
                output.push(hide(code.join("\n")));
            }
            fence = null;
            code = [];
        }

        text.split("\n").forEach(function (line) {
            if (!fence) {
                const opening = line.match(/^[ \t]*(`{3,}|~{3,})[^`]*$/);
                if (opening) {
                    fence = opening[1];
                } else {
                    output.push(line);
                }
                return;
            }

            const marker = line.trim();
            const isClosing = marker.length >= fence.length && marker === fence[0].repeat(marker.length);
            if (isClosing) {
                closeFence();
            } else {
                code.push(line);
            }
        });

        closeFence();
        return output.join("\n");
    }

    function hideInlineLiterals(text, hide) {
        return text.replace(
            /\\([!-/:-@[-`{-~])|(`+)([^`\n]|[^`\n][^\n]*?[^`\n])\2(?!`)/g,
            function (_, escaped, ticks, code) {
                return hide(escaped || code);
            }
        );
    }

    function cleanMarkdownText(text) {
        const literals = createLiteralStore();
        const linkTarget = "\\((?:[^()\\n]|\\([^()\\n]*\\))*\\)";

        let cleaned = (text || "").replace(/\r\n?/g, "\n");
        cleaned = hideFencedCode(cleaned, literals.hide);
        cleaned = hideInlineLiterals(cleaned, literals.hide)
            .replace(new RegExp("!\\[([^\\]]*)\\]" + linkTarget, "g"), "$1")
            .replace(new RegExp("\\[([^\\]]+)\\]" + linkTarget, "g"), "$1")
            .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
            .replace(/^[ \t]*\[[^\]]+\]:[ \t]+\S+.*$/gm, "")
            .replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/g, function (_, url) {
                return literals.hide(url);
            })
            .replace(/https?:\/\/[^\s<>]*[^\s<>_~.,;:!?)\]]/g, function (match) {
                // Emphasis that wraps the URL is not part of it.
                const url = /\*[^*]+\*$/.test(match) ? match : match.replace(/\*+$/, "");
                return literals.hide(url) + match.slice(url.length);
            })
            .replace(/^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/gm, "")
            .replace(/^[ \t]{0,3}#{1,6}[ \t]+(.+)$/gm, function (_, heading) {
                return transformText(heading.replace(/[ \t]+#+[ \t]*$/, ""), variants["Bold (Sans)"]);
            })
            .replace(/^[ \t]{0,3}>[ \t]?/gm, "")
            .replace(/^([ \t]*)[-*+][ \t]+(?:\[[ xX]\][ \t]+)?/gm, "$1- ")
            .replace(/[ \t]+\n/g, "\n");

        const styled = convertMarkdownEmphasis(cleaned)
            .replace(new RegExp("~~" + emphasisBody + "~~", "g"), function (_, content) {
                // Hidden literals must stay exact, so only the text around them is struck.
                return content.split(/(\ue000[\ue010-\ue019]+\ue001)/).map(function (part, index) {
                    return index % 2 ? part : applyStyle(part, "Strikethrough");
                }).join("");
            });

        return literals.restore(styled);
    }

    function analyzeStyledText(text, reverseMap, styledCharIndex) {
        const activeReverseMap = reverseMap || variantMetadata.reverseMap;
        const activeStyledCharIndex = styledCharIndex || variantMetadata.styledCharIndex;
        const plainChars = [];
        const stylePerChar = [];
        // Some styles share glyphs (Bubble and Dark Bubble digits), so keep every match.
        const candidatesPerChar = [];

        Array.from(text || "", function (ch) {
            const plain = activeReverseMap[ch] || ch;
            plainChars.push(plain);

            const matches = activeStyledCharIndex[ch];
            if (!matches) {
                stylePerChar.push(null);
                candidatesPerChar.push([]);
                return ch;
            }

            const exactMatches = matches.filter(function (entry) {
                return entry.plain === plain;
            });

            candidatesPerChar.push(exactMatches.map(function (entry) {
                return entry.variantName;
            }));
            stylePerChar.push(exactMatches.length === 1 ? exactMatches[0].variantName : null);
            return ch;
        });

        return {
            plainChars: plainChars,
            plainText: plainChars.join(""),
            stylePerChar: stylePerChar,
            candidatesPerChar: candidatesPerChar
        };
    }

    function findUniformVariant(analysis, allVariants) {
        const activeVariants = allVariants || variants;
        const styledCandidates = analysis.candidatesPerChar.filter(function (candidates, index) {
            return candidates.length > 0 && /[A-Za-z0-9]/.test(analysis.plainChars[index]);
        });

        if (!styledCandidates.length) {
            return null;
        }

        // An unstyled character is fine only when the style has no glyph for it.
        const uniform = styledCandidates[0].find(function (name) {
            return styledCandidates.every(function (candidates) {
                return candidates.includes(name);
            }) && analysis.plainChars.every(function (plain, index) {
                return analysis.candidatesPerChar[index].length > 0
                    || !/[A-Za-z0-9]/.test(plain)
                    || !activeVariants[name][plain];
            });
        });

        return uniform || null;
    }

    // True when each result character sits where its source character was.
    function isAlignedWithSource(resultChars, plainChars) {
        const isWordChar = /[\p{L}\p{N}]/u;
        return resultChars.length === plainChars.length && resultChars.every(function (ch, index) {
            const plain = plainChars[index];
            return ch.toLowerCase() === plain.toLowerCase()
                || (!isWordChar.test(ch) && !isWordChar.test(plain));
        });
    }

    function reapplyStylesToCasePreset(resultText, analysis, allVariants) {
        const activeVariants = allVariants || variants;
        const resultChars = Array.from(resultText || "");
        const uniformVariant = findUniformVariant(analysis, activeVariants);

        if (isAlignedWithSource(resultChars, analysis.plainChars)) {
            return resultChars.map(function (ch, index) {
                const isStyled = analysis.candidatesPerChar[index].length > 0;
                const styleName = analysis.stylePerChar[index]
                    || (isStyled ? uniformVariant || analysis.candidatesPerChar[index][0] : null);
                const map = styleName ? activeVariants[styleName] : null;
                return map && map[ch] ? map[ch] : ch;
            }).join("");
        }

        return uniformVariant ? transformText(resultText, activeVariants[uniformVariant]) : resultText;
    }

    // Runs a change on the text without its line marks, then puts the marks back.
    function keepLineStyles(text, change) {
        return Object.values(lineStyles).reduceRight(function (innerChange, mark) {
            return function (source) {
                if (!source.includes(mark)) {
                    return innerChange(source);
                }

                const unmarked = source.replaceAll(mark, "");
                const result = innerChange(unmarked);
                if (addLine(unmarked, mark) === source) {
                    return addLine(result, mark);
                }

                const resultChars = Array.from(result);
                const plainChars = Array.from(normalizeLetters(unmarked));
                if (!isAlignedWithSource(Array.from(normalizeLetters(result)), plainChars)
                    || resultChars.length !== Array.from(unmarked).length) {
                    return result;
                }

                const isMarked = [];
                Array.from(source).forEach(function (ch) {
                    if (ch === mark) {
                        isMarked[isMarked.length - 1] = true;
                    } else {
                        isMarked.push(false);
                    }
                });
                return resultChars.map(function (ch, index) {
                    return isMarked[index] ? ch + mark : ch;
                }).join("");
            };
        }, change)(text);
    }

    function applyCasePresetToText(text, presetName, options) {
        const settings = options || {};
        const activeCasePresets = settings.casePresets || casePresets;
        const activeVariants = settings.variants || variants;
        const activeReverseMap = settings.reverseMap || variantMetadata.reverseMap;
        const activeStyledCharIndex = settings.styledCharIndex || variantMetadata.styledCharIndex;
        const preset = activeCasePresets[presetName];

        if (!preset) {
            return text || "";
        }

        return keepLineStyles(text || "", function (source) {
            const analysis = analyzeStyledText(source, activeReverseMap, activeStyledCharIndex);
            const transformed = preset(analysis.plainText);
            return reapplyStylesToCasePreset(transformed, analysis, activeVariants);
        });
    }

    return {
        buildVariantMetadata: buildVariantMetadata,
        applyStyle: applyStyle,
        cleanMarkdownText: cleanMarkdownText,
        countText: countText,
        lineStyles: lineStyles,
        styleGroups: styleGroups,
        toggleStyle: toggleStyle,
        convertMarkdownEmphasis: convertMarkdownEmphasis,
        casePresets: casePresets,
        normalizeToPlainText: normalizeToPlainText,
        replaceCurlyQuotes: replaceCurlyQuotes,
        transformText: transformText,
        analyzeStyledText: analyzeStyledText,
        applyCasePresetToText: applyCasePresetToText,
        findUniformVariant: findUniformVariant,
        reapplyStylesToCasePreset: reapplyStylesToCasePreset,
        variantMetadata: variantMetadata,
        variants: variants
    };
}));
