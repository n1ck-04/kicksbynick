// Shared cart code: saves the cart in the visitor's browser and shows the item count in the header.

const CART_KEY = "kicksbynick-cart";
const MAX_QUANTITY = 10; // per sneaker and size

// Used when the browser doesn't allow saving, so the cart still works on the current page.
let unsavedCart = [];

// The cart is a list such as [{ id: "court-low", size: 8, quantity: 2 }].
// Prices are not saved here. They always come from the database.
function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) || [];
    return saved.filter(
      (item) =>
        typeof item.id === "string" &&
        Number.isInteger(item.size) &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= MAX_QUANTITY
    );
  } catch {
    return unsavedCart;
  }
}

function saveCart(cart) {
  unsavedCart = cart;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    console.warn("The cart couldn't be saved in this browser.", error);
  }
  showCartCount();
}

// Finds one sneaker in one size. The same sneaker in two sizes is two separate items.
function findCartItem(cart, id, size) {
  return cart.find((item) => item.id === id && item.size === size);
}

// Adds a product and returns how many were added, which is less if the limit is reached.
function addToCart(id, size, quantity) {
  const cart = getCart();
  let item = findCartItem(cart, id, size);
  if (!item) {
    item = { id, size, quantity: 0 };
    cart.push(item);
  }
  const added = Math.min(quantity, MAX_QUANTITY - item.quantity);
  item.quantity += added;
  saveCart(cart);
  return added;
}

function setCartQuantity(id, size, quantity) {
  const cart = getCart();
  const item = findCartItem(cart, id, size);
  if (item) {
    item.quantity = quantity;
    saveCart(cart);
  }
}

function removeFromCart(id, size) {
  saveCart(getCart().filter((item) => !(item.id === id && item.size === size)));
}

function getCartCount() {
  return getCart().reduce((total, item) => total + item.quantity, 0);
}

function showCartCount() {
  document.querySelector(".action-cart").textContent = `Cart (${getCartCount()})`;
}

// Keeps the count right when the cart changes in another tab, or after the Back button.
window.addEventListener("storage", showCartCount);
window.addEventListener("pageshow", showCartCount);
showCartCount();
