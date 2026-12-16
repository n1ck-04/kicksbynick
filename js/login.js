// Login page: checks the form and logs the user in.

const loginForm = document.getElementById("login-form");
const loginButton = loginForm.querySelector("[type=submit]");

const checkLoginForm = setUpValidation({
  email: checkEmail,
  password: (text) => (text ? "" : "Enter your password")
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFormError("");
  if (!checkLoginForm()) return;

  setBusy(loginButton, true);
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value
  });

  if (error) {
    showFormError(describeAuthError(error));
    setBusy(loginButton, false);
    return;
  }
  location.replace(pageAfterLogin);
});

// Keep the way back to checkout if the visitor creates an account instead.
if (cameFromCheckout) {
  document.getElementById("switch-link").href += "?next=checkout";
}

// Someone who is already logged in goes straight to their account.
getUser().then((user) => {
  if (user) location.replace(pageAfterLogin);
});
