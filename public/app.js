const $ = (s) => document.querySelector(s);
const productsEl = $("#products");
let registerMode = false;
const money = n => `${new Intl.NumberFormat("fr-FR").format(Number(n)||0)} FCFA`;
async function api(url, options={}) {
  const res = await fetch(url, { ...options, headers: { "Content-Type":"application/json", ...(options.headers||{}) }});
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || "Une erreur est survenue.");
  return data;
}
function renderProducts(items) {
  $("#count").textContent = `${items.length} annonce(s)`;
  productsEl.innerHTML = "";
  if (!items.length) { productsEl.innerHTML = '<p class="empty">Aucune annonce pour le moment. Revenez bientôt !</p>'; return; }
  for (const p of items) {
    const card = document.createElement("article"); card.className = "product";
    const img = document.createElement("img"); img.src = p.image_url || "/placeholder.svg"; img.alt = p.name; img.loading = "lazy"; img.onerror = () => img.src="/placeholder.svg";
    const body = document.createElement("div"); body.className = "product-body";
    const h = document.createElement("h3"); h.textContent = p.name;
    const price = document.createElement("p"); price.className = "price"; price.textContent = money(p.price);
    const cat = document.createElement("p"); cat.className = "muted"; cat.textContent = p.category || "Autres";
    const seller = document.createElement("p"); seller.className = "muted"; seller.textContent = `Vendeur : ${p.seller_name || "Membre"}`;
    body.append(h, price, cat, seller);
    if (p.whatsapp) { const a = document.createElement("a"); a.className="primary"; a.textContent="Contacter"; a.href=`https://wa.me/${String(p.whatsapp).replace(/\D/g,"")}`; a.target="_blank"; a.rel="noopener noreferrer"; body.append(a); }
    card.append(img, body); productsEl.append(card);
  }
}
async function loadProducts() {
  try {
    const params = new URLSearchParams();
    if ($("#search").value.trim()) params.set("q", $("#search").value.trim());
    if ($("#category").value) params.set("category", $("#category").value);
    const data = await api(`/api/products?${params}`);
    renderProducts(data.products || []);
  } catch(e) { productsEl.innerHTML = `<p class="empty">${e.message}</p>`; }
}
async function loadCategories() {
  try { const data=await api("/api/products/categories"); for(const c of data.categories||[]){const o=document.createElement("option");o.value=c.name;o.textContent=c.name;$("#category").append(o);} } catch(e) { console.warn(e.message); }
}
function openAuth(mode=false) {
  registerMode=mode; $("#authError").textContent="";
  $("#formTitle").textContent=mode?"Créer un compte":"Connexion";
  $("#nameLabel").hidden=!mode; $("#whatsLabel").hidden=!mode;
  $("#nameLabel input").required=mode; $("#whatsLabel input").required=mode;
  $("#submitAuth").textContent=mode?"Créer mon compte":"Se connecter";
  $("#switchAuth").textContent=mode?"J'ai déjà un compte":"Créer un compte";
  $("#authDialog").showModal();
}
$("#authOpen").addEventListener("click",()=>openAuth(false));
$("#sellBtn").addEventListener("click",async()=>{try{await api("/api/auth/me");alert("La publication sera disponible dans la prochaine étape.");}catch{openAuth(false);}});
$("#closeDialog").addEventListener("click",()=>$("#authDialog").close());
$("#switchAuth").addEventListener("click",()=>openAuth(!registerMode));
$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault(); $("#authError").textContent="";
  const f=new FormData(e.currentTarget); const body=Object.fromEntries(f.entries());
  try {
    const data=await api(`/api/auth/${registerMode?"register":"login"}`,{method:"POST",body:JSON.stringify(body)});
    $("#authDialog").close(); $("#authOpen").textContent=data.user.full_name.split(" ")[0]; alert("Connexion réussie.");
  } catch(err){$("#authError").textContent=err.message;}
});
$("#searchBtn").addEventListener("click",loadProducts);
$("#search").addEventListener("keydown",e=>{if(e.key==="Enter")loadProducts();});
$("#category").addEventListener("change",loadProducts);
$("#year").textContent=new Date().getFullYear();
loadCategories().then(loadProducts);
