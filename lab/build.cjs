const fs = require("fs");
const read = (name) => fs.readFileSync(__dirname + "/" + name, "utf8");
const fonts = ["dm-sans", "fraunces", "italic"]
  .map(
    (file, i) =>
      "@font-face{font-family:" +
      (i ? "Fraunces" : "DM") +
      ";font-style:" +
      (i === 2 ? "italic" : "normal") +
      ";font-weight:100 900;src:url(data:font/woff2;base64," +
      fs
        .readFileSync(__dirname + "/vendor/" + file + ".woff2")
        .toString("base64") +
      ') format("woff2")}',
  )
  .join("\n");
const licenses = ["dm-sans", "fraunces"]
  .map((f) => read("vendor/" + f + "-LICENSE"))
  .join("\n");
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
      () => fonts + read("theme.css") + "/*" + licenses + "*/",
    )
    .replace("WORKER_DATA", Buffer.from(worker).toString("base64"))
    .replace(
      "APP_DATA",
      () =>
        read("physics.js") +
        "\n" +
        read("sky.js") +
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
