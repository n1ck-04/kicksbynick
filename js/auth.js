// Shared account code: connects to Supabase Auth, which checks passwords and keeps users logged in.
// js/supabase.js is Supabase's official library. It provides "supabase" used below.

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Returns the logged-in user, or null.
async function getUser() {
  const { data } = await supabaseClient.auth.getSession();
  return data.session ? data.session.user : null;
}

function getUserName(user) {
  return user.user_metadata.full_name || "";
}

// Where to go after logging in. Only these two pages are allowed,
// so a link can't use the login page to send someone to another website.
const cameFromCheckout = new URLSearchParams(location.search).get("next") === "checkout";
const pageAfterLogin = cameFromCheckout ? "checkout.html" : "account.html";

// Turns an error from Supabase into a message that helps the visitor.
function describeAuthError(error) {
  const messages = {
    // Doesn't say which one is wrong, so nobody can use this to find out who has an account.
    invalid_credentials: "The email or password is wrong. Check both and try again.",
    email_not_confirmed: "Confirm your email address first, using the link we sent you.",
    email_address_invalid: "We can't use that email address. Check it, or try a different one.",
    user_already_exists: "An account with this email already exists. Log in instead.",
    email_exists: "An account with this email already exists. Log in instead.",
    weak_password: "That password is too easy to guess. Choose a longer one.",
    over_request_rate_limit: "Too many attempts. Wait a few minutes and try again."
  };
  console.error(error);
  return messages[error.code] || "Something went wrong. Check your connection and try again.";
}
