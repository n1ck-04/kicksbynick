// Account page: shows the logged-in user's details and order history, and logs them out.

const statusBox = document.getElementById("status");
const statusText = document.getElementById("status-text");
const statusButton = document.getElementById("status-button");
const accountContent = document.getElementById("account-content");
const orderList = document.getElementById("order-list");

function createOrder(order) {
  const date = new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  const lines = document.createElement("dl");
  const addLine = (text, amount, className = "") => {
    const line = document.createElement("div");
    line.className = className;
    line.append(createText("dt", "", text), createText("dd", "", rupees.format(amount)));
    lines.append(line);
  };
  order.order_items.forEach((item) => {
    addLine(`${item.name}, UK ${item.size} × ${item.quantity}`, item.price * item.quantity);
  });
  addLine("Total", order.total, "summary-total");

  const title = document.createElement("div");
  title.append(createText("h3", "order-number", `Order KBN-${order.id}`), createText("p", "order-date", date));

  const row = document.createElement("li");
  row.className = "order-summary";
  row.append(title, lines);
  return row;
}

async function loadAccount() {
  statusText.textContent = "Loading your account…";
  statusButton.hidden = true;

  const user = await getUser();
  if (!user) {
    location.replace("login.html");
    return;
  }

  // The database only returns this user's own orders. See the rules in supabase/orders.sql.
  const { data: orders, error } = await supabaseClient
    .from("orders")
    .select("id,total,created_at,order_items(name,size,quantity,price)")
    .order("id", { ascending: false });

  if (error) {
    console.error(error);
    statusText.textContent = "We couldn't load your orders. Check your connection and try again.";
    statusButton.hidden = false;
    return;
  }

  document.getElementById("user-name").textContent = getUserName(user);
  document.getElementById("user-email").textContent = user.email;
  orderList.replaceChildren(...orders.map(createOrder));
  document.getElementById("no-orders").hidden = orders.length > 0;
  statusBox.hidden = true;
  accountContent.hidden = false;
}

document.getElementById("logout").addEventListener("click", async () => {
  await supabaseClient.auth.signOut({ scope: "local" }); // logs out this browser only
  location.replace("login.html");
});

statusButton.addEventListener("click", loadAccount);

// After logging out, the Back button must not bring the old page back.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});

loadAccount();
