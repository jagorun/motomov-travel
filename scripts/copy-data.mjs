import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const dest = resolve("dist/data");
const src = resolve("data");
if (!existsSync("dist")) process.exit(0);
cpSync(src, dest, { recursive: true });
console.log("copied data/ → dist/data/");
