// Signup page: checks the form and creates an account.

const signupForm = document.getElementById("signup-form");
const signupButton = signupForm.querySelector("[type=submit]");
const passwordField = document.getElementById("password");
const confirmField = document.getElementById("confirm-password");

// Passwords are checked exactly as typed, including any spaces at the ends.
function checkPassword() {
  const password = passwordField.value;
  if (password.length < 8) return "Use at least 8 characters";
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "Use at least one letter and one number";
  return "";
}

const checkSignupForm = setUpValidation({
  "full-name": (text) => checkName(text, "Enter your full name, using letters only"),
  email: checkEmail,
  password: checkPassword,
  "confirm-password": () => {
    if (!confirmField.value) return "Enter your password again";
    return confirmField.value === passwordField.value ? "" : "The passwords don't match";
  }
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFormError("");
  if (!checkSignupForm()) return;

  setBusy(signupButton, true);
  const { data, error } = await supabaseClient.auth.signUp({
    email: document.getElementById("email").value.trim(),
    password: passwordField.value,
    options: { data: { full_name: document.getElementById("full-name").value.trim() } }
  });

  if (error) {
    showFormError(describeAuthError(error));
    setBusy(signupButton, false);
    return;
  }
  if (data.session) {
    location.replace(pageAfterLogin);
    return;
  }

  // There is no session yet if Supabase is set to confirm email addresses first.
  signupForm.hidden = true;
  const sent = document.getElementById("confirm-email");
  sent.hidden = false;
  sent.focus();
});

if (cameFromCheckout) {
  document.getElementById("switch-link").href += "?next=checkout";
}

getUser().then((user) => {
  if (user) location.replace(pageAfterLogin);
});
