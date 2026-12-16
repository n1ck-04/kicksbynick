// Checkout page: shows the order, checks the shipping and payment details, and confirms the order.
// The payment is simulated. Card details are only checked on this page. They are never sent or saved.

const pageTitle = document.getElementById("page-title");
const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const statusLink = document.getElementById("status-link");
const form = document.getElementById("checkout-form");
const confirmation = document.getElementById("confirmation");

let products = new Map(); // product details from the API, by ID
let order = []; // the cart items shown in the order summary
let orderPlaced = false;

/* ---------- Validation rules ---------- */

const onlyDigits = (text) => text.replace(/\D/g, "");

function isName(text) {
  return /^[\p{L}\p{M}][\p{L}\p{M} .'’-]+$/u.test(text);
}

// The Luhn check: a sum that real card numbers always pass, so it catches typing mistakes.
function passesLuhnCheck(number) {
  let sum = 0;
  [...number].reverse().forEach((character, index) => {
    let digit = Number(character);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  });
  return sum % 10 === 0;
}

function checkCardNumber(text) {
  const number = text.replace(/[\s-]/g, "");
  if (!/^\d{16}$/.test(number)) return "Enter a 16-digit card number";
  if (/^0+$/.test(number) || !passesLuhnCheck(number)) return "Check the card number. It isn't valid";
  return "";
}

// A card works until the end of its expiry month.
function checkExpiry(text) {
  const match = text.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return "Enter the date as MM/YY, such as 08/29";
  const firstDayAfterExpiry = new Date(2000 + Number(match[2]), Number(match[1]), 1);
  return firstDayAfterExpiry > new Date() ? "" : "This card has expired";
}

// Each rule returns a message if the value is wrong, or an empty string if it is fine.
const rules = {
  "full-name": (text) => (isName(text) ? "" : "Enter your full name, using letters only"),
  email: (text) => (/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(text) ? "" : "Enter an email address, such as name@example.com"),
  phone: (text) =>
    /^(\+?91|0)?[6-9]\d{9}$/.test(text.replace(/[\s()-]/g, "")) ? "" : "Enter a 10-digit Indian mobile number",
  address: (text) => (text.length >= 8 ? "" : "Enter your house number, street and area"),
  city: (text) => (isName(text) ? "" : "Enter your city"),
  state: (text) => (text ? "" : "Select your state"),
  pin: (text) => (/^[1-9]\d{2} ?\d{3}$/.test(text) ? "" : "Enter a 6-digit PIN code"),
  "card-name": (text) => (isName(text) ? "" : "Enter the name shown on the card"),
  "card-number": checkCardNumber,
  expiry: checkExpiry,
  cvv: (text) => (/^\d{3}$/.test(text) ? "" : "Enter the 3-digit CVV")
};

const fields = Object.keys(rules).map((id) => document.getElementById(id));
const valueOf = (id) => document.getElementById(id).value.trim();

// Checks one field, shows or clears its message, and returns true if the field is fine.
function checkField(field) {
  const message = rules[field.id](field.value.trim());
  const error = document.getElementById(`${field.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  field.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

fields.forEach((field) => {
  // Check a field when the visitor leaves it, but don't complain about one they haven't filled in yet.
  field.addEventListener("blur", () => {
    if (field.value.trim()) checkField(field);
  });
  // Once a field has a message, check it on every change so the message goes as soon as it is fixed.
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") checkField(field);
  });
});

/* ---------- Typing help ---------- */

const formatCardNumber = (text) => onlyDigits(text).replace(/(\d{4})(?=\d)/g, "$1 ");

// Turns 0829 into 08/29, and 8/29 into 08/29.
function formatExpiry(text) {
  const digits = onlyDigits(text.replace(/^(\d)\//, "0$1/"));
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}` : digits;
}

function formatWhileTyping(id, format) {
  document.getElementById(id).addEventListener("input", ({ target }) => {
    // Leave the text alone while the visitor edits the middle of it, so the cursor doesn't jump.
    if (target.selectionStart === target.value.length) {
      target.value = format(target.value);
    }
  }, { capture: true }); // runs before the check above
}

formatWhileTyping("card-number", formatCardNumber);
formatWhileTyping("expiry", formatExpiry);

/* ---------- Order summary ---------- */

function createOrderLines() {
  return order.map((item) => {
    const product = products.get(item.id);
    const line = document.createElement("div");
    line.append(
      createText("dt", "", `${product.name}, UK ${item.size} × ${item.quantity}`),
      createText("dd", "", rupees.format(product.price * item.quantity))
    );
    return line;
  });
}

function showStatus(text, { retry = false, link = false } = {}) {
  statusText.textContent = text;
  statusButton.hidden = !retry;
  statusLink.hidden = !link;
  statusBox.hidden = false;
  form.hidden = true;
}

async function loadOrder() {
  if (orderPlaced) return; // keep showing the confirmation

  try {
    const found = await fetchCartProducts();
    if (orderPlaced) return;
    products = found;
    order = getCart();
    if (order.length === 0) {
      showStatus("Your cart is empty. Add a sneaker before you check out.", { link: true });
      return;
    }
    const total = rupees.format(getCartTotal(order, products));
    document.getElementById("order-items").replaceChildren(...createOrderLines());
    document.getElementById("subtotal").textContent = total;
    document.getElementById("total").textContent = total; // shipping is free
    statusBox.hidden = true;
    form.hidden = false;
  } catch (error) {
    console.error(error);
    showStatus("We couldn't load your order. Check your connection and try again.", { retry: true });
  }
}

/* ---------- Placing the order ---------- */

function createOrderNumber() {
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  return `KBN-${String(random % 1000000).padStart(6, "0")}`;
}

function showConfirmation() {
  pageTitle.textContent = "Order placed";
  document.title = "Order placed | KicksbyNick";
  document.getElementById("confirmation-text").textContent =
    `Thank you, ${valueOf("full-name")}. Your order is for delivery to ` +
    `${valueOf("address")}, ${valueOf("city")}, ${valueOf("state")} ${valueOf("pin")}.`;
  document.getElementById("order-title").textContent = `Order ${createOrderNumber()}`;
  document.getElementById("confirmation-items").replaceChildren(...createOrderLines());
  document.getElementById("confirmation-total").textContent = rupees.format(getCartTotal(order, products));

  document.getElementById("back-link").hidden = true;
  form.hidden = true;
  confirmation.hidden = false;
  window.scrollTo(0, 0);
  pageTitle.focus(); // screen readers then read the new title
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  // Check every field, so all the messages show at once.
  const wrongFields = fields.filter((field) => !checkField(field));
  if (wrongFields.length > 0) {
    wrongFields[0].focus();
    return;
  }

  orderPlaced = true;
  showConfirmation();
  saveCart([]);
  form.reset(); // clears the card details from the page
});

statusButton.addEventListener("click", () => {
  showStatus("Loading your order…");
  loadOrder();
});

// Update the order if the cart changes in another tab, or when the visitor comes back to this page.
// What they have typed stays in the form.
window.addEventListener("storage", loadOrder);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) loadOrder();
});

loadOrder();
