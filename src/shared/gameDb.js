import { GAME_CONFIG } from "./config.js";
import { createDb } from "./db.js";

export function ensureGameDb() {
  if (!window.GAME_CONFIG) {
    window.GAME_CONFIG = GAME_CONFIG;
  }

  if (!window.db) {
    createDb();
  }

  return window.db;
}
