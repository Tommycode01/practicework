
const products = [
    { id: 1, name: "Bottle Water", price: 300, category: "Drinks", icon: "💧" },
    { id: 2, name: "Soft Drink", price: 500, category: "Drinks", icon: "🥤" },
    { id: 3, name: "Malt Drink", price: 700, category: "Drinks", icon: "🧃" },
    { id: 4, name: "Instant Noodles", price: 600, category: "Provisions", icon: "🍜" },
    { id: 5, name: "Bread", price: 1200, category: "Provisions", icon: "🍞" },
    { id: 6, name: "Milk Sachet", price: 250, category: "Provisions", icon: "🥛" },
    { id: 7, name: "Bathing Soap", price: 800, category: "Toiletries", icon: "🧼" },
    { id: 8, name: "Toothpaste", price: 1500, category: "Toiletries", icon: "🪥" },
    { id: 9, name: "Tissue Roll", price: 500, category: "Toiletries", icon: "🧻" },
    { id: 10, name: "Hair Bonnet", price: 1200, category: "Hair & Beauty", icon: "🎀" },
    { id: 11, name: "Hair Comb", price: 700, category: "Hair & Beauty", icon: "💇" },
    { id: 12, name: "Hair Clips", price: 500, category: "Hair & Beauty", icon: "✨" }
];

const money = amount => "₦" + amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

let cart = [];
let currentMode = "items";
let activeCategory = "All";

const productsContainer = document.getElementById("products");
const categoriesContainer = document.getElementById("categories");
const cartContainer = document.getElementById("cart");
const searchInput = document.getElementById("search");
const totalInput = document.getElementById("total-input");
const message = document.getElementById("message");

const categories = ["All", ...new Set(products.map(p => p.category))];

function renderCategories() {
    categoriesContainer.innerHTML = categories.map(category => `
        <button class="category-btn ${category === activeCategory ? "active" : ""}"
                data-category="${category}">
            ${category}
        </button>
    `).join("");
}

function renderProducts() {
    const query = searchInput.value.trim().toLowerCase();

    const filtered = products.filter(product => {
        const matchesCategory =
            activeCategory === "All" ||
            product.category === activeCategory;

        const matchesSearch = product.name.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
        productsContainer.innerHTML =
            '<p class="muted">No matching products found.</p>';
        return;
    }

    productsContainer.innerHTML = filtered.map(product => `
        <button class="product-card" data-product-id="${product.id}">
            <span class="product-symbol">${product.icon}</span>
            <span class="product-name">${product.name}</span>
            <span class="product-price">${money(product.price)}</span>
        </button>
    `).join("");
}

function addProduct(id) {
    const product = products.find(p => p.id === id);
    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    message.textContent = "";
    renderCart();
}

function changeQuantity(id, amount) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(entry => entry.id !== id);
    }

    renderCart();
}

function getSubtotal() {
    return cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );
}

function renderCart() {
    const itemCount = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    document.getElementById("cart-count").textContent =
        `${itemCount} ${itemCount === 1 ? "item" : "items"}`;

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">＋</span>
                <p>Your sale is empty</p>
                <small>Add products to get started.</small>
            </div>
        `;
    } else {
        cartContainer.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <div class="cart-item-name">${item.name}</div>
                    <span class="cart-item-price">${money(item.price)} each</span>
                    <div class="quantity">
                        <button data-action="decrease" data-id="${item.id}"
                                aria-label="Decrease ${item.name}">−</button>
                        <span>${item.quantity}</span>
                        <button data-action="increase" data-id="${item.id}"
                                aria-label="Increase ${item.name}">+</button>
                    </div>
                </div>
                <div class="cart-item-total">
                    ${money(item.price * item.quantity)}
                </div>
            </div>
        `).join("");
    }

    const subtotal = currentMode === "items"
        ? getSubtotal()
        : (Number(totalInput.value) || 0);

    document.getElementById("subtotal").textContent = money(subtotal);
    document.getElementById("grand-total").textContent = money(subtotal);
}

function setMode(mode) {
    currentMode = mode;

    document.querySelectorAll(".mode-btn").forEach(button => {
        button.classList.toggle("active", button.dataset.mode === mode);
    });

    document.getElementById("items-mode").hidden = mode !== "items";
    document.getElementById("total-mode").hidden = mode !== "total";

    message.textContent = "";
    renderCart();
}

categoriesContainer.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;

    activeCategory = button.dataset.category;
    renderCategories();
    renderProducts();
});

productsContainer.addEventListener("click", event => {
    const button = event.target.closest("[data-product-id]");
    if (!button) return;

    addProduct(Number(button.dataset.productId));
});

cartContainer.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    const amount = button.dataset.action === "increase" ? 1 : -1;

    changeQuantity(id, amount);
});

searchInput.addEventListener("input", renderProducts);

document.querySelectorAll(".mode-btn").forEach(button => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
});

totalInput.addEventListener("input", () => {
    renderCart();
});

document.getElementById("clear-cart").addEventListener("click", () => {
    cart = [];
    totalInput.value = "";
    message.textContent = "";
    renderCart();
});


document.getElementById("checkout").addEventListener(
    "click",
    async () => {
        let payload;

        if (currentMode === "items") {
            if (cart.length === 0) {
                message.textContent = "Add at least one product first.";
                return;
            }

            payload = {
                sale_type: "items",
                items: cart.map(item => ({
                    id: item.id,
                    quantity: item.quantity
                }))
            };
        } else {
            const amount = Number(totalInput.value);

            if (!Number.isSafeInteger(amount) || amount <= 0) {
                message.textContent =
                    "Enter a positive whole-naira amount.";
                totalInput.focus();
                return;
            }

            payload = {
                sale_type: "total_only",
                amount: amount
            };
        }

        const checkoutButton = document.getElementById("checkout");
        checkoutButton.disabled = true;
        message.textContent = "Saving sale...";

        try {
            const response = await fetch("/api/sales", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Could not save sale.");
            }

            message.textContent =
                `Sale #${result.sale_id} saved successfully! ` +
                `Total: ${money(result.total)}.`;

            cart = [];
            totalInput.value = "";
            renderCart();

        } catch (error) {
            message.textContent =
                "Sale not confirmed: " + error.message;
        } finally {
            checkoutButton.disabled = false;
        }
    }
);

renderCategories();
renderProducts();
renderCart();
