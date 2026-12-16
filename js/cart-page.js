// Cart page: shows the saved items, changes quantities, removes items and works out the totals.

const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const statusLink = document.getElementById("status-link");
const cartTitle = document.getElementById("cart-title");
const cartContent = document.getElementById("cart-content");
const cartList = document.getElementById("cart-items");
const cartUpdate = document.getElementById("cart-update");

let products = new Map(); // product details from the API, by ID

/* ---------- Totals ---------- */

function showTotals() {
  const subtotal = getCart().reduce((total, item) => total + products.get(item.id).price * item.quantity, 0);
  cartTitle.textContent = `Your cart (${getCartCount()})`;
  document.getElementById("subtotal").textContent = rupees.format(subtotal);
  document.getElementById("total").textContent = rupees.format(subtotal); // shipping is free
}

/* ---------- Cart items ---------- */

function createButton(text, label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

function createCartItem(item) {
  const product = products.get(item.id);
  const fullName = `${product.name}, UK ${item.size}`;
  const productLink = `product.html?id=${encodeURIComponent(product.id)}`;
  let quantity = item.quantity;

  const row = document.createElement("li");
  row.className = "cart-item";

  const photoLink = document.createElement("a");
  photoLink.href = productLink;
  photoLink.tabIndex = -1; // the name below links to the same page
  photoLink.setAttribute("aria-hidden", "true");
  const photo = document.createElement("img");
  photo.src = product.image;
  photo.alt = "";
  photo.width = 600;
  photo.height = 600;
  photoLink.append(photo);

  const nameLink = document.createElement("a");
  nameLink.href = productLink;
  nameLink.textContent = product.name;
  const heading = document.createElement("h2");
  heading.className = "product-name";
  heading.append(nameLink);

  const name = document.createElement("div");
  name.className = "cart-item-name";
  name.append(heading, createText("p", "product-brand", `${product.brand}, UK ${item.size}`));

  const price = createText("p", "cart-item-price", "");

  const output = document.createElement("output");
  const less = createButton("−", `Decrease quantity of ${fullName}`, () => changeQuantity(quantity - 1));
  const more = createButton("+", `Increase quantity of ${fullName}`, () => changeQuantity(quantity + 1));
  const control = document.createElement("div");
  control.className = "quantity-control";
  control.append(less, output, more);

  const remove = createButton("Remove", `Remove ${fullName}`, () => {
    const next = row.nextElementSibling || row.previousElementSibling;
    removeFromCart(item.id, item.size);
    row.remove();
    cartUpdate.textContent = `${fullName} removed from your cart.`;
    if (next) {
      showTotals();
      next.querySelector(".text-link").focus();
    } else {
      showEmptyCart();
      statusLink.focus();
    }
  });
  remove.className = "text-link";

  function showQuantity() {
    output.textContent = quantity;
    price.textContent = rupees.format(product.price * quantity);
    less.disabled = quantity === 1;
    more.disabled = quantity === MAX_QUANTITY;
  }

  function changeQuantity(newQuantity) {
    quantity = newQuantity;
    setCartQuantity(item.id, item.size, quantity);
    showQuantity();
    showTotals();
    cartUpdate.textContent = `Quantity of ${fullName} is now ${quantity}.`;
  }

  showQuantity();
  row.append(photoLink, name, price, control, remove);
  return row;
}

/* ---------- Page states ---------- */

function showStatus(text, { retry = false, link = false } = {}) {
  statusText.textContent = text;
  statusButton.hidden = !retry;
  statusLink.hidden = !link;
  statusBox.hidden = false;
  cartContent.hidden = true;
}

function showEmptyCart() {
  cartTitle.textContent = "Your cart (0)";
  showStatus("Your cart is empty.", { link: true });
}

async function loadCart() {
  const cart = getCart();
  if (cart.length === 0) {
    showEmptyCart();
    return;
  }

  showStatus("Loading your cart…");
  try {
    // Fetch only the products in the cart, so names and prices are always up to date.
    const ids = [...new Set(cart.map((item) => item.id))];
    const list = ids.map((id) => `"${encodeURIComponent(id)}"`).join(",");
    const found = await fetchProducts(`id=in.(${list})&select=id,name,brand,price,image`);
    products = new Map(found.map((product) => [product.id, product]));

    // Drop items the store no longer sells.
    const available = cart.filter((item) => products.has(item.id));
    if (available.length < cart.length) {
      saveCart(available);
    }
    if (available.length === 0) {
      showEmptyCart();
      return;
    }

    cartList.replaceChildren(...available.map(createCartItem));
    showTotals();
    statusBox.hidden = true;
    cartContent.hidden = false;
  } catch (error) {
    console.error(error);
    showStatus("We couldn't load your cart. Check your connection and try again.", { retry: true });
  }
}

statusButton.addEventListener("click", loadCart);

// Load the cart again if it changes in another tab, or when the visitor comes back to this page.
window.addEventListener("storage", loadCart);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) loadCart();
});

loadCart();
