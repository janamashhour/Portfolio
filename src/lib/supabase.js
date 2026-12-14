// src/lib/supabase.js
// ---------------------------------------------------------------------------
// TALKING TO YOUR SUPABASE DATABASE ("Jana's Library" project).
//
// We use plain fetch() on purpose: no extra package to install.
//
// Is it safe to have the key in this file? Yes. This is the PUBLISHABLE key, which
// Supabase designs to be visible in the browser. What visitors can do is decided
// by the row-level security rules inside Supabase (visitors can read published
// projects and send a contact message, nothing else). NEVER put the secret /
// service_role key in the website code.
// ---------------------------------------------------------------------------

const SUPABASE_URL = 'https://bbuuqzkeaqlsjzpnxcco.supabase.co';
const SUPABASE_KEY = 'sb_publishable_o_puyvNINFAFJpYqb2pBQA_hgFEjK72';

// Every request to Supabase carries these two headers.
const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json',
};

// Read rows. Example: select('projects', 'title,summary&status=eq.published')
export async function select(table, query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, { headers });
  if (!res.ok) throw new Error(`Supabase ${table}: ${res.status}`);
  return res.json();
}

// Save a message from the contact form. (Visitors are only allowed to ADD
// messages, never read them. Only you can read them once logged in as admin.)
export async function sendMessage({ name, email, subject, body }) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/contact_messages`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ sender_name: name, sender_email: email, subject, body }),
  });
  if (!res.ok) throw new Error(`Could not send message: ${res.status}`);
}
