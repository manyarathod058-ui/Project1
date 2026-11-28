const $ = id => document.getElementById(id);
const KEY = 'stockpro_data';

const sample = [
  { id: 1, name: 'Laptop Dell Inspiron', sku: 'LAP-001', category: 'Electronics', price: 55000, qty: 15, min: 5 },
  { id: 2, name: 'Wireless Mouse', sku: 'MOU-002', category: 'Accessories', price: 799, qty: 4, min: 10 },
  { id: 3, name: 'Mechanical Keyboard', sku: 'KEY-003', category: 'Accessories', price: 2499, qty: 0, min: 5 },
  { id: 4, name: 'Office Chair', sku: 'CHR-004', category: 'Furniture', price: 7500, qty: 22, min: 8 },
  { id: 5, name: 'A4 Paper Pack', sku: 'PAP-005', category: 'Stationery', price: 350, qty: 60, min: 20 }
];

let products = JSON.parse(localStorage.getItem(KEY)) || sample;
const save = () => localStorage.setItem(KEY, JSON.stringify(products));

const status = p => p.qty === 0 ? 'out' : p.qty <= p.min ? 'low' : 'in';
const label = { in: 'In Stock', low: 'Low Stock', out: 'Out of Stock' };
const money = n => '₹' + Number(n).toLocaleString('en-IN');

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

function render() {
  const q = $('search').value.toLowerCase();
  const cat = $('filterCat').value;
  const st = $('filterStatus').value;

  const list = products.filter(p =>
    (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
    (cat === 'all' || p.category === cat) &&
    (st === 'all' || status(p) === st)
  );

  $('tbody').innerHTML = list.map(p => `
    <tr>
      <td>${p.sku}</td>
      <td><b>${p.name}</b></td>
      <td>${p.category}</td>
      <td>${money(p.price)}</td>
      <td><span class="qty">
        <button onclick="changeQty(${p.id},-1)">−</button>
        <b>${p.qty}</b>
        <button onclick="changeQty(${p.id},1)">+</button>
      </span></td>
      <td><span class="badge ${status(p)}">${label[status(p)]}</span></td>
      <td>
        <button class="act" onclick="editProduct(${p.id})" title="Edit">✏️</button>
        <button class="act" onclick="deleteProduct(${p.id})" title="Delete">🗑️</button>
      </td>
    </tr>`).join('');
  $('empty').hidden = list.length > 0;

  // Stats
  $('sProducts').textContent = products.length;
  $('sUnits').textContent = products.reduce((a, p) => a + p.qty, 0);
  $('sValue').textContent = money(products.reduce((a, p) => a + p.qty * p.price, 0));
  $('sLow').textContent = products.filter(p => status(p) === 'low').length;
  $('sOut').textContent = products.filter(p => status(p) === 'out').length;

  updateCategories();
}

function updateCategories() {
  const cats = [...new Set(products.map(p => p.category))].sort();
  const current = $('filterCat').value;
  $('filterCat').innerHTML = '<option value="all">All Categories</option>' +
    cats.map(c => `<option value="${c}">${c}</option>`).join('');
  $('filterCat').value = cats.includes(current) ? current : 'all';
  $('catList').innerHTML = cats.map(c => `<option value="${c}">`).join('');
}

function changeQty(id, d) {
  const p = products.find(x => x.id === id);
  p.qty = Math.max(0, p.qty + d);
  save(); render();
  if (status(p) === 'low') toast(`⚠️ ${p.name} is running low!`);
  if (status(p) === 'out') toast(`❌ ${p.name} is out of stock!`);
}

function openModal(edit = false) {
  $('modalTitle').textContent = edit ? 'Edit Product' : 'Add Product';
  $('modal').classList.add('show');
}
const closeModal = () => $('modal').classList.remove('show');

function clearForm() {
  ['pid', 'pname', 'psku', 'pcat', 'pprice', 'pqty'].forEach(i => $(i).value = '');
  $('pmin').value = 10;
}

function editProduct(id) {
  const p = products.find(x => x.id === id);
  $('pid').value = p.id; $('pname').value = p.name; $('psku').value = p.sku;
  $('pcat').value = p.category; $('pprice').value = p.price;
  $('pqty').value = p.qty; $('pmin').value = p.min;
  openModal(true);
}

function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  products = products.filter(p => p.id !== id);
  save(); render(); toast('🗑️ Product deleted');
}

function saveProduct() {
  const name = $('pname').value.trim();
  const sku = $('psku').value.trim();
  const category = $('pcat').value.trim() || 'General';
  const price = parseFloat($('pprice').value);
  const qty = parseInt($('pqty').value);
  const min = parseInt($('pmin').value) || 0;

  if (!name || !sku || isNaN(price) || isNaN(qty)) return toast('⚠️ Please fill all fields');

  const id = $('pid').value;
  if (id) {
    Object.assign(products.find(p => p.id == id), { name, sku, category, price, qty, min });
    toast('✅ Product updated');
  } else {
    if (products.some(p => p.sku.toLowerCase() === sku.toLowerCase())) return toast('⚠️ SKU already exists');
    products.push({ id: Date.now(), name, sku, category, price, qty, min });
    toast('✅ Product added');
  }
  save(); render(); closeModal();
}

function exportCSV() {
  const rows = [['SKU', 'Name', 'Category', 'Price', 'Quantity', 'Status']];
  products.forEach(p => rows.push([p.sku, p.name, p.category, p.price, p.qty, label[status(p)]]));
  const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'stockpro_inventory.csv';
  a.click();
}

// Events
$('addBtn').onclick = () => { clearForm(); openModal(); };
$('cancelBtn').onclick = closeModal;
$('saveBtn').onclick = saveProduct;
$('exportBtn').onclick = exportCSV;
$('search').oninput = render;
$('filterCat').onchange = render;
$('filterStatus').onchange = render;
$('modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
$('themeBtn').onclick = () => {
  document.body.classList.toggle('dark');
  $('themeBtn').textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
};

render();