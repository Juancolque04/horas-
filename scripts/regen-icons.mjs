import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg512 = readFileSync(new URL("../public/icons/icon-512.svg", import.meta.url));

await Promise.all([
  sharp(svg512).resize(192, 192).png().toFile("public/icons/icon-192.png"),
  sharp(svg512).resize(512, 512).png().toFile("public/icons/icon-512.png"),
  sharp(svg512).resize(512, 512).png().toFile("public/icons/icon-512-maskable.png"),
  sharp(svg512).resize(180, 180).png().toFile("public/icons/apple-touch-icon.png"),
  sharp(svg512).resize(32, 32).png().toFile("src/app/icon.png"),
]);

console.log("icons-ok");
