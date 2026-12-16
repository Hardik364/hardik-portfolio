// Turns a screen recording into a looping project clip for the site: 1440×900, 30 fps, H.264,
// silent and streamable, with the last 0.6 s cross-faded into the first so the loop never jumps.
//
//   npm run clip -- <recording> <name>-<theme> [--from <seconds>] [--to <seconds>] [--crf <n>]
//   npm run clip -- "C:\Users\you\Videos\flexitout.mp4" flexitout-dark --from 2 --to 18
//
// Writes public/projects/<name>-<theme>.mp4 (or to the .mp4 path you give instead). Record at
// 16:10 if you can; anything else is scaled to fill the frame and cropped from the top.
// Needs ffmpeg on PATH (winget install Gyan.FFmpeg, then open a new terminal).
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const FADE = 0.6;
const usage = "Usage: npm run clip -- <recording> <name>-<theme> [--from <seconds>] [--to <seconds>] [--crf <18-32>]";

const stop = (message) => {
  console.error(message);
  process.exit(1);
};
let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: { from: { type: "string" }, to: { type: "string" }, crf: { type: "string", default: "24" } },
  });
} catch (err) {
  stop(`${err.message}\n${usage}`);
}
const { positionals, values } = args;
const [input, target] = positionals;

if (!input || !target) stop(usage);
if (!existsSync(input)) stop(`Can't find the recording: ${input}`);
const out = target.endsWith(".mp4")
  ? resolve(target)
  : /^[a-z0-9]+(?:-[a-z0-9]+)*-(?:light|dark)$/.test(target)
    ? fileURLToPath(new URL(`../public/projects/${target}.mp4`, import.meta.url))
    : stop(`The name should look like flexitout-dark or openchat-light.\n${usage}`);
const from = values.from === undefined ? 0 : Number(values.from);
const to = values.to === undefined ? undefined : Number(values.to);
const crf = Number(values.crf);
if (!(from >= 0)) stop("--from should be a number of seconds, 0 or more.");
if (to !== undefined && !(to > from)) stop("--to should be a number of seconds after --from.");
if (!(Number.isInteger(crf) && crf >= 18 && crf <= 32)) stop("--crf should be a whole number from 18 (sharper, bigger) to 32 (softer, smaller).");

function run(bin, args) {
  const r = spawnSync(bin, args, { encoding: "utf8" });
  if (r.error?.code === "ENOENT") throw new Error(`${bin} wasn't found. Install it with: winget install Gyan.FFmpeg (then open a new terminal)`);
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${bin} failed:\n${r.stderr.trim().split("\n").slice(-6).join("\n")}`);
  return r.stdout.trim();
}
const duration = (file) => Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]));

const work = mkdtempSync(join(tmpdir(), "clip-"));
try {
  // 1. Trim, then fill a 1440×900 frame at 30 fps (nearly lossless, so step 2 starts clean).
  const raw = join(work, "raw.mp4");
  const trim = [...(from ? ["-ss", String(from)] : []), ...(to !== undefined ? ["-t", String(to - from)] : [])];
  run("ffmpeg", [
    "-y", "-loglevel", "error", ...trim, "-i", input, "-an",
    "-vf", "fps=30,scale=1440:900:force_original_aspect_ratio=increase:flags=lanczos,crop=1440:900:(iw-1440)/2:0,setsar=1,format=yuv420p",
    "-c:v", "libx264", "-preset", "medium", "-crf", "12", raw,
  ]);
  const length = duration(raw);
  if (!(length >= 3)) throw new Error(`That leaves ${length.toFixed(1)} s of video; a clip needs at least 3 seconds.`);

  // 2. Fade the last FADE seconds into the first, so the end flows straight back into the start.
  run("ffmpeg", [
    "-y", "-loglevel", "error", "-i", raw,
    "-filter_complex",
    `[0]split[a][b];[a]trim=start=${FADE},setpts=PTS-STARTPTS[body];[b]trim=end=${FADE},setpts=PTS-STARTPTS[head];` +
      `[body][head]xfade=transition=fade:duration=${FADE}:offset=${(length - 2 * FADE).toFixed(3)},format=yuv420p[v]`,
    "-map", "[v]", "-c:v", "libx264", "-preset", "veryslow", "-crf", String(crf), "-profile:v", "high",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out,
  ]);

  const kb = statSync(out).size / 1024;
  console.log(`${relative(process.cwd(), out)}: ${duration(out).toFixed(1)} s, ${kb.toFixed(0)} KB`);
  if (kb > 1500) console.log("That's heavy for a silent loop; try a shorter cut or --crf 27.");
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true });
}
