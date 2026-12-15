// Home page: builds the featured product cards.

// The products shown on the home page. Task 5 replaces this list with API data.
const featuredProducts = [
  { id: "pace-runner", name: "Pace Runner", brand: "Mirrun", price: 8499, image: "images/pace-runner.jpg" },
  { id: "court-low", name: "Court Low", brand: "Orvane", price: 5499, image: "images/court-low.jpg" },
  { id: "street-high", name: "Street High", brand: "Kestrow", price: 7999, image: "images/street-high.jpg" },
  { id: "retro-84", name: "Retro 84", brand: "Mirrun", price: 6799, image: "images/retro-84.jpg" }
];

// Turns 8499 into ₹8,499.
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

// Creates an element with a class and some text.
function createText(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Builds one product card. The whole card links to the product's page.
function createProductCard(product) {
  const item = document.createElement("li");

  const link = document.createElement("a");
  link.className = "product-card";
  link.href = `product.html?id=${encodeURIComponent(product.id)}`;

  const photo = document.createElement("img");
  photo.src = product.image;
  photo.alt = "";
  photo.width = 600;
  photo.height = 600;

  link.append(
    photo,
    createText("h3", "product-name", product.name),
    createText("p", "product-brand", product.brand),
    createText("p", "product-price", rupees.format(product.price))
  );

  item.append(link);
  return item;
}

const productGrid = document.getElementById("featured-products");
productGrid.append(...featuredProducts.map(createProductCard));
