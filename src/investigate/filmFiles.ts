import fs from "node:fs";
import path from "node:path";
import { marksOf, parseCues, scenesOf, withChange, type FilmFiles } from "./film.ts";

/** Looks at build time whether a film is there. Without its files or its three times, the page simply does not offer it. */
export function filmFiles(name: string): FilmFiles | null {
  const dir = path.join(process.cwd(), "public", "films", name);
  const has = (file: string) => fs.existsSync(path.join(dir, file));
  if (!["film.mp4", "marks.json", "captions.vtt"].every(has)) return null;
  let times: { phone?: unknown };
  try {
    times = JSON.parse(fs.readFileSync(path.join(dir, "marks.json"), "utf8"));
  } catch {
    return null;
  }
  const marks = marksOf(times);
  if (!marks) return null;
  let scenes: FilmFiles["scenes"] = null;
  try {
    scenes = scenesOf(JSON.parse(fs.readFileSync(path.join(dir, "scenes.json"), "utf8")));
  } catch {} // Without the scenes the film still plays.
  const at = `/films/${name}`;
  const phone = marksOf(times.phone ?? times);
  return { wide: { src: `${at}/film.mp4`, marks: withChange(marks, scenes) }, phone: has("phone.mp4") && phone ? { src: `${at}/phone.mp4`, marks: withChange(phone, scenes) } : null, captions: `${at}/captions.vtt`, cues: parseCues(fs.readFileSync(path.join(dir, "captions.vtt"), "utf8")), scenes };
}
