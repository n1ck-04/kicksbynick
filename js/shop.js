// Product listing page: fetches products from the API, then searches, filters and sorts them.

const PAGE_SIZE = 9;

const PRICE_RANGES = [
  { label: "Under ₹5,000", min: 0, max: 4999 },
  { label: "₹5,000 to ₹8,000", min: 5000, max: 8000 },
  { label: "Over ₹8,000", min: 8001, max: Infinity }
];

const SORTS = {
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  "name-asc": (a, b) => a.name.localeCompare(b.name)
};

const productGrid = document.getElementById("product-grid");
const productCount = document.getElementById("product-count");
const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const filterForm = document.getElementById("filters");
const filterToggle = document.getElementById("filter-toggle");
const loadMoreButton = document.getElementById("load-more");

let allProducts = [];
let visibleLimit = PAGE_SIZE;

/* ---------- Filters ---------- */

// Adds the checkboxes for one filter group, such as Brand.
function addFilterOptions(group, options) {
  const fieldset = document.getElementById(`filter-${group}`);
  for (const { value, label } of options) {
    const row = document.createElement("label");
    row.className = "filter-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = group;
    checkbox.value = value;

    row.append(checkbox, label);
    fieldset.append(row);
  }
}

// The brand, size and colour options come from the products themselves.
function buildFilters() {
  const brands = [...new Set(allProducts.map((product) => product.brand))].sort();
  const sizes = [...new Set(allProducts.flatMap((product) => product.sizes))].sort((a, b) => a - b);
  const colours = [...new Set(allProducts.map((product) => product.colour))].sort();

  addFilterOptions("brand", brands.map((brand) => ({ value: brand, label: brand })));
  addFilterOptions("size", sizes.map((size) => ({ value: size, label: `UK ${size}` })));
  addFilterOptions("colour", colours.map((colour) => ({ value: colour, label: colour })));
  addFilterOptions("price", PRICE_RANGES.map((range, index) => ({ value: index, label: range.label })));
}

// Returns the ticked values in one group, for example ["Orvane", "Mirrun"].
function tickedValues(group) {
  return [...filterForm.querySelectorAll(`input[name="${group}"]:checked`)].map((box) => box.value);
}

// Returns the products that match the search and every filter group, in the chosen order.
function getMatchingProducts() {
  const words = searchInput.value.toLowerCase().split(/\s+/).filter(Boolean);
  const brands = tickedValues("brand");
  const sizes = tickedValues("size").map(Number);
  const colours = tickedValues("colour");
  const prices = tickedValues("price").map((index) => PRICE_RANGES[index]);

  return allProducts
    .filter((product) => {
      const text = `${product.name} ${product.brand} ${product.colour}`.toLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (brands.length === 0 || brands.includes(product.brand)) &&
        (sizes.length === 0 || sizes.some((size) => product.sizes.includes(size))) &&
        (colours.length === 0 || colours.includes(product.colour)) &&
        (prices.length === 0 || prices.some((range) => product.price >= range.min && product.price <= range.max))
      );
    })
    .sort(SORTS[sortSelect.value]);
}

/* ---------- Showing products ---------- */

function showStatus(text, buttonLabel, onClick) {
  statusText.textContent = text;
  statusButton.textContent = buttonLabel || "";
  statusButton.hidden = !buttonLabel;
  statusButton.onclick = onClick || null;
  statusBox.hidden = false;
}

function showProducts() {
  const matches = getMatchingProducts();
  const cards = matches.slice(0, visibleLimit).map((product) => createProductCard(product, "h2"));
  productGrid.replaceChildren(...cards);

  productCount.textContent = matches.length === 1 ? "1 product" : `${matches.length} products`;
  loadMoreButton.hidden = matches.length <= visibleLimit;

  const ticked = filterForm.querySelectorAll("input:checked").length;
  filterToggle.textContent = ticked ? `Filter (${ticked})` : "Filter";

  if (matches.length === 0) {
    showStatus("No sneakers match your search and filters.", "Clear search and filters", clearEverything);
  } else {
    statusBox.hidden = true;
  }
}

// Any change to the search, filters or sorting starts again from the first page.
function updateProducts() {
  if (allProducts.length === 0) return; // still loading
  visibleLimit = PAGE_SIZE;
  showProducts();
}

function clearEverything() {
  searchInput.value = "";
  filterForm.reset();
  updateProducts();
  searchInput.focus();
}

/* ---------- Page controls ---------- */

searchInput.addEventListener("input", updateProducts);
sortSelect.addEventListener("change", updateProducts);
filterForm.addEventListener("change", updateProducts);
filterForm.addEventListener("submit", (event) => event.preventDefault());

document.getElementById("clear-filters").addEventListener("click", () => {
  filterForm.reset();
  updateProducts();
});

// On phones and tablets the filters open and close.
filterToggle.addEventListener("click", () => {
  const isOpen = filterForm.classList.toggle("is-open");
  filterToggle.setAttribute("aria-expanded", String(isOpen));
});

loadMoreButton.addEventListener("click", () => {
  const firstNew = visibleLimit;
  visibleLimit += PAGE_SIZE;
  showProducts();
  productGrid.children[firstNew].querySelector("a").focus();
});

/* ---------- Start ---------- */

async function loadProducts() {
  showStatus("Loading sneakers…");
  try {
    allProducts = await fetchProducts("select=id,name,brand,price,colour,sizes,image");
    buildFilters();
    showProducts();
    filterForm.hidden = false;
    if (location.hash === "#search") {
      searchInput.focus();
    }
  } catch (error) {
    console.error(error);
    showStatus("We couldn't load the sneakers. Check your connection and try again.", "Try again", loadProducts);
  }
}

loadProducts();
