/* The Reports — backend configuration (single source of truth).
   The publishable key is public by design: it ships in the browser and
   only identifies the project. Row Level Security in Supabase protects
   the data — the public can read published stories, and only the editor
   account below can read or change drafts. NEVER put the secret /
   service-role key in this file or anywhere in the front end. */
window.TheReportsConfig = {
  SUPABASE_URL: "https://nkmyiszaxslfbiomquic.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_qFomC65d3orSqw38NN9KLw_c_-umWAQ",
  EDITOR_EMAILS: ["shrushtiacharya@gmail.com", "h4rsvardhan@gmail.com"]
};
