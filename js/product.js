// Product details page: shows one product, its photos and its reviews from the API.

const PHOTO_VIEWS = ["side", "top", "back", "sole"];

const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const statusLink = document.getElementById("status-link");
const mainPhoto = document.getElementById("main-photo");
const thumbnails = document.getElementById("thumbnails");
const quantityOutput = document.getElementById("quantity");
const lessButton = document.getElementById("quantity-less");
const moreButton = document.getElementById("quantity-more");
const buyForm = document.getElementById("buy-form");
const buyMessage = document.getElementById("buy-message");

// The product to show comes from the address, for example product.html?id=pace-runner
const productId = new URLSearchParams(location.search).get("id");

let quantity = 1;

/* ---------- Ratings ---------- */

// Returns star text such as ★★★★☆, with a label for screen readers.
function createStars(rating) {
  const filled = Math.round(rating);
  const stars = createText("span", "stars", "★".repeat(filled) + "☆".repeat(5 - filled));
  stars.setAttribute("role", "img");
  stars.setAttribute("aria-label", `${rating} out of 5 stars`);
  return stars;
}

function showRating(reviews) {
  const box = document.getElementById("product-rating");
  if (reviews.length === 0) {
    box.textContent = "No reviews yet";
    return;
  }
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  const average = (total / reviews.length).toFixed(1);
  const count = reviews.length === 1 ? "1 review" : `${reviews.length} reviews`;
  box.replaceChildren(createStars(Number(average)), ` ${average} (${count})`);
}

/* ---------- Photos ---------- */

function selectPhoto(button, image, label) {
  mainPhoto.src = image;
  mainPhoto.alt = label;
  for (const other of thumbnails.children) {
    other.setAttribute("aria-pressed", String(other === button));
  }
}

function showPhotos(product) {
  product.images.forEach((image, index) => {
    const label = `${product.name}, ${PHOTO_VIEWS[index] || `photo ${index + 1}`} view`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "thumbnail";
    button.setAttribute("aria-label", `Show ${label}`);

    const photo = document.createElement("img");
    photo.src = image;
    photo.alt = "";
    photo.width = 600;
    photo.height = 600;
    photo.addEventListener("error", () => button.remove()); // skip a photo that can't load

    button.append(photo);
    button.addEventListener("click", () => selectPhoto(button, image, label));
    thumbnails.append(button);

    if (index === 0) {
      selectPhoto(button, image, label);
    }
  });
}

/* ---------- Sizes and quantity ---------- */

function showSizes(sizes) {
  const options = sizes.map((size) => {
    const label = document.createElement("label");
    label.className = "size-option";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "size";
    radio.value = size;

    label.append(radio, createText("span", "", size));
    return label;
  });
  document.getElementById("size-options").append(...options);
}

function setQuantity(newQuantity) {
  quantity = newQuantity;
  quantityOutput.textContent = quantity;
  lessButton.disabled = quantity === 1;
  moreButton.disabled = quantity === MAX_QUANTITY;
}

lessButton.addEventListener("click", () => setQuantity(quantity - 1));
moreButton.addEventListener("click", () => setQuantity(quantity + 1));

buyForm.addEventListener("change", () => {
  buyMessage.textContent = "";
  buyMessage.classList.remove("is-error", "is-success");
});

// Adds the chosen size and quantity to the cart, then says what happened.
buyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const size = Number(new FormData(buyForm).get("size"));
  buyMessage.classList.remove("is-error", "is-success");
  if (!size) {
    buyMessage.classList.add("is-error");
    buyMessage.textContent = "Select a size first.";
    return;
  }

  const added = addToCart(productId, size, quantity);
  let message = "Added to cart. ";
  if (added === 0) {
    message = `Your cart already has ${MAX_QUANTITY} of this size, the most you can order. `;
  } else if (added < quantity) {
    message = `Added ${added}. You can order up to ${MAX_QUANTITY} of each size. `;
  }

  const link = document.createElement("a");
  link.href = "cart.html";
  link.textContent = "View cart";
  buyMessage.classList.toggle("is-success", added > 0);
  buyMessage.replaceChildren(message, link);
});

/* ---------- Reviews ---------- */

function showReviews(reviews) {
  const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  const items = reviews.map((review) => {
    const item = document.createElement("li");
    item.className = "review";
    item.append(
      createStars(review.rating),
      createText("p", "", review.comment),
      createText("p", "review-author", `${review.reviewer}, ${dateFormat.format(new Date(review.review_date))}`)
    );
    return item;
  });

  if (items.length === 0) {
    items.push(createText("li", "", "No one has reviewed this sneaker yet."));
  }
  document.getElementById("review-list").append(...items);
}

/* ---------- Start ---------- */

function showStatus(text, { retry = false, link = false } = {}) {
  statusText.textContent = text;
  statusButton.hidden = !retry;
  statusLink.hidden = !link;
  statusBox.hidden = false;
}

function showProduct(product) {
  document.title = `${product.name} by ${product.brand} | KicksbyNick`;
  document.getElementById("breadcrumb-product").textContent = ` / ${product.name}`;
  document.getElementById("product-brand").textContent = product.brand;
  document.getElementById("product-title").textContent = product.name;
  document.getElementById("product-price").textContent = rupees.format(product.price);
  document.getElementById("product-description").textContent = product.description;

  showRating(product.reviews);
  showPhotos(product);
  showSizes(product.sizes);
  setQuantity(1);
  showReviews(product.reviews);

  statusBox.hidden = true;
  document.getElementById("product").hidden = false;
}

async function loadProduct() {
  showStatus("Loading sneaker…");
  try {
    // One request gets the product and its reviews, newest review first.
    const products = await fetchProducts(
      `id=eq.${encodeURIComponent(productId || "")}` +
        "&select=id,name,brand,price,sizes,description,images,reviews(reviewer,rating,comment,review_date)" +
        "&reviews.order=review_date.desc"
    );
    if (products.length === 0) {
      showStatus("We couldn't find that sneaker.", { link: true });
      return;
    }
    showProduct(products[0]);
  } catch (error) {
    console.error(error);
    showStatus("We couldn't load this sneaker. Check your connection and try again.", { retry: true });
  }
}

statusButton.addEventListener("click", loadProduct);
loadProduct();
