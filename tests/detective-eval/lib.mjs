import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { problem } from "../../src/problems/catalog.ts";
import { plan } from "../../src/problems/detective.ts";

/** Programs in a file: "### problem | label | group" and then the code. */
export const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8").replace(/\r/g, "").split(/^### /m).slice(1).map((part, i) => {
  const [head, ...code] = part.split("\n");
  const [id, label, group] = head.split(" | ").map((x) => x.trim());
  return { n: i + 1, id, label, group, code: code.join("\n") };
});
const HARNESS = `
import json, sys, math
rows = json.load(sys.stdin)
out = []
for row in rows:
    scope = {}
    got = []
    try:
        exec(row["code"], scope)
    except Exception as e:
        out.append([{"error": str(e)}] * len(row["cases"])); continue
    for args in row["cases"]:
        try:
            r = scope[row["fn"]](*args)
            got.append({"result": r} if r is None or (isinstance(r, (int, float)) and math.isfinite(r)) else {"error": "no number"})
        except Exception as e:
            got.append({"error": str(e)})
    out.append(got)
print(json.dumps(out))
`;
export const runOn = (jobs) => JSON.parse(execFileSync(process.env.PYTHON ?? "python", ["-I", "-c", HARNESS], { input: JSON.stringify(jobs), maxBuffer: 1 << 29 }));
/** Runs every program on the cases of the Detective. */
export const runAll = (rows) => runOn(rows.map(({ id, code }) => ({ code, fn: problem(id).fn, cases: plan(problem(id)).tests.map(({ args }) => args) })));
