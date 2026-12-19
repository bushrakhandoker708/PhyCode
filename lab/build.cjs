const fs = require("fs");
// Windows checkouts add carriage returns. Without them every computer builds the same file.
const read = (name) => fs.readFileSync(__dirname + "/" + name, "utf8").replaceAll("\r\n", "\n");
const face = (family, file, style) =>
  "@font-face{font-family:" + family + ";font-style:" + style + ";font-weight:100 900;src:url(data:font/woff2;base64," +
  fs.readFileSync(__dirname + "/vendor/" + file + ".woff2").toString("base64") +
  ') format("woff2")}\n';
const fonts = face("DM", "dm-sans", "normal") + face("Fraunces", "fraunces", "normal") + face("Fraunces", "italic", "italic");
const licenses = read("vendor/dm-sans-LICENSE") + "\n" + read("vendor/fraunces-LICENSE");
const plaster = "data:image/png;base64," + fs.readFileSync(__dirname + "/../public/plaster.png").toString("base64");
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
      () => fonts + read("theme.css").replace("PLASTER", plaster) + "/*" + licenses + "*/",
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
