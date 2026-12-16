// Shared form code: the rules used on more than one page, and how messages are shown and cleared.

// Each rule returns a message if the value is wrong, or an empty string if it is fine.
function checkName(text, message) {
  return /^[\p{L}\p{M}][\p{L}\p{M} .'’-]+$/u.test(text) ? "" : message;
}

function checkEmail(text) {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(text) ? "" : "Enter an email address, such as name@example.com";
}

// Shows a message under a field, or clears it if the message is empty.
function showFieldError(field, message) {
  const error = document.getElementById(`${field.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
}

// Connects a set of rules to the page. "rules" has one function per field, using the field's ID.
// Returns a function that checks every field and is true if the whole form is fine.
function setUpValidation(rules) {
  const fields = Object.keys(rules).map((id) => document.getElementById(id));

  function checkField(field) {
    const message = rules[field.id](field.value.trim());
    showFieldError(field, message);
    return !message;
  }

  fields.forEach((field) => {
    // Check a field when the visitor leaves it, but don't complain about one they haven't filled in yet.
    // If they are pressing the submit button, the whole form is about to be checked anyway.
    field.addEventListener("blur", (event) => {
      const isSubmitting = event.relatedTarget && event.relatedTarget.type === "submit";
      if (field.value.trim() && !isSubmitting) checkField(field);
    });
    // Once a field has a message, check it on every change so the message goes as soon as it is fixed.
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") checkField(field);
    });
  });

  return function checkForm() {
    // Check every field, so all the messages show at once.
    const wrongFields = fields.filter((field) => !checkField(field));
    if (wrongFields.length > 0) wrongFields[0].focus();
    return wrongFields.length === 0;
  };
}

// Shows a message about the whole form, such as a wrong password or a lost connection.
function showFormError(message) {
  const error = document.getElementById("form-error");
  error.textContent = message;
  error.hidden = !message;
}

// Stops a form being sent twice while the visitor waits for an answer.
function setBusy(button, isBusy) {
  button.disabled = isBusy;
}
