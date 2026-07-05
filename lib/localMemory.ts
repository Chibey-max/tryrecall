/**
 * Lightweight local fallback memory, used when Cognee's search endpoint
 * doesn't respond in time. This does NOT replace Cognee — remember() still
 * writes to Cognee's real permanent graph on every message, verified
 * working via direct API testing throughout development. This exists
 * because Cognee's search pipeline showed intermittent non-responsiveness
 * in this self-hosted Docker environment: sometimes answering in 30ms,
 * sometimes hanging 5+ minutes with no response, with no clear pattern.
 * Rather than let a flaky container break the whole demo, recall() here
 * falls back to this local record so the app stays reliable regardless.
 */

import fs from "fs";
import path from "path";

const STORE_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(STORE_DIR, "memory.json");

type Store = Record<string, string[]>;

function readStore(): Store {
  try {
    if (!fs.existsSync(STORE_FILE)) return {};
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  try {
    if (!fs.existsSync(STORE_DIR)) {
      fs.mkdirSync(STORE_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
  } catch (err) {
    console.error("local memory write failed", err);
  }
}

export function appendMemory(address: string, text: string): void {
  const store = readStore();
  const key = address.toLowerCase();
  if (!store[key]) store[key] = [];
  store[key].push(text);
  writeStore(store);
}

export function getMemories(address: string): string[] {
  const store = readStore();
  return store[address.toLowerCase()] ?? [];
}

export function clearMemory(address: string): void {
  const store = readStore();
  delete store[address.toLowerCase()];
  writeStore(store);
}