import fs from "node:fs";
import path from "node:path";
import { scenesOf } from "../investigate/film.ts";
import type { ScenesFile } from "./types.ts";
import { parseTranscript, type TranscriptPart } from "./player.ts";

/** One film as the plain player needs it. Everything comes from the files in public/films/<name>/. */
export interface FilmFolder {
  name: string;
  title: string;
  /** Seconds, from scenes.json, or null when it has none. */
  length: number | null;
  wide: string;
  /** The smaller file for phones and slow connections. */
  small: string | null;
  poster: string | null;
  captions: string | null;
  transcript: TranscriptPart[];
  scenes: ScenesFile | null;
}

const ROOT = () => path.join(process.cwd(), "public", "films");

/**
 * Reads one film folder at build time. Unlike filmFiles(), the stops in marks.json are not needed:
 * this is for films that simply play. Without film.mp4 there is no film, and the page does not offer one.
 */
export function filmFolder(name: string, root = ROOT()): FilmFolder | null {
  if (!/^[a-z0-9-]+$/.test(name)) return null;
  const dir = path.join(root, name);
  const has = (file: string) => fs.existsSync(path.join(dir, file));
  if (!has("film.mp4")) return null;
  const text = (file: string) => (has(file) ? fs.readFileSync(path.join(dir, file), "utf8") : "");
  let scenes: ScenesFile | null = null;
  try {
    scenes = scenesOf(JSON.parse(text("scenes.json")));
  } catch {} // A film plays without its list of scenes.
  const transcript = parseTranscript(text("transcript.md"));
  const heading = text("transcript.md").match(/^#\s+(.+)$/m)?.[1]?.trim();
  const at = `/films/${name}`;
  return {
    name,
    title: heading || name.replace(/-/g, " "),
    length: scenes?.length ?? null,
    wide: `${at}/film.mp4`,
    small: has("phone.mp4") ? `${at}/phone.mp4` : null,
    poster: has("poster.jpg") ? `${at}/poster.jpg` : null,
    captions: has("captions.vtt") ? `${at}/captions.vtt` : null,
    transcript,
    scenes,
  };
}

/** Every film folder that holds a film, in name order. */
export function allFilms(): FilmFolder[] {
  if (!fs.existsSync(ROOT())) return [];
  return fs
    .readdirSync(ROOT(), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => filmFolder(d.name))
    .filter((f): f is FilmFolder => Boolean(f))
    .sort((a, b) => a.name.localeCompare(b.name));
}
