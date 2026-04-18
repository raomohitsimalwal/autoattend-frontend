const https = require("https");
const fs = require("fs");
const path = require("path");

const BASE = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights";
const DEST = path.join(__dirname, "..", "public", "models");

const FILES = [
  "tiny_face_detector_model-weights_manifest.json",
  "tiny_face_detector_model-shard1",
  "face_landmark_68_tiny_model-weights_manifest.json",
  "face_landmark_68_tiny_model-shard1",
  "face_recognition_model-weights_manifest.json",
  "face_recognition_model-shard1",
  "face_recognition_model-shard2",
];

if (!fs.existsSync(DEST)) fs.mkdirSync(DEST, { recursive: true });

function download(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) { resolve("cached"); return; }
    const file = fs.createWriteStream(dest);
    const req = https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        download(res.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        file.close();
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        reject(new Error("HTTP " + res.statusCode));
        return;
      }
      res.pipe(file);
      file.on("finish", () => { file.close(); resolve("ok"); });
      file.on("error", reject);
    });
    req.on("error", (err) => {
      file.close();
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      reject(err);
    });
  });
}

(async () => {
  console.log("\nDownloading face-api.js model weights...");
  let done = 0;
  for (const f of FILES) {
    try {
      const status = await download(BASE + "/" + f, path.join(DEST, f));
      console.log("  " + (status === "cached" ? "[cached]" : "[done]  ") + " " + f);
      done++;
    } catch (e) {
      console.error("  [error]  " + f + ": " + e.message);
    }
  }
  console.log("  Models ready (" + done + "/" + FILES.length + ")\n");
})();
