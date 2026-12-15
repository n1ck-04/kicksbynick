// Shared product code: fetches products from the API and builds product cards.

// Fetches products from the Supabase API. "query" holds the API's filter and order options.
async function fetchProducts(query) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/products?${query}`, {
    headers: { apikey: SUPABASE_KEY }
  });

  if (!response.ok) {
    throw new Error(`The product API answered with status ${response.status}`);
  }
  return response.json();
}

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
// headingTag keeps the heading order correct: h3 on the home page, h2 on the shop page.
function createProductCard(product, headingTag) {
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
    createText(headingTag, "product-name", product.name),
    createText("p", "product-brand", product.brand),
    createText("p", "product-price", rupees.format(product.price))
  );

  item.append(link);
  return item;
}
