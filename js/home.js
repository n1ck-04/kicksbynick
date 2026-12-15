// Home page: shows the featured products from the API.

const featuredGrid = document.getElementById("featured-products");
const featuredStatus = document.getElementById("featured-status");

async function showFeaturedProducts() {
  try {
    const products = await fetchProducts(
      "select=id,name,brand,price,image&featured_order=not.is.null&order=featured_order.asc"
    );
    featuredGrid.append(...products.map((product) => createProductCard(product, "h3")));
    featuredStatus.hidden = true;
  } catch (error) {
    console.error(error);
    featuredStatus.textContent = "We couldn't load the featured products. Refresh the page to try again.";
  }
}

showFeaturedProducts();
