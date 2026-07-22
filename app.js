import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where 
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// Configuração original do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD_FGQK-cksdVEVG_lVak5kQIo3D65vLIs",
  authDomain: "henriqueprojcadastroprodutos.firebaseapp.com",
  projectId: "henriqueprojcadastroprodutos",
  storageBucket: "henriqueprojcadastroprodutos.firebasestorage.app",
  messagingSenderId: "508012467672",
  appId: "1:508012467672:web:1db2ad8d5be49d38628ead"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const PRODUCTS_COLLECTION = "produtos";

// Controle de Autenticação e Visibilidade
const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const userEmailDisplay = document.getElementById("user-email-display");

onAuthStateChanged(auth, (user) => {
  if (user) {
    loginScreen.classList.remove("active");
    appScreen.classList.add("active");
    userEmailDisplay.textContent = user.email;
    loadProductsTable();
  } else {
    appScreen.classList.remove("active");
    loginScreen.classList.add("active");
  }
});

// Login Email e Senha
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const pass = document.getElementById("login-password").value;
  const errorDiv = document.getElementById("auth-error");
  errorDiv.textContent = "";

  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (err) {
    errorDiv.textContent = "Erro de Autenticação: " + err.message;
  }
});

// Criar Nova Conta com E-mail e Senha
document.getElementById("btn-register").addEventListener("click", async () => {
  const email = document.getElementById("login-email").value;
  const pass = document.getElementById("login-password").value;
  const errorDiv = document.getElementById("auth-error");
  errorDiv.textContent = "";

  if (!email || !pass) {
    errorDiv.textContent = "Preencha e-mail e senha para criar uma conta!";
    return;
  }

  try {
    await createUserWithEmailAndPassword(auth, email, pass);
    alert("Conta criada com sucesso! Você já está logado.");
  } catch (err) {
    errorDiv.textContent = "Erro ao criar conta: " + err.message;
  }
});

// Login com Google
document.getElementById("btn-google").addEventListener("click", async () => {
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    document.getElementById("auth-error").textContent = err.message;
  }
});

// Logout
document.getElementById("btn-logout").addEventListener("click", () => {
  signOut(auth);
});

// Navegação por Abas
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", (e) => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
    
    e.target.classList.add("active");
    document.getElementById(e.target.dataset.tab).classList.add("active");

    if (e.target.id === "btn-tab-geral") {
      loadProductsTable();
    }
  });
});

// Helper: Converte imagem local para Base64 (evita erro de CORS do Storage)
function convertImageToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}

// Operações do CRUD
const productForm = document.getElementById("product-form");
const btnSave = document.getElementById("btn-save");
const btnUpdate = document.getElementById("btn-update");
const btnDelete = document.getElementById("btn-delete");

// 🟢 Cadastrar Produto
productForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  btnSave.disabled = true;

  try {
    const imageFile = document.getElementById("prod-image").files[0];
    const imageUrl = await convertImageToBase64(imageFile);

    const newProduct = {
      nome: document.getElementById("prod-name").value,
      categoria: document.getElementById("prod-category").value,
      preco: parseFloat(document.getElementById("prod-price").value),
      estoque: parseInt(document.getElementById("prod-stock").value),
      fornecedor: document.getElementById("prod-supplier").value || "N/A",
      dataFabricacao: document.getElementById("prod-mfg-date").value || null,
      dataValidade: document.getElementById("prod-exp-date").value || null,
      imageUrl: imageUrl,
      createdAt: new Date()
    };

    await addDoc(collection(db, PRODUCTS_COLLECTION), newProduct);
    alert("🟢 Produto cadastrado com sucesso!");
    resetForm();
    loadProductsTable();
  } catch (err) {
    alert("Erro ao cadastrar produto: " + err.message);
  } finally {
    btnSave.disabled = false;
  }
});

// 🟡 Buscar Produto
document.getElementById("btn-search").addEventListener("click", async () => {
  const queryText = document.getElementById("search-input").value.trim();
  if (!queryText) return alert("Digite o nome exato para buscar!");

  const q = query(collection(db, PRODUCTS_COLLECTION), where("nome", "==", queryText));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    alert("Nenhum produto encontrado!");
    return;
  }

  querySnapshot.forEach((docSnap) => {
    fillForm(docSnap.id, docSnap.data());
  });
});

function fillForm(id, data) {
  document.getElementById("prod-id").value = id;
  document.getElementById("prod-name").value = data.nome;
  document.getElementById("prod-category").value = data.categoria;
  document.getElementById("prod-price").value = data.preco;
  document.getElementById("prod-stock").value = data.estoque;
  document.getElementById("prod-supplier").value = data.fornecedor;
  document.getElementById("prod-mfg-date").value = data.dataFabricacao || "";
  document.getElementById("prod-exp-date").value = data.dataValidade || "";

  if (data.imageUrl) {
    document.getElementById("image-preview").src = data.imageUrl;
    document.getElementById("image-preview-container").classList.remove("hidden");
  }

  btnSave.classList.add("hidden");
  btnUpdate.classList.remove("hidden");
  btnDelete.classList.remove("hidden");
}

// 🔵 Alterar Produto
btnUpdate.addEventListener("click", async () => {
  const id = document.getElementById("prod-id").value;
  if (!id) return;

  try {
    const docRef = doc(db, PRODUCTS_COLLECTION, id);
    const imageFile = document.getElementById("prod-image").files[0];
    
    let updatedData = {
      nome: document.getElementById("prod-name").value,
      categoria: document.getElementById("prod-category").value,
      preco: parseFloat(document.getElementById("prod-price").value),
      estoque: parseInt(document.getElementById("prod-stock").value),
      fornecedor: document.getElementById("prod-supplier").value,
      dataFabricacao: document.getElementById("prod-mfg-date").value,
      dataValidade: document.getElementById("prod-exp-date").value
    };

    if (imageFile) {
      updatedData.imageUrl = await convertImageToBase64(imageFile);
    }

    await updateDoc(docRef, updatedData);
    alert("🟡 Produto atualizado com sucesso!");
    resetForm();
    loadProductsTable();
  } catch (err) {
    alert("Erro ao alterar produto: " + err.message);
  }
});

// 🔴 Deletar Produto
btnDelete.addEventListener("click", async () => {
  const id = document.getElementById("prod-id").value;
  if (!id || !confirm("Deseja realmente excluir este produto?")) return;

  try {
    await deleteDoc(doc(db, PRODUCTS_COLLECTION, id));
    alert("🔴 Produto excluído com sucesso!");
    resetForm();
    loadProductsTable();
  } catch (err) {
    alert("Erro ao deletar: " + err.message);
  }
});

document.getElementById("btn-clear").addEventListener("click", resetForm);

function resetForm() {
  productForm.reset();
  document.getElementById("prod-id").value = "";
  document.getElementById("image-preview-container").classList.add("hidden");
  btnSave.classList.remove("hidden");
  btnUpdate.classList.add("hidden");
  btnDelete.classList.add("hidden");
}

// Relatórios e Listagem de Tabela
async function loadProductsTable() {
  const tbody = document.getElementById("products-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  let totalItemsCount = 0;
  let totalStockValue = 0;

  const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
  
  querySnapshot.forEach((docSnap) => {
    const item = docSnap.data();
    const itemId = docSnap.id;
    const itemTotal = item.preco * item.estoque;

    totalItemsCount += item.estoque;
    totalStockValue += itemTotal;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><img src="${item.imageUrl || 'https://via.placeholder.com/40'}" class="thumb-img"></td>
      <td><strong>${item.nome}</strong></td>
      <td>${item.categoria}</td>
      <td>R$ ${item.preco.toFixed(2)}</td>
      <td>${item.estoque}</td>
      <td>R$ ${itemTotal.toFixed(2)}</td>
      <td>
        <button class="btn btn-sm btn-secondary view-btn" data-id="${itemId}" type="button">👁️ Ficha</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("kpi-total-items").textContent = totalItemsCount;
  document.getElementById("kpi-total-value").textContent = `R$ ${totalStockValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  document.querySelectorAll(".view-btn").forEach(btn => {
    btn.addEventListener("click", () => openProductModal(btn.dataset.id));
  });
}

async function openProductModal(id) {
  const querySnapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
  let product = null;

  querySnapshot.forEach(docSnap => {
    if (docSnap.id === id) product = docSnap.data();
  });

  if (!product) return;

  const modalBody = document.getElementById("modal-body");
  modalBody.innerHTML = `
    ${product.imageUrl ? `<img src="${product.imageUrl}">` : ''}
    <p><strong>ID:</strong> ${id}</p>
    <p><strong>Nome:</strong> ${product.nome}</p>
    <p><strong>Categoria:</strong> ${product.categoria}</p>
    <p><strong>Preço:</strong> R$ ${product.preco.toFixed(2)}</p>
    <p><strong>Quantidade em Estoque:</strong> ${product.estoque} unidades</p>
    <p><strong>Fornecedor:</strong> ${product.fornecedor}</p>
    <p><strong>Data de Fabricação:</strong> ${product.dataFabricacao || 'Não informada'}</p>
    <p><strong>Data de Validade:</strong> ${product.dataValidade || 'Não informada'}</p>
  `;

  document.getElementById("modal-details").classList.add("active");
}

document.querySelector(".close-modal").addEventListener("click", () => {
  document.getElementById("modal-details").classList.remove("active");
});