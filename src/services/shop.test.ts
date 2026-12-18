import { CookieStore } from './cookies.js';
import { Cart, BrowserCart, cartKey, Courier, Pickup } from './cart.js';
import { filterProducts, loadProducts, parseProducts } from './catalog.js';
const product = {
  id: 1,
  title: 'Bag',
  description: 'ჩანთას აღწერა',
  image: 'https://fakestoreapi.com/img/bag.png',
  price: 1990,
  category: 'ჩანთა',
};
const products = [
  product,
  { ...product, id: 2, title: 'სხვა', price: 1250, category: 'ტექნიკა' },
];
beforeEach(() => localStorage.clear());
const create = () => new Cart(products, new BrowserCart(localStorage));
test('კალათა რაოდენობას, ჯამსა და განახლებას მართავს', () => {
  const cart = create();
  cart.change(1, 1);
  cart.change(1, 1);
  cart.change(2, 1);
  expect(create().total).toBe(5230);
  cart.change(2, -1);
  expect(cart.lines).toEqual([{ product, quantity: 2 }]);
  cart.clear();
  expect(create().total).toBe(0);
});
test('დაზიანებული საცავი და უცნობი პროდუქტი', () => {
  localStorage.setItem(cartKey, '{');
  const cart = create();
  cart.change(99, 1);
  expect(cart.total).toBe(0);
  localStorage.setItem(cartKey, '{"1":99,"2":-1}');
  cart.reload();
  expect(() => cart.change(1, 1)).toThrow();
  expect(cart.total).toBe(99 * 1990);
});
test('შენახვის შეცდომა კალათას არ ცვლის', () => {
  const cart = new Cart(products, {
    read: () => ({}),
    write: () => {
      throw Error('full');
    },
  });
  expect(() => cart.change(1, 1)).toThrow('full');
  expect(cart.total).toBe(0);
});
test('მიტანის ზღვარი', () => {
  expect(new Pickup().fee()).toBe(0);
  expect([0, 4999, 5000].map((n) => new Courier().fee(n))).toEqual([0, 500, 0]);
});
test('ძებნა და დალაგება', () => {
  expect(filterProducts(products, ' bag ', 'ჩანთა', 'default')).toEqual([
    product,
  ]);
  expect(filterProducts(products, '', '', 'low')[0]?.id).toBe(2);
  expect(filterProducts(products, '', '', 'high')[0]?.id).toBe(1);
  expect(products[0]).toBe(product);
});
test('კატალოგი და HTTP შეცდომა', async () => {
  const request = jest
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => products.map((p) => ({ ...p, price: p.price / 100 })),
    })
    .mockResolvedValueOnce({ ok: false, status: 404 });
  await expect(loadProducts(request)).resolves.toEqual(products);
  expect(request).toHaveBeenCalledWith('https://fakestoreapi.com/products');
  await expect(loadProducts(request)).rejects.toThrow('404');
  expect(() => parseProducts([product, product])).toThrow();
  expect(() => parseProducts([{ ...product, price: -1 }])).toThrow();
});

test('მიტანის არჩევანი ინახება cookie-ში', () => {
  const cookies = new CookieStore(document);
  expect(cookies.get('page-delivery')).toBeNull();
  cookies.set('page-delivery', 'courier', {
    path: '/',
    maxAge: 60,
    sameSite: 'Lax',
  });
  expect(cookies.get('page-delivery')).toBe('courier');
});
test('აღწერა და ფასი მოწმდება', () => {
  expect(() => parseProducts([{ ...product, description: '' }])).toThrow();
  expect(() => parseProducts([{ ...product, price: '100' }])).toThrow();
});
