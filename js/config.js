// Supabase Configuration

const SUPABASE_URL = "https://piidkbfhcpcyvmjepgab.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_FLo9BNwMkT47nDVGN8yhLA_Xvo45YQA";

// Create Supabase Client

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

console.log("Supabase Connected Successfully");