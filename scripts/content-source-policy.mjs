import path from "node:path";

const transientNames = new Set(["desktop.ini", "thumbs.db", ".ds_store"]);

export function isTransientContentPath(filePath) {
  const name = path.basename(filePath).toLowerCase();
  return transientNames.has(name) || name.startsWith("~$");
}

