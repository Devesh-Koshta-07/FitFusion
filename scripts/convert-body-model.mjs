import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { MeshStandardMaterial } from "three";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const sourcePath = path.join(rootDir, "client", "public", "models", "body", "body.obj");
const outputPath = path.join(rootDir, "client", "public", "models", "body", "body.glb");

class NodeFileReader {
  constructor() {
    this.result = null;
    this.onloadend = null;
  }

  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }

  async readAsDataURL(blob) {
    const buffer = Buffer.from(await blob.arrayBuffer());
    this.result = `data:${blob.type || "application/octet-stream"};base64,${buffer.toString("base64")}`;
    this.onloadend?.();
  }
}

globalThis.FileReader = NodeFileReader;

const objText = await fs.readFile(sourcePath, "utf8");
const object = new OBJLoader().parse(objText);
const material = new MeshStandardMaterial({
  color: "#d7d0c2",
  roughness: 0.44,
  metalness: 0.05,
});

object.traverse((child) => {
  if (!child.isMesh) {
    return;
  }

  child.material = material;
});

const exporter = new GLTFExporter();

const arrayBuffer = await new Promise((resolve, reject) => {
  exporter.parse(
    object,
    (result) => resolve(result),
    (error) => reject(error),
    { binary: true },
  );
});

const buffer = Buffer.from(arrayBuffer);
await fs.writeFile(outputPath, buffer);
material.dispose();

const [objStats, glbStats] = await Promise.all([fs.stat(sourcePath), fs.stat(outputPath)]);

console.log(
  JSON.stringify(
    {
      source: path.relative(rootDir, sourcePath),
      output: path.relative(rootDir, outputPath),
      objBytes: objStats.size,
      glbBytes: glbStats.size,
      savingsBytes: objStats.size - glbStats.size,
    },
    null,
    2,
  ),
);
