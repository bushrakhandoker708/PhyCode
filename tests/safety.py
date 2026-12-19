"""Awkward student code in the existing lab: it must stop, explain itself and keep the student's work."""
from pathlib import Path
import os, time
from playwright.sync_api import sync_playwright

PAGE = (Path(__file__).resolve().parent.parent / "public" / "gravity.html").as_uri()
GOOD = "def gravity(r):\n    return 1 / r**2"
D = "def gravity(r):\n"
CASES = {
    "endless loop": D + "    while True:\n        pass\n    return 1",
    "endless recursion": D + "    return gravity(r)",
    "memory growth": D + "    a = 2\n    while a > 0:\n        a = a * a\n    return 1",
    "import": "import os\n" + GOOD,
    "dunder": D + "    return r.__class__",
    "open": D + "    return open(r)",
    "syntax error": D + "    return 1 /",
    "bad indent": "def gravity(r):\nreturn 1",
    "no function": "x = 1",
    "wrong name": "def g(r):\n    return 1",
    "wrong arguments": "def gravity():\n    return 1",
    "unknown name": D + "    return G / r**2",
    "returns nothing": D + "    r = 1",
    "returns a bool": D + "    return r > 1",
    "returns a tuple": D + "    return (r, r)",
    "divide by zero": D + "    return 1 / (r - r)",
    "too large": D + "    return 10.0**6",
    "overflow": D + "    return 10.0**400",
    "empty": "",
    "too long": GOOD + "\n" + "#" * 1900,
    "complex": D + "    return (0-r)**0.5",
}
bad = []
with sync_playwright() as p:
    exe = os.environ.get("CHROMIUM")
    b = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
    page = b.new_page()
    crashes = []
    page.on("pageerror", lambda e: crashes.append(str(e)))
    page.goto(PAGE)
    page.wait_for_selector("#run", state="attached")
    # The code box is covered by the guided flow at first, so drive the same controls directly.
    run = """async src => {
      const $ = id => document.getElementById(id); $('code').value = src; $('code').dispatchEvent(new Event('input', {bubbles: true}));
      const t = performance.now(); let gap = 0, last = t; $('run').disabled = false; $('run').click();
      while ($('message').textContent.startsWith('Running')) {
        await new Promise(f => setTimeout(f, 10)); const n = performance.now(); gap = Math.max(gap, n - last); last = n;
        if (n - t > 12000) break;
      }
      return {ms: Math.round(performance.now() - t), gap: Math.round(gap), message: $('message').textContent, kept: $('code').value === src, ready: !$('run').disabled};
    }"""
    for name, src in CASES.items():
        o = page.evaluate(run, src)
        ok = o["message"] and not o["message"].endswith("distances tested.") and not o["message"].startswith("Running") and o["kept"] and o["ready"] and o["ms"] < 7000 and o["gap"] < 500
        print("ok  " if ok else "FAIL", f"{name:18}", o["ms"], "ms, longest pause", o["gap"], "ms:", o["message"][:150].replace("\n", " "))
        if not ok: bad.append(name)
    o = page.evaluate(run, GOOD)
    print("recovers afterwards:", o["message"])
    if not o["message"].endswith("distances tested.") or crashes: bad.append("recovery " + "; ".join(crashes))
    b.close()
print(len(CASES) + 1 - len(bad), "of", len(CASES) + 1, "passed")
raise SystemExit(bool(bad))
