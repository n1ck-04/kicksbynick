// Checkout page: shows the order, checks the shipping and payment details, and confirms the order.
// Orders from logged-in users are saved to their account.
// The payment is simulated. Card details are only checked on this page. They are never sent or saved.

const pageTitle = document.getElementById("page-title");
const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const statusLink = document.getElementById("status-link");
const form = document.getElementById("checkout-form");
const placeOrderButton = form.querySelector("[type=submit]");
const confirmation = document.getElementById("confirmation");

let products = new Map(); // product details from the API, by ID
let order = []; // the cart items shown in the order summary
let orderPlaced = false;
let user = null; // the logged-in user, if there is one

/* ---------- Validation rules ---------- */

const onlyDigits = (text) => text.replace(/\D/g, "");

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

const checkForm = setUpValidation({
  "full-name": (text) => checkName(text, "Enter your full name, using letters only"),
  email: checkEmail,
  phone: (text) =>
    /^(\+?91|0)?[6-9]\d{9}$/.test(text.replace(/[\s()-]/g, "")) ? "" : "Enter a 10-digit Indian mobile number",
  address: (text) => (text.length >= 8 ? "" : "Enter your house number, street and area"),
  city: (text) => checkName(text, "Enter your city"),
  state: (text) => (text ? "" : "Select your state"),
  pin: (text) => (/^[1-9]\d{2} ?\d{3}$/.test(text) ? "" : "Enter a 6-digit PIN code"),
  "card-name": (text) => checkName(text, "Enter the name shown on the card"),
  "card-number": checkCardNumber,
  expiry: checkExpiry,
  cvv: (text) => (/^\d{3}$/.test(text) ? "" : "Enter the 3-digit CVV")
});

const valueOf = (id) => document.getElementById(id).value.trim();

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

/* ---------- Logged-in users ---------- */

// Fills in the name and email of a logged-in user, and says whether the order will be saved.
async function loadUser() {
  user = await getUser();
  document.getElementById("guest-note").hidden = Boolean(user);
  document.getElementById("user-note").hidden = !user;
  if (!user) return;

  document.getElementById("user-note-email").textContent = user.email;
  const nameField = document.getElementById("full-name");
  const emailField = document.getElementById("email");
  nameField.value = nameField.value || getUserName(user);
  emailField.value = emailField.value || user.email;
}

/* ---------- Placing the order ---------- */

// Saves the order to the user's account and returns its number. The database works out the total
// from its own prices. It refuses the order if that isn't the total the visitor saw.
async function saveOrder() {
  const { data, error } = await supabaseClient.rpc("place_order", {
    items: order.map(({ id, size, quantity }) => ({ id, size, quantity })),
    expected_total: getCartTotal(order, products)
  });
  if (error) throw error;
  return data;
}

// Orders placed without an account aren't saved, so they only need a random number.
function createGuestOrderNumber() {
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  return `G${String(random % 1000000).padStart(6, "0")}`;
}

function describeOrderError(error) {
  const messages = {
    total_changed: "A price has changed. Check the new total, then place your order again.",
    item_unavailable: "Something in your cart is no longer available in that size. Go back to your cart and remove it."
  };
  console.error(error);
  if (error.code === "42501") return "You have been logged out. Log in again, or reload the page to order without an account.";
  return messages[error.message] || "We couldn't place your order. Check your connection and try again.";
}

function showConfirmation(orderNumber) {
  pageTitle.textContent = "Order placed";
  document.title = "Order placed | KicksbyNick";
  document.getElementById("confirmation-text").textContent =
    `Thank you, ${valueOf("full-name")}. Your order is for delivery to ` +
    `${valueOf("address")}, ${valueOf("city")}, ${valueOf("state")} ${valueOf("pin")}.`;
  document.getElementById("order-title").textContent = `Order KBN-${orderNumber}`;
  document.getElementById("confirmation-items").replaceChildren(...createOrderLines());
  document.getElementById("confirmation-total").textContent = rupees.format(getCartTotal(order, products));

  document.getElementById("account-link").hidden = !user;
  document.getElementById("back-link").hidden = true;
  form.hidden = true;
  confirmation.hidden = false;
  window.scrollTo(0, 0);
  pageTitle.focus(); // screen readers then read the new title
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFormError("");
  if (!checkForm()) return;

  let orderNumber;
  setBusy(placeOrderButton, true);
  try {
    orderNumber = user ? await saveOrder() : createGuestOrderNumber();
  } catch (error) {
    showFormError(describeOrderError(error));
    if (error.message === "total_changed") loadOrder(); // shows the new prices
    return;
  } finally {
    setBusy(placeOrderButton, false);
  }

  orderPlaced = true;
  showConfirmation(orderNumber);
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
  if (event.persisted) {
    loadUser();
    loadOrder();
  }
});

loadUser();
loadOrder();
