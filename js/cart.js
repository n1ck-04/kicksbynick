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

// Gets the details of the products in the cart from the API, as a map from ID to product.
// Items the store no longer sells are dropped from the cart.
async function fetchCartProducts() {
  const cart = getCart();
  if (cart.length === 0) return new Map();

  const ids = [...new Set(cart.map((item) => item.id))];
  const list = ids.map((id) => `"${encodeURIComponent(id)}"`).join(",");
  const found = await fetchProducts(`id=in.(${list})&select=id,name,brand,price,image`);
  const products = new Map(found.map((product) => [product.id, product]));

  const discontinued = ids.filter((id) => !products.has(id));
  if (discontinued.length > 0) {
    saveCart(getCart().filter((item) => !discontinued.includes(item.id)));
  }
  return products;
}

// Adds up the cart. Shipping is free, so this is also the order total.
function getCartTotal(cart, products) {
  return cart.reduce((total, item) => total + products.get(item.id).price * item.quantity, 0);
}

function showCartCount() {
  document.querySelector(".action-cart").textContent = `Cart (${getCartCount()})`;
}

// Keeps the count right when the cart changes in another tab, or after the Back button.
window.addEventListener("storage", showCartCount);
window.addEventListener("pageshow", showCartCount);
showCartCount();
