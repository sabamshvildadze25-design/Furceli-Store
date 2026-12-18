import {
  BrowserCart,
  Cart,
  Courier,
  Pickup,
  cartKey,
} from './services/cart.js';
import {
  parseProducts,
  filterProducts,
  loadProducts,
  type Sort,
} from './services/catalog.js';
import { CookieStore } from './services/cookies.js';
import { required } from './utils/dom.js';
import { element, money, showProducts, showCart } from './view.js';
async function start() {
  const products = await loadProducts().catch((error) => {
    const snapshot = document.getElementById('snapshot');
    if (!snapshot?.textContent) throw error;
    element('source').textContent =
      'API მიუწვდომელია. ნაჩვენებია შენახული ასლი.';
    return parseProducts(JSON.parse(snapshot.textContent));
  });
  const cart = new Cart(products, new BrowserCart(localStorage));
  const cookies = new CookieStore(document);
  const search = required<HTMLInputElement>(document, '#search');
  const category = required<HTMLSelectElement>(document, '#category');
  const sort = required<HTMLSelectElement>(document, '#sort');
  const method = required<HTMLSelectElement>(document, '#delivery');
  const dialog = required<HTMLDialogElement>(document, '#confirm');
  const notice = element('notice');
  for (const name of new Set(products.map((product) => product.category)))
    category.add(new Option(name, name));
  search.value = sessionStorage.getItem('market.query') ?? '';
  if (cookies.get('page-delivery') === 'courier') method.value = 'courier';
  const delivery = () =>
    method.value === 'courier' ? new Courier() : new Pickup();
  const savedButton = element('saved');
  const favorites = new Set(
    products
      .filter((b) => localStorage.getItem('market.favorite.' + b.id) === '1')
      .map((b) => b.id)
  );
  let onlySaved = false;
  function selectShelf(saved: boolean) {
    onlySaved = saved;
    savedButton.setAttribute('aria-pressed', String(onlySaved));
    savedButton.textContent = onlySaved ? '♥ ყველა პროდუქტი' : '♡ რჩეულები';
    search.value = '';
    category.value = '';
    render();
    element('catalog').scrollIntoView();
  }
  savedButton.addEventListener('click', () => selectShelf(!onlySaved));
  document
    .querySelectorAll('a[href="#catalog"]')
    .forEach((link) =>
      link.addEventListener('click', () => selectShelf(false))
    );
  function toggleFavorite(id: number) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    localStorage.setItem(
      'market.favorite.' + id,
      favorites.has(id) ? '1' : '0'
    );
    render();
  }
  function render() {
    sessionStorage.setItem('market.query', search.value);
    const list = onlySaved
      ? products.filter((b) => favorites.has(b.id))
      : products;
    showProducts(
      filterProducts(list, search.value, category.value, sort.value as Sort),
      favorites,
      onlySaved
    );
  }
  search.addEventListener('input', render);
  category.addEventListener('change', render);
  sort.addEventListener('change', render);
  method.addEventListener('change', () => {
    cookies.set('page-delivery', method.value, {
      path: '/',
      maxAge: 604800,
      sameSite: 'Lax',
    });
    showCart(cart, delivery());
  });
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>(
      'button[data-action]'
    );
    if (!button) return;
    try {
      const id = Number(button.dataset.id);
      switch (button.dataset.action) {
        case 'favorite':
          return toggleFavorite(id);
        case 'add':
          cart.change(id, 1);
          break;
        case 'remove':
          cart.change(id, -1);
          break;
        default:
          return;
      }
      showCart(cart, delivery());
      notice.textContent = 'კალათა განახლდა';
    } catch (error) {
      notice.textContent =
        error instanceof Error ? error.message : 'შენახვა ვერ მოხერხდა';
    }
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== cartKey && event.key !== null) return;
    if (dialog.open) dialog.close('back');
    cart.reload();
    showCart(cart, delivery());
  });
  element('checkout').addEventListener('click', () => {
    const items = cart.lines.map((l) => l.product.title + ' × ' + l.quantity);
    element('summary').textContent = [
      ...items,
      method.selectedOptions[0]?.text,
      'სულ ' + money(cart.total + delivery().fee(cart.total)),
    ].join('\n');
    dialog.returnValue = '';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'yes') return;
    try {
      cart.clear();
      showCart(cart, delivery());
      notice.textContent = 'საცდელი შეკვეთა დასრულდა. თანხა არ ჩამოჭრილა.';
    } catch {
      notice.textContent = 'კალათა ვერ გასუფთავდა';
    }
  });
  render();
  showCart(cart, delivery());
}
start().catch(() => {
  element('products').textContent =
    'კატალოგი ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი.';
  const retry = document.createElement('button');
  retry.textContent = 'ხელახლა ცდა';
  retry.onclick = () => location.reload();
  element('products').append(retry);
});
