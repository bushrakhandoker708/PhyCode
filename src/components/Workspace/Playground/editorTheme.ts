import { tags as t } from "@lezer/highlight";
import { vscodeDarkInit } from "@uiw/codemirror-theme-vscode";

/** The site's palette for code: gold keywords, leaf strings, petal numbers. Every colour has 4.5:1 or more on the espresso ground. */
export const editorTheme = vscodeDarkInit({
  settings: {
    background: "#151105",
    foreground: "#F4EACD",
    caret: "#F1DA5B",
    selection: "#D2A22759",
    selectionMatch: "#D2A22733",
    lineHighlight: "#F4EACD0D",
    gutterBackground: "#151105",
    gutterForeground: "#A79869",
    gutterActiveForeground: "#F4EACD",
    gutterBorder: "transparent",
    fontFamily: '"IBM Plex Mono", Consolas, monospace',
  },
  styles: [
    { tag: [t.keyword, t.controlKeyword, t.modifier, t.operatorKeyword, t.moduleKeyword, t.processingInstruction, t.definitionKeyword], color: "#E2C040" },
    { tag: [t.string, t.special(t.string), t.character, t.escape], color: "#BEC892" },
    { tag: [t.number, t.bool, t.null], color: "#F1DA5B" },
    { tag: [t.comment, t.lineComment, t.blockComment], color: "#B3A87F", fontStyle: "italic" },
    { tag: [t.typeName, t.className, t.namespace, t.standard(t.typeName)], color: "#E8AC62" },
    { tag: [t.function(t.variableName), t.function(t.definition(t.variableName))], color: "#F7E9A8" },
    { tag: [t.variableName, t.propertyName, t.definition(t.variableName)], color: "#F4EACD" },
    { tag: [t.operator, t.punctuation, t.separator, t.bracket, t.angleBracket, t.squareBracket, t.paren, t.brace], color: "#CCC29F" },
    { tag: t.invalid, color: "#F4A684" },
  ],
});
