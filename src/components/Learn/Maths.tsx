import React, { createElement as h } from "react";
import { parse, type Node } from "@/learn/expr";

/** Draws an expression as a real equation, in MathML. The drawing is made from the same text that is calculated, so they cannot differ. */
const NAMES: Record<string, string> = { rho: "ρ", angle: "θ", pi: "π" };

const symbol = (name: string) => {
  const numbered = /^([A-Za-z])(\d)$/.exec(name);
  return numbered ? h("msub", { key: name }, h("mi", null, numbered[1]), h("mn", null, numbered[2])) : h("mi", { key: name }, NAMES[name] ?? name);
};
const op = (text: string, key?: string) => h("mo", { key: key ?? text }, text);
const row = (...children: React.ReactNode[]) => h("mrow", null, ...children);
const inBrackets = (node: Node) => row(op("(", "o"), draw(node), op(")", "c"));

const isSum = (n: Node) => n.k === "bin" && (n.op === "+" || n.op === "-");
/** A factor needs brackets when it is a sum. A fraction or a power does not. */
const factor = (n: Node) => (isSum(n) || n.k === "neg" || (n.k === "bin" && n.op === "^") ? inBrackets(n) : draw(n));

function draw(node: Node): React.ReactElement {
  switch (node.k) {
    case "num":
      return h("mn", null, node.text);
    case "name":
      return symbol(node.n);
    case "neg":
      return row(op("−"), factor(node.a));
    case "call": {
      const [inner] = node.args;
      if (node.f === "sqrt") return h("msqrt", null, draw(inner));
      // The unit change is Python's business. On paper it is just the angle.
      if (node.f === "radians") return draw(inner);
      return row(h("mi", { key: "f" }, node.f), inner.k === "name" ? h(React.Fragment, { key: "a" }, h("mspace", { width: "0.17em" }), draw(inner)) : h(React.Fragment, { key: "a" }, inBrackets(inner)));
    }
    case "bin": {
      const { a, b } = node;
      if (node.op === "/") return h("mfrac", null, draw(a), draw(b));
      if (node.op === "**") return h("msup", null, a.k === "num" || a.k === "name" ? draw(a) : inBrackets(a), draw(b));
      if (node.op === "*") {
        const dot = b.k === "num" || (a.k === "num" && b.k === "bin" && b.op === "/") || (a.k === "bin" && a.op === "/" && b.k !== "name" && !(b.k === "bin" && (b.op === "**" || b.op === "/")));
        return row(h(React.Fragment, { key: "a" }, factor(a)), dot ? op("·") : h("mspace", { key: "s", width: "0.14em" }), h(React.Fragment, { key: "b" }, factor(b)));
      }
      const sign = node.op === "-" ? "−" : node.op === "^" ? "XOR" : node.op;
      const right = node.op === "-" && isSum(b) ? inBrackets(b) : draw(b);
      return row(h(React.Fragment, { key: "a" }, draw(a)), op(sign), h(React.Fragment, { key: "b" }, right));
    }
  }
}

/** `derivative` writes d/dt before the expression, and `equals` what it becomes. */
const Maths: React.FC<{ left?: string; right: string | Node; block?: boolean; className?: string; derivative?: boolean; equals?: Node }> = ({ left, right, block, className, derivative, equals }) => {
  const node = typeof right === "string" ? parse(right) : right;
  if (derivative && equals) {
    const part = (key: string, child: React.ReactNode) => h(React.Fragment, { key }, child);
    return h("math", { display: "inline", className }, row(part("d", h("mfrac", null, h("mi", null, "d"), h("mrow", null, h("mi", { key: "d" }, "d"), h("mi", { key: "t" }, "t")))), op("(", "o"), part("n", draw(node)), op(")", "c"), op("="), part("e", draw(equals))));
  }
  return h(
    "math",
    { display: block ? "block" : "inline", className },
    left ? row(h(React.Fragment, { key: "l" }, /^\w+$/.test(left) ? symbol(left) : draw(parse(left))), op("="), h(React.Fragment, { key: "r" }, draw(node))) : draw(node)
  );
};

export default Maths;
