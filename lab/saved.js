// Keeps progress in this browser after a refresh. Nothing is sent anywhere, and Reset clears it.
// The list of past runs stays per visit.
const SAVE_KEY = "phycode-orbit-lab-v1";
// A copy opened straight from disk shares its storage with every other local file, so it saves nothing.
let forget = location.protocol === "file:";
function saveProgress() {
  if (forget) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ session, choice, code: $("code").value }));
  } catch {} // Storage can be blocked or full. The lab still works without it.
}
try {
  const saved = !forget && JSON.parse(localStorage.getItem(SAVE_KEY));
  if (saved && typeof saved.session === "object") {
    Object.assign(session, saved.session);
    if (typeof saved.code === "string" && saved.code !== starter) {
      $("code").value = saved.code;
      $("examples").value = "custom";
    }
    $("choices").children[[1, 2, 4, 8].indexOf(saved.choice)]?.click();
    refresh();
    guideFlow();
  }
} catch {}
addEventListener("pagehide", saveProgress);
document.addEventListener("visibilitychange", () => document.hidden && saveProgress());
$("reset").onclick = () => {
  forget = true;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
  $("code").value = starter; // Firefox refills the box after a reload with what it held before.
  location.reload();
};
if (location.protocol === "file:") $("home").hidden = true; // "/" is not PhyCode there.
// The welcome page links straight to one mission, for example gravity.html#blind.
if (/^#(escape|blind|review)$/.test(location.hash)) document.querySelector(`#missions [data-to=${location.hash.slice(1)}]`).click();
