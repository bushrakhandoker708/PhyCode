// Render a single cached, seeded illustration behind the measured paths.
let backdrop, skyKey;
// The painted planet of the site (art/sunflower.py). It only decorates: no measurement uses it.
const planet = new Image();
planet.onload = () => {
  skyKey = "";
  draw();
};
planet.src = "PLANET_ART";
function paintSky(w, h, d, scale, r) {
  const key = [w, h, d, scale, r, !!data].join("/");
  if (key !== skyKey) {
    skyKey = key;
    backdrop = document.createElement("canvas");
    backdrop.width = w * d;
    backdrop.height = h * d;
    const g = backdrop.getContext("2d");
    g.scale(d, d);
    g.translate(w / 2, h / 2);
    const R = scale * 0.32,
      orbitR = scale * r,
      pi = Math.PI;
    let seed = 1701;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function haze(x, y, s, color) {
      const grad = g.createRadialGradient(x, y, 0, x, y, s);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color.slice(0, 7) + "00");
      g.fillStyle = grad;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
    g.fillStyle = "#120f05";
    g.fillRect(-w / 2, -h / 2, w, h);
    haze(-w * 0.36, h * 0.4, w * 0.69, "#353420a0");
    haze(w * 0.42, -h * 0.42, w * 0.65, "#524b2d99");
    for (let k = 0; k < 65; k++) {
      let t = rand() - 0.5;
      haze(
        t * w,
        -t * h * 0.87 + (rand() - 0.5) * h * 0.37,
        h * (0.1 + rand() * 0.28),
        k % 2 ? "#ad650c0c" : "#746d4c10",
      );
    }
    for (let k = 0; k < (w * h) / 420; k++) {
      const x = (rand() - 0.5) * w,
        y = (rand() - 0.5) * h,
        s = rand() ** 6;
      g.fillStyle = "rgba(255,240,225," + (0.12 + rand() * 0.6) + ")";
      g.beginPath();
      g.arc(x, y, 0.22 + 0.8 * s, 0, pi * 2);
      g.fill();
      if (k % 131 === 0) {
        haze(x, y, 11, "#ffccad50");
        g.fillStyle = "#ffe8cd";
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          let a = (i * pi) / 4,
            b = i % 2 ? 0.95 : 4;
          g.lineTo(x + b * Math.cos(a), y + b * 1.42 * Math.sin(a));
        }
        g.fill();
      }
    }
    // Small radial ticks and a scale ring.
    for (let i = 0; i < 120; i++) {
      const a = (i * pi) / 60,
        b = orbitR + (i % 10 ? 6 : 11);
      g.strokeStyle = i % 10 ? "#e6dbb538" : "#e6dbb591";
      g.beginPath();
      g.moveTo(Math.cos(a) * (orbitR + 3), Math.sin(a) * (orbitR + 3));
      g.lineTo(Math.cos(a) * b, Math.sin(a) * b);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, orbitR, 0, pi * 2);
    g.strokeStyle = data ? "#ebe1c240" : "#eae1c1ab";
    g.stroke();
    if (!data) {
      let a = g.createLinearGradient(-orbitR, 0, orbitR, 0);
      a.addColorStop(0, "#ffc29400");
      a.addColorStop(1, "#ffcb95");
      g.beginPath();
      g.arc(0, 0, orbitR, 0, pi);
      g.lineWidth = 2;
      g.strokeStyle = a;
      g.stroke();
    }
    g.save();
    g.rotate(-0.34);
    haze(0, 0, R * 2.7, "#c98b1270");
    function rings(front) {
      for (let i = 0; i < 86; i++) {
        if ((i > 52 && i < 59) || (i > 72 && i < 80)) continue;
        let q = R * (1.19 + i * 0.0095);
        g.strokeStyle =
          "rgba(255," +
          (i < 25 ? "196,84" : "222,130") +
          "," +
          (0.14 + rand() * 0.56) +
          ")";
        g.lineWidth = R * 0.009;
        g.beginPath();
        g.ellipse(0, 0, q, q * 0.26, 0, front ? 0 : pi, front ? pi : 2 * pi);
        g.stroke();
      }
    }
    rings(false);
    g.save();
    g.beginPath();
    g.arc(0, 0, R, 0, pi * 2);
    g.clip();
    g.fillStyle = "#3a2410";
    g.fillRect(-R, -R, R * 2, R * 2);
    if (planet.complete && planet.naturalWidth) g.drawImage(planet, -R * 1.085, -R * 1.085, R * 2.17, R * 2.17);
    g.restore();
    g.beginPath();
    g.arc(0, 0, R, pi * 0.84, pi * 1.76);
    g.strokeStyle = "#ffe0b0ce";
    g.lineWidth = 1;
    g.stroke();
    rings(true);
    g.restore();
    if (!data) {
      g.translate(orbitR, 0);
      haze(0, 0, 26, "#d1bc7699");
      g.rotate(0.26);
      g.fillStyle = "#f9ded0";
      g.fillRect(-16, -1, 32, 2);
      for (let sign of [-1, 1]) {
        g.fillStyle = "#c5aa51";
        g.fillRect(sign * 13 - 7, -5, 14, 10);
        g.fillStyle = "#5a5134";
        for (let i = -1; i <= 1; i++)
          g.fillRect(sign * 13 + 4 * i, -5, 0.8, 10);
      }
      g.fillStyle = "#fff3ca";
      g.fillRect(-5, -8, 10, 16);
      g.fillStyle = "#e08a2e";
      g.fillRect(-5, 4, 10, 4);
    }
  }
  ctx.drawImage(backdrop, -w / 2, -h / 2, w, h);
}
function dockSky() {
  const stage = document.querySelector(".stage");
  const host =
    matchMedia("(max-width:680px)").matches &&
    $("editor").classList.contains("selected") &&
    !data
      ? $("editor")
      : $("plot");
  if (stage.parentNode !== host) host.prepend(stage);
}
