const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_ANON_KEY";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ordersList = document.getElementById("ordersList");
const refreshBtn = document.getElementById("refreshBtn");

const statusLabels = {
  new: "Yangi",
  accepted: "Qabul qilindi",
  done: "Tayyor",
  cancelled: "Bekor qilindi",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function loadOrders() {
  ordersList.innerHTML = `<p class="empty">Yuklanmoqda...</p>`;

  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    ordersList.innerHTML = `<p class="empty">Xatolik: ${escapeHtml(error.message)}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    ordersList.innerHTML = `<p class="empty">Hozircha buyurtmalar yo‘q.</p>`;
    return;
  }

  ordersList.innerHTML = data
    .map((order) => {
      const itemsText = Array.isArray(order.items)
        ? order.items.map((i) => i.text || i.name || JSON.stringify(i)).join(", ")
        : String(order.items || "—");

      const time = order.created_at
        ? new Date(order.created_at).toLocaleString("uz-UZ")
        : "—";

      const safeStatus = ["new", "accepted", "done", "cancelled"].includes(order.status)
        ? order.status
        : "new";

      return `
        <div class="order-card">
          <div class="order-header">
            <strong>#${escapeHtml(order.id)} — ${escapeHtml(order.customer_name)}</strong>
            <span class="badge ${safeStatus}">${statusLabels[safeStatus]}</span>
          </div>
          <div class="order-info">
            <p><strong>Telefon:</strong> <a href="tel:${escapeHtml(order.phone)}">${escapeHtml(order.phone)}</a></p>
            <p><strong>Turi:</strong> ${order.order_type === "delivery" ? "Dostavka" : "Olib ketish"}</p>
            <p><strong>Manzil:</strong> ${escapeHtml(order.address || "—")}</p>
            <p><strong>Buyurtma:</strong> ${escapeHtml(itemsText)}</p>
            <p><strong>To‘lov:</strong> ${escapeHtml(order.payment_method || "—")}</p>
            <p><strong>Jami:</strong> ${Number(order.total || 0).toLocaleString("uz-UZ")} so‘m</p>
            <p><strong>Vaqt:</strong> ${escapeHtml(time)}</p>
          </div>
          <div class="actions">
            <button class="btn-accept" type="button" onclick="updateStatus(${order.id}, 'accepted')">Qabul</button>
            <button class="btn-done" type="button" onclick="updateStatus(${order.id}, 'done')">Tayyor</button>
            <button class="btn-cancel" type="button" onclick="updateStatus(${order.id}, 'cancelled')">Bekor</button>
          </div>
        </div>
      `;
    })
    .join("");
}

async function updateStatus(id, newStatus) {
  const { error } = await supabaseClient
    .from("orders")
    .update({ status: newStatus })
    .eq("id", id);

  if (error) {
    alert("Statusni o‘zgartirishda xatolik: " + error.message);
    return;
  }

  loadOrders();
}

window.updateStatus = updateStatus;
refreshBtn.addEventListener("click", loadOrders);
loadOrders();

setInterval(loadOrders, 15000);
