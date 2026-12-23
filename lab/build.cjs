const fs = require("fs");
// Windows checkouts add carriage returns. Without them every computer builds the same file.
const read = (name) => fs.readFileSync(__dirname + "/" + name, "utf8").replaceAll("\r\n", "\n");
const face = (family, file, style) =>
  "@font-face{font-family:" + family + ";font-style:" + style + ";font-weight:100 900;src:url(data:font/woff2;base64," +
  fs.readFileSync(__dirname + "/vendor/" + file + ".woff2").toString("base64") +
  ') format("woff2")}\n';
const fonts =
  face("DM", "dm-sans", "normal") + face("Italiana", "italiana", "normal") +
  face("Plex", "plex-mono", "normal");
const licenses = ["dm-sans", "italiana", "plex-mono"].map((name) => read("vendor/" + name + "-LICENSE")).join("\n");
const art = (name) => "data:image/webp;base64," + fs.readFileSync(__dirname + "/../public/art/" + name + ".webp").toString("base64");
const worker = [
  read("vendor/skulpt.min.js"),
  "const forest=" + read("forest.json") + ";",
  read("physics.js"),
  read("runner.js"),
].join("\n");
fs.writeFileSync(
  __dirname + "/../public/gravity.html",
  read("shell.html")
    .replace(
      "DESIGN_CSS",
      () => fonts + read("theme.css").replace("WALL", art("wall-quiet")) + "/*" + licenses + "*/",
    )
    .replace("WORKER_DATA", Buffer.from(worker).toString("base64"))
    .replace(
      "APP_DATA",
      () =>
        read("physics.js") +
        "\n" +
        read("sky.js").replace("PLANET_ART", art("planet")) +
        "\n" +
        read("app.js") +
        "\n" +
        read("extra.js") +
        "\n" +
        read("flow.js") + "\n" + read("duet.js") + "\n" + read("review.js") + "\n" + read("saved.js") +
        "\n/* Skulpt 1.2.0\n" +
        read("vendor/LICENSE") +
        "*/",
    ),
);
// The website's debugger runs student code with the same Skulpt, outside the lab file.
fs.writeFileSync(
  __dirname + "/../public/python-worker.js",
  "/* Skulpt 1.2.0\n" + read("vendor/LICENSE") + "*/\n" + read("vendor/skulpt.min.js") + "\n" + read("python-worker.js"),
);
// Missions run the student's search in their own worker, with the mission's physics. The physics file is shared with the page.
fs.writeFileSync(
  __dirname + "/../public/mission-worker.js",
  "/* Skulpt 1.2.0\n" + read("vendor/LICENSE") + "*/\n" + read("vendor/skulpt.min.js") + "\n" +
    read("../src/mission/physics.js").replace(/^export /gm, "") + "\n" + read("mission-worker.js"),
);
