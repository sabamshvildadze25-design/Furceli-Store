import { record, text } from '../utils/validation.js';
export interface Product {
  id: number;
  title: string;
  description: string;
  image: string;
  category: string;
  price: number; // ცენტებში
}
function isProduct(item: unknown): item is Product {
  return (
    record(item) &&
    typeof item.id === 'number' &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    text(item.title, 500) &&
    text(item.description, 5000) &&
    text(item.image, 1000) &&
    item.image.startsWith('https://') &&
    text(item.category) &&
    typeof item.price === 'number' &&
    item.price > 0 &&
    item.price <= 1000000
  );
}
export function parseProducts(data: unknown): Product[] {
  if (
    !Array.isArray(data) ||
    !data.every(isProduct) ||
    new Set(data.map((b) => b.id)).size !== data.length
  )
    throw new Error('კატალოგის მონაცემები არასწორია');
  const categories: Record<string, string> = {
    "men's clothing": 'მამაკაცის ტანსაცმელი',
    "women's clothing": 'ქალის ტანსაცმელი',
    electronics: 'ელექტრონიკა',
    jewelery: 'სამკაულები',
  };
  return data.map((item) => ({
    ...item,
    category: categories[item.category] ?? item.category,
    price: Math.round(item.price * 100),
  }));
}
export async function loadProducts(
  request: typeof fetch = fetch
): Promise<Product[]> {
  const response = await request('https://fakestoreapi.com/products');
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const data: unknown = await response.json();
  return parseProducts(data);
}
export type Sort = 'default' | 'low' | 'high';
export function filterProducts(
  products: Product[],
  query: string,
  category: string,
  sort: Sort
) {
  const term = query.trim().toLowerCase();
  const result = products.filter(
    (b) =>
      (!category || b.category === category) &&
      (b.title + ' ' + b.category).toLowerCase().includes(term)
  );
  switch (sort) {
    case 'low':
      return result.sort((a, b) => a.price - b.price);
    case 'high':
      return result.sort((a, b) => b.price - a.price);
    default:
      return result;
  }
}
