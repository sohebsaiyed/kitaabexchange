#!/usr/bin/env node
/**
 * Build step for hosts that expect one (Render, Railway, ...).
 *
 * The React app is already compiled into client/dist and committed, because the
 * hosting box has no build tools for it and the owner keeps the source on his
 * laptop. So "build" means: make sure the compiled site and the server entry
 * point are actually present, and fail loudly if a folder went missing during
 * upload. A missing client/dist is the number one cause of a blank page.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checks = [
  { file: "client/dist/index.html", hint: "the compiled React site is missing" },
  { file: "server/src/index.js", hint: "the server entry point is missing" },
  { file: "uploads/notes", dir: true, hint: "the notes folder is missing" }
];

let failed = false;
for (const check of checks) {
  const target = path.join(root, check.file);
  const exists = check.dir ? fs.existsSync(target) && fs.statSync(target).isDirectory() : fs.existsSync(target);
  if (exists) {
    console.log(`ok   ${check.file}`);
  } else {
    failed = true;
    console.error(`MISSING ${check.file} - ${check.hint}`);
  }
}

if (failed) {
  console.error("\nUpload the whole project folder, keeping the client/, server/ and uploads/ folders.");
  process.exit(1);
}

const assets = path.join(root, "client", "dist", "assets");
const assetCount = fs.existsSync(assets) ? fs.readdirSync(assets).length : 0;
console.log(`\nBuild ready: client/dist with ${assetCount} asset file(s).`);
