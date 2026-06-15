const API_URL = "http://localhost:5000";
let cart = [];

// Registracija
async function register() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const res = await fetch(`${API_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  alert(await res.text());
}

// Login
async function login() {
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const res = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });

  try {
    const data = await res.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
      alert("Login uspešan");

      document.getElementById("loginBox").style.display = "none";
      document.getElementById("shop").style.display = "block";
      document.getElementById("cartBox").style.display = "block";
      document.getElementById("logoutBox").style.display = "block";

      const payload = JSON.parse(atob(data.token.split(".")[1]));
      if (payload.role === "admin") {
        document.getElementById("adminBox").style.display = "block";
      }

      loadProducts();
    } else {
      alert("Login neuspešan");
    }
  } catch {
    alert("Greška pri loginu");
  }
}

// Logout
function logout() {
  localStorage.removeItem("token");
  alert("Uspešno ste se odjavili!");

  document.getElementById("shop").style.display = "none";
  document.getElementById("cartBox").style.display = "none";
  document.getElementById("adminBox").style.display = "none";
  document.getElementById("logoutBox").style.display = "none";
  document.getElementById("loginBox").style.display = "block";

  document.getElementById("username").value = "";
  document.getElementById("password").value = "";
}

// Učitavanje proizvoda
async function loadProducts() {
  const res = await fetch(`${API_URL}/products`);
  const products = await res.json();
  const container = document.getElementById("products");

  container.innerHTML = "";

  products.forEach(p => {
    const div = document.createElement("div");
    div.className = "product";

    div.innerHTML = `
      <img src="${p.image_url}" alt="${p.name}" class="product-img">
      <h3>${p.name}</h3>
      <p class="price">${p.price} RSD</p>
      <button>Dodaj u korpu</button>
    `;

    div.querySelector(".product-img").addEventListener("click", () => {
      showProduct(
        p.id,
        p.name,
        p.description,
        p.price,
        p.image_url
      );
    });

    div.querySelector("button").addEventListener("click", () => {
      addToCart(p.id, p.name, p.price);
    });

    container.appendChild(div);
  });
}

// Modal za detalje proizvoda
function showProduct(id, name, description, price, image_url) {
  const detailBox = document.getElementById("productDetail");
  const overlay = document.getElementById("overlay");
  console.log("Radi addToCart", id, name, price);

  detailBox.innerHTML = `
  <div class="detail-card">
    <img src="${image_url}" alt="${name}" class="detail-img">
    <h2>${name}</h2>
    <p class="price">${price} RSD</p>
    <p>${description}</p>
    <button id="addToCartModal">Dodaj u korpu</button>
    <button onclick="closeDetail()">Zatvori</button>
  </div>
`;

document.getElementById("addToCartModal").addEventListener("click", () => {
  addToCart(id, name, price);
});

  detailBox.style.display = "block";
  overlay.style.display = "block";

  setTimeout(() => {
    detailBox.classList.add("show");
    overlay.classList.add("show");
  }, 10);
}

function closeDetail() {
  const detailBox = document.getElementById("productDetail");
  const overlay = document.getElementById("overlay");

  detailBox.classList.remove("show");
  overlay.classList.remove("show");

  setTimeout(() => {
    detailBox.style.display = "none";
    overlay.style.display = "none";
  }, 500);
}

// Korpa
function addToCart(id, name, price) {
  const existing = cart.find(item => item.product_id === id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ product_id: id, name, price, quantity: 1 });
  }

  renderCart();
}

function renderCart() {
  const list = document.getElementById("cart");
  list.innerHTML = "";
  cart.forEach((item, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${item.name} – ${item.price} RSD x ${item.quantity}</span>
      <div class="cart-actions">
        <button class="qty-btn" onclick="decreaseQuantity(${index})">-</button>
        <button class="qty-btn" onclick="increaseQuantity(${index})">+</button>
        <button class="remove-btn" onclick="removeFromCart(${index})">✖</button>
      </div>
    `;
    list.appendChild(li);
  });
}

function decreaseQuantity(index) {
  if (cart[index].quantity > 1) {
    cart[index].quantity -= 1;
  } else {
    cart.splice(index, 1);
  }
  renderCart();
}

function increaseQuantity(index) {
  cart[index].quantity += 1;
  renderCart();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
}

async function order() {
  const res = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: localStorage.getItem("token")
    },
    body: JSON.stringify({ items: cart })
  });
  alert(await res.text());
  cart = [];
  renderCart();
}

// Admin modal
function showAddProductForm() {
  const modal = document.getElementById("adminFormModal");
  const overlay = document.getElementById("overlayAdmin");
  const cartBox = document.getElementById("cartBox");

  cartBox.style.display = "none";

  modal.innerHTML = `
    <div class="detail-card">
      <h2>Novi proizvod</h2>
      <label for="prodName">Naziv proizvoda</label>
      <input id="prodName" type="text" placeholder="Unesi naziv proizvoda" required>
      
      <label for="prodDesc">Opis proizvoda</label>
      <input id="prodDesc" type="text" placeholder="Unesi opis proizvoda" required>
      
      <label for="prodPrice">Cena</label>
      <input id="prodPrice" type="number" placeholder="Unesi cenu" required>
      
      <label for="prodImg">Slika (URL)</label>
      <input id="prodImg" type="text" placeholder="Unesi URL slike" required>
      
      <button onclick="addProduct()">Dodaj proizvod</button>
      <button onclick="closeAdminForm()">Zatvori</button>
    </div>
  `;

  modal.style.display = "block";
  overlay.style.display = "block";

  setTimeout(() => {
    modal.classList.add("show");
    overlay.classList.add("show");
  }, 10);
}

function closeAdminForm() {
  const modal = document.getElementById("adminFormModal");
  const overlay = document.getElementById("overlayAdmin");
  const cartBox = document.getElementById("cartBox");

  modal.classList.remove("show");
  overlay.classList.remove("show");

  setTimeout(() => {
    modal.style.display = "none";
    overlay.style.display = "none";
    cartBox.style.display = "block";
  }, 500);
}

async function addProduct() {
  const name = document.getElementById("prodName").value.trim();
  const description = document.getElementById("prodDesc").value.trim();
  const price = document.getElementById("prodPrice").value.trim();
  const image_url = document.getElementById("prodImg").value.trim();

  if (!name || !description || !price || !image_url) {
    alert("Sva polja moraju biti popunjena!");
    return;
  }

  const res = await fetch(`${API_URL}/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: localStorage.getItem("token")
    },
    body: JSON.stringify({ name, description, price, image_url })
  });

  alert(await res.text());
  loadProducts();
  closeAdminForm();
}