import type { Product } from './services/catalog.js';
import type { Cart, Delivery } from './services/cart.js';
import { required } from './utils/dom.js';
export const element = (id: string) =>
  required<HTMLElement>(document, '#' + id);
export const money = (value: number) => (value / 100).toFixed(2) + ' $';
function make(tag: string, content: string, style = '') {
  const el = document.createElement(tag);
  el.textContent = content;
  el.className = style;
  return el;
}
function action(product: Product, add: boolean, label: string) {
  const btn = make('button', label);
  btn.dataset.id = String(product.id);
  btn.dataset.action = add ? 'add' : 'remove';
  btn.setAttribute(
    'aria-label',
    product.title + (add ? ' · დამატება' : ' · შემცირება')
  );
  return btn;
}
export function showProducts(
  products: Product[],
  saved: Set<number>,
  onlySaved: boolean
) {
  const grid = element('products');
  grid.replaceChildren();
  element('found').textContent = products.length + ' პროდუქტი';
  element('heading').textContent = onlySaved ? 'რჩეულები' : 'კატალოგი';
  if (!products.length)
    grid.append(
      make(
        'p',
        onlySaved && !saved.size
          ? 'რჩეული პროდუქტის შესანახად დააჭირე გულს.'
          : 'პროდუქტი ვერ მოიძებნა. შეცვალე ძიება ან კატეგორია.'
      )
    );
  for (const product of products) {
    const card = make('article', '', 'product');
    const cover = document.createElement('img');
    cover.src = product.image;
    cover.alt = product.title;
    cover.loading = 'lazy';
    cover.onerror = () => cover.replaceWith(make('small', 'ფოტო მიუწვდომელია'));
    const row = make('div', '', 'row');
    row.append(
      make('b', money(product.price)),
      action(product, true, '+ კალათაში')
    );
    const favorite = make('button', saved.has(product.id) ? '♥' : '♡', 'heart');
    favorite.dataset.action = 'favorite';
    favorite.dataset.id = String(product.id);
    favorite.setAttribute('aria-label', product.title + ' · რჩეული');
    favorite.setAttribute('aria-pressed', String(saved.has(product.id)));
    const shelf = make('div', '', 'shelf');
    shelf.append(cover, favorite);
    const details = make('details', '');
    details.append(
      make('summary', 'პროდუქტის შესახებ'),
      make('p', product.description)
    );
    card.append(
      shelf,
      make('small', product.category),
      make('h3', product.title),

      details,
      row
    );
    grid.append(card);
  }
}
export function showCart(cart: Cart, delivery: Delivery) {
  const lines = element('lines');
  lines.replaceChildren();
  if (!cart.lines.length)
    lines.append(
      make('p', 'კალათა ცარიელია. დაამატე პროდუქტი კატალოგიდან.', 'empty')
    );
  for (const { product, quantity } of cart.lines) {
    const row = make('div', '', 'row line');
    const buttons = make('div', '', 'controls');
    buttons.append(
      action(product, false, '−'),
      make('span', String(quantity)),
      action(product, true, '+')
    );
    row.append(buttons, make('b', money(product.price * quantity)));
    lines.append(make('strong', product.title), row);
  }
  const fee = delivery.fee(cart.total);
  element('count').textContent = String(
    cart.lines.reduce((n, l) => n + l.quantity, 0)
  );
  element('subtotal').textContent = money(cart.total);
  element('fee').textContent = money(fee);
  element('total').textContent = money(cart.total + fee);
  required<HTMLButtonElement>(document, '#checkout').disabled =
    !cart.lines.length;
}
