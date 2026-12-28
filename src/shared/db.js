import { createClient } from "@supabase/supabase-js";
import { rankFlagQuizScores } from "./flagQuizRanks.js";
import {
  flagQuizRow,
  isMissingTimedColumn,
  quizMode,
  rowsForBoard,
  withoutTimedColumn,
} from "./flagQuizBoards.js";

const OFFLINE = { ok: false, error: "database not configured", rows: [] };

function cleanName(name, max) {
  return (name || "a guy").trim().slice(0, max) || "a guy";
}

const RUN_GAMES = new Set([
  "roof",
  "roof-short",
  "kerf",
  "kerf-slow",
  "kerf-glide",
  "kerf-flip",
  "kerf-narrow",
  "kerf-random",
]);

// boards saved before the rename still use the cave ids
const LEGACY_RUN_GAMES = {
  kerf: "cave",
  "kerf-slow": "cave-slow",
  "kerf-glide": "cave-glide",
  "kerf-flip": "cave-flip",
  "kerf-narrow": "cave-narrow",
  "kerf-random": "cave-random",
};

function runGame(game) {
  return RUN_GAMES.has(game) ? game : "kerf";
}

function runGames(game) {
  const current = runGame(game);
  const older = LEGACY_RUN_GAMES[current];
  return older ? [current, older] : [current];
}

function stripClientId(row) {
  const { client_id: _unused, ...rest } = row;
  return rest;
}

function isMissingClientIdColumn(error) {
  return /client_id|column|schema cache/i.test(String(error?.message || error || ""));
}

function weekStartIso() {
  // weeks start on monday, utc
  const weekStart = new Date();
  const day = weekStart.getUTCDay();
  weekStart.setUTCDate(weekStart.getUTCDate() - (day === 0 ? 6 : day - 1));
  weekStart.setUTCHours(0, 0, 0, 0);
  return weekStart.toISOString();
}

// lane runner and flag quiz scores. without a real supabase url in the config
// everything here just answers "database not configured" and the games still run
export function createDb() {
  const db = {
    client: null,

    init() {
      const config = window.GAME_CONFIG;
      if (!config?.supabaseUrl || !config?.supabaseAnonKey) return false;
      if (config.supabaseUrl.includes("YOUR-PROJECT") || config.supabaseAnonKey.includes("YOUR_")) {
        return false;
      }
      try {
        this.client = createClient(config.supabaseUrl, config.supabaseAnonKey);
        return true;
      } catch (error) {
        console.warn("supabase init failed:", error);
        return false;
      }
    },

    ready() {
      return Boolean(this.client);
    },

    async submitScore(score) {
      if (!this.ready()) return OFFLINE;
      const { error } = await this.client.from("scores").insert({
        name: cleanName(score.name, 16),
        score: Math.max(0, Math.floor(score.score)),
        distance: Math.max(0, Math.floor(score.distance)),
        overtakes: Math.max(0, Math.floor(score.overtakes)),
        best_speed: Math.max(0, Math.floor(score.bestSpeed)),
        mode: score.mode === "bomb" ? "bomb" : "normal",
      });
      return error ? { ok: false, error: error.message } : { ok: true };
    },

    async getScores(period = "global") {
      if (!this.ready()) return OFFLINE;

      let query = this.client
        .from("scores")
        .select("name,score,distance,overtakes,best_speed,mode,created_at")
        .order("score", { ascending: false })
        .limit(50);

      if (period === "weekly") {
        query = query.gte("created_at", weekStartIso());
      }

      const { data, error } = await query;
      return error ? { ok: false, error: error.message, rows: [] } : { ok: true, rows: data || [] };
    },

    async submitFlagQuizScore(score, total) {
      if (!this.ready()) return OFFLINE;

      const row = flagQuizRow(score, total);
      const insert = (payload) =>
        this.client
          .from("flag_quiz_scores")
          .insert(payload)
          .select("id,name,score,total,percentage,timed,created_at")
          .single();

      const first = await insert(row);
      if (!first.error) return { ok: true, row: first.data };

      // a database that has not run the timed migration yet still takes the run,
      // it just lands on the untimed board
      if (isMissingTimedColumn(first.error)) {
        const retry = await insert(withoutTimedColumn(row));
        if (!retry.error) return { ok: true, row: retry.data };
        return { ok: false, error: retry.error.message };
      }
      return { ok: false, error: first.error.message };
    },

    async getFlagQuizLeaderboard(limit = 50, mode = "countries", timed = false) {
      if (!this.ready()) return OFFLINE;

      const safeMode = quizMode(mode);
      const safeTimed = timed === true;
      const cap = Math.max(1, Math.min(50, Math.floor(limit) || 50));

      const rpc = await this.client.rpc("flag_quiz_best_timed", {
        p_mode: safeMode,
        p_limit: cap,
        p_timed: safeTimed,
      });
      if (!rpc.error && Array.isArray(rpc.data)) return { ok: true, rows: rpc.data };

      // a database that only has the older single-board function: timed runs
      // still get their own board below, untimed runs can use the old function
      if (!safeTimed) {
        const older = await this.client.rpc("flag_quiz_best", {
          p_mode: safeMode,
          p_limit: cap,
        });
        if (!older.error && Array.isArray(older.data)) return { ok: true, rows: older.data };
      }

      // older databases don't have the timed-aware function yet, so sort the
      // latest rows here instead
      let query = this.client
        .from("flag_quiz_scores")
        .select("id,name,score,total,percentage,timed,created_at")
        .eq("mode", safeMode)
        .order("score", { ascending: false })
        .order("percentage", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(1000);
      if (safeTimed) query = query.eq("timed", true);
      else query = query.or("timed.is.null,timed.eq.false");

      const { data, error } = await query;
      if (error) {
        // a database without the timed column at all only has the untimed board
        if (safeTimed) return { ok: true, rows: [] };
        const fallback = await this.client
          .from("flag_quiz_scores")
          .select("id,name,score,total,percentage,created_at")
          .eq("mode", safeMode)
          .order("score", { ascending: false })
          .order("percentage", { ascending: false })
          .order("created_at", { ascending: true })
          .limit(1000);
        if (fallback.error) return { ok: false, error: error.message, rows: [] };
        return { ok: true, rows: rankFlagQuizScores(fallback.data || [], cap) };
      }
      return { ok: true, rows: rankFlagQuizScores(rowsForBoard(data, safeTimed), cap) };
    },

    // clientId makes a resend safe: the row carries the id of the queued entry,
    // and a unique index on run_scores.client_id turns the second insert into
    // a duplicate-key error, which scoreSync reads as "already saved"
    async submitRunScore(score) {
      if (!this.ready()) return OFFLINE;
      const clientId = String(score.clientId ?? "").trim().slice(0, 40);
      const row = {
        game: runGame(score.game),
        name: cleanName(score.name, 16),
        score: Math.max(0, Math.floor(score.score)),
        distance: Math.max(0, Math.floor(score.distance)),
      };
      if (clientId) row.client_id = clientId;

      const insert = (game, withClientId) =>
        this.client
          .from("run_scores")
          .insert(withClientId ? { ...row, game } : stripClientId({ ...row, game }));

      let first = await insert(row.game, Boolean(clientId));
      if (!first.error) return { ok: true };

      // a database that has not run the client_id migration yet still takes the
      // run; it just cannot recognise a resend, so it lands on the old path
      if (clientId && isMissingClientIdColumn(first.error)) {
        first = await insert(row.game, false);
        if (!first.error) return { ok: true };
      }

      // the live check still only allows the old cave ids until the sql rename is run
      const older = LEGACY_RUN_GAMES[row.game];
      if (older && /check constraint|row-level security/i.test(first.error.message || "")) {
        const retry = await insert(older, Boolean(clientId) && !isMissingClientIdColumn(first.error));
        if (!retry.error) return { ok: true };
        return { ok: false, error: retry.error.message, code: retry.error.code };
      }
      return { ok: false, error: first.error.message, code: first.error.code };
    },

    async getRunScores(game, period = "global") {
      if (!this.ready()) return OFFLINE;

      let query = this.client
        .from("run_scores")
        .select("id,name,score,distance,created_at")
        .in("game", runGames(game))
        .order("score", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(50);

      if (period === "weekly") query = query.gte("created_at", weekStartIso());

      const { data, error } = await query;
      return error ? { ok: false, error: error.message, rows: [] } : { ok: true, rows: data || [] };
    },

    async submitOnionScore(score) {
      if (!this.ready()) return OFFLINE;
      const board = score.board === "mistake" ? "mistake" : "onion";
      const mistakes = Math.max(0, Math.min(999, Math.floor(Number(score.mistakes) || 0)));
      if ((board === "onion" && mistakes !== 0) || (board === "mistake" && mistakes < 1)) {
        return { ok: false, error: "wrong board" };
      }

      const { data, error } = await this.client
        .from("onion_scores")
        .insert({
          name: cleanName(score.name, 30),
          wpm: Math.max(0, Math.min(400, Math.floor(Number(score.wpm) || 0))),
          onions: Math.max(0, Math.min(200, Math.floor(Number(score.onions) || 0))),
          mistakes,
          board,
        })
        .select("id,name,wpm,onions,mistakes,board,created_at")
        .single();

      return error ? { ok: false, error: error.message } : { ok: true, row: data };
    },

    async getOnionScores(board) {
      if (!this.ready()) return OFFLINE;
      const which = board === "mistake" ? "mistake" : "onion";
      const { data, error } = await this.client
        .from("onion_scores")
        .select("id,name,wpm,onions,mistakes,board,created_at")
        .eq("board", which)
        .order("wpm", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(1000);

      return error ? { ok: false, error: error.message, rows: [] } : { ok: true, rows: data || [] };
    },

    async onionCounts(board, wpm) {
      if (!this.ready()) return OFFLINE;
      const which = board === "mistake" ? "mistake" : "onion";
      const safeWpm = Math.max(0, Math.min(400, Math.floor(Number(wpm) || 0)));
      const count = (filter) => {
        let query = this.client
          .from("onion_scores")
          .select("id", { count: "exact", head: true })
          .eq("board", which);
        if (filter) query = filter(query);
        return query;
      };

      const [total, better, worse] = await Promise.all([
        count(),
        count((query) => query.gt("wpm", safeWpm)),
        count((query) => query.lt("wpm", safeWpm)),
      ]);
      const error = total.error || better.error || worse.error;
      if (error) return { ok: false, error: error.message };
      return {
        ok: true,
        total: total.count || 0,
        better: better.count || 0,
        worse: worse.count || 0,
      };
    },
  };

  db.init();
  window.db = db;
  return db;
}
