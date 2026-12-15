// shared by every leaderboard: lane runner, flag quiz, kerf/roof, onion.
// only the public anon key belongs here — never a service-role key.
export const GAME_CONFIG = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
};
