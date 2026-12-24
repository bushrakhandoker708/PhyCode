"""Training programs for the small model. Only the wrong ideas the rules know as well, on the five problems with a rule list,
written as plain formulas in four styles. No structure of frozen.txt is copied: no loops, helpers, searches, energy or time arguments,
and no program of the groups new, transfer or unknown.
python tests/detective-eval/make-train.py"""
import pathlib, random
random.seed(20261224)
IDEAS = {
 "kinetic-energy": ("def kinetic_energy({a}, {b}):", ["m", "v"], {
   "ok": ["0.5 * {a} * {b} ** 2", "0.5 * {a} * {b} * {b}", "{a} * {b} ** 2 / 2", "{a} * {b} * {b} * 0.5"],
   "power": ["0.5 * {a} * {b}", "{a} * {b} / 2", "0.5 * {a} * {b} ** 3", "0.5 * {a} * {b} * {b} * {b}", "(0.5 * {a} * {b}) ** 2", "({a} * {b} / 2) ** 2"],
   "factor": ["{a} * {b} ** 2", "{a} * {b} * {b}", "2 * {a} * {b} ** 2", "{a} * {b} ** 2 / 0.5"],
   "swapped": ["0.5 * {b} * {a} ** 2", "{a} * {a} * {b} / 2"], "unused": ["0.5 * {b} ** 2", "{b} * {b} / 2"],
   "units": ["0.5 * {a} * ({b} / 3.6) ** 2", "{a} * ({b} / 3.6) * ({b} / 3.6) / 2"]}),
 "braking-distance": ("def braking_distance({a}, {b}):", ["v", "mu"], {
   "ok": ["{a} ** 2 / (2 * {b} * 9.81)", "{a} * {a} / (2 * 9.81 * {b})", "{a} * {a} / (19.62 * {b})"],
   "power": ["{a} / (2 * {b} * 9.81)", "0.5 * {a} / ({b} * 9.81)"], "factor": ["{a} ** 2 / ({b} * 9.81)", "{a} * {a} / (9.81 * {b})"],
   "part": ["{a} ** 2 / (2 * {b})", "{a} * {a} / 2 / {b}"], "unused": ["{a} ** 2 / (2 * 9.81)", "{a} * {a} / 19.62"],
   "brackets": ["{a} ** 2 / 2 * {b} * 9.81", "{a} * {a} / 2 * ({b} * 9.81)"], "units": ["({a} / 3.6) ** 2 / (2 * {b} * 9.81)", "({a} * 1000 / 3600) ** 2 / (2 * 9.81 * {b})"],
   "swapped": ["{a} / ({b} * 9.81)", "{a} / (9.81 * {b})"]}),
 "fall-time": ("import math\ndef fall_time({a}):", ["h"], {
   "ok": ["math.sqrt(2 * {a} / 9.81)", "(2 * {a} / 9.81) ** 0.5", "math.sqrt({a} / 4.905)"], "power": ["2 * {a} / 9.81", "{a} / 4.905", "{a} * 2 / 9.81"],
   "factor": ["math.sqrt({a} / 9.81)", "({a} / 9.81) ** 0.5", "math.sqrt({a} / 2 / 9.81)", "math.sqrt(0.5 * {a} / 9.81)"], "swapped": ["math.sqrt(2 * 9.81 / {a})", "(2 * 9.81 / {a}) ** 0.5"],
   "part": ["math.sqrt(2 * {a})", "(2 * {a}) ** 0.5", "{a} / 9.81"], "brackets": ["math.sqrt({a} / 0.5 * 9.81)", "math.sqrt(2 * {a} * 9.81)"]}),
}
STYLES = [
  lambda e, k: f"    return {e}\n",
  lambda e, k: f"    result = {e}\n    return result\n",
  lambda e, k: f"    # {['the formula', 'physics', 'answer in SI units'][k % 3]}\n    x = {e}\n    return x\n",
  lambda e, k: f"    g = 9.81\n    value = {e.replace('9.81', 'g')}\n    return value\n",
]
LONG = {"m": "mass", "v": "speed", "mu": "friction", "h": "height"}
out = []
for problem, (head, names, kinds) in IDEAS.items():
  for label, forms in kinds.items():
    for form in forms:
      for s, style in enumerate(STYLES):
        for k in range(2):
          use = names if k == 0 else [LONG[n] for n in names]
          a = dict(zip("ab", use))
          out.append((problem, label, f"train{s}", head.format(**a) + "\n" + style(form.format(**a), k)))
# braking and the wall: the parts that can be wrong, one at a time
def brake(label, brakes, react, guard, k, style):
  v, D, a = [("v", "D", "a"), ("speed", "distance", "braking")][k]
  b = brakes.format(v=v, a=a)
  line = f"({D} - {b}) / {v}" if b else f"{D} / {v}"
  body = f"    t = {line}{react}\n" if style % 2 == 0 else f"    braking_part = {b or 0}\n    t = ({D} - braking_part) / {v}{react}\n"
  body += guard[style % len(guard)]
  out.append(("latest-brake", label, f"train{style}", f"def latest_brake({v}, {D}, {a}):\n{body}"))
G = ["    if t < 0:\n        return -1\n    return t\n", "    return -1 if t < 0 else t\n"]
for k in range(2):
  for s in range(4):
    sq = ["{v} ** 2 / (2 * {a})", "{v} * {v} / (2 * {a})"][s // 2]
    brake("ok", sq, " - 0.7", G, k, s)
    brake("part", sq, "", G, k, s); brake("part", "", " - 0.7", G, k, s)
    brake("power", "{v} / (2 * {a})", " - 0.7", G, k, s)
    brake("factor", sq.replace("2 * {a}", "{a}"), " - 0.7", G, k, s)
    brake("brackets", sq.replace("(2 * {a})", "2 * {a}"), " - 0.7", G, k, s)
    brake("swapped", sq, " + 0.7", G, k, s)
    brake("special", sq, " - 0.7", ["    return t\n"], k, s)
def wall(label, angle, cos, two, high, guard, root, k, s):
  d, h, deg = [("d", "h", "degrees"), ("distance", "height", "angle")][k]
  body = f"    a = {angle.format(deg=deg)}\n    rise = {d} * math.tan(a){high.format(h=h)}\n"
  if guard: body += "    if rise <= 0:\n        return -1\n"
  e = f"9.81 * {d} * {d} / ({two}{cos} * rise)"
  body += f"    return math.sqrt({e})\n" if root and s % 2 == 0 else f"    x = {e}\n    return {'math.sqrt(x)' if root else 'x'}\n"
  out.append(("clear-the-wall", label, f"train{s}", f"import math\ndef min_speed({d}, {h}, {deg}):\n{body}"))
R, C = "math.radians({deg})", "math.cos(a) ** 2"
for k in range(2):
  for s in range(4):
    r = [R, "{deg} * math.pi / 180"][s // 2]
    wall("ok", r, C, "2 * ", " - {h}", True, True, k, s); wall("units", "{deg}", C, "2 * ", " - {h}", True, True, k, s)
    wall("special", r, C, "2 * ", " - {h}", False, True, k, s); wall("factor", r, C, "", " - {h}", True, True, k, s)
    wall("unused", r, C, "2 * ", "", True, True, k, s); wall("power", r, "math.cos(a)", "2 * ", " - {h}", True, True, k, s); wall("power", r, C, "2 * ", " - {h}", True, False, k, s)
seen, text = set(), ""
for problem, label, group, code in out:
  if (problem, code) in seen: continue
  seen.add((problem, code)); text += f"### {problem} | {label} | {group}\n{code}"
pathlib.Path(__file__).with_name("train.txt").write_text(text, encoding="utf8", newline="\n")
print(len(seen), "programs")
