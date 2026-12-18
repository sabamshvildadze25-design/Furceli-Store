export class CookieStore {
  constructor(private target: Pick<Document, 'cookie'>) {}
  set(
    name: string,
    value: string,
    options: { path: string; maxAge: number; sameSite: 'Lax' | 'Strict' }
  ) {
    this.target.cookie = [
      encodeURIComponent(name) + '=' + encodeURIComponent(value),
      'Path=' + options.path,
      'Max-Age=' + options.maxAge,
      'SameSite=' + options.sameSite,
    ].join('; ');
  }
  get(name: string) {
    const key = encodeURIComponent(name) + '=';
    const cookie = this.target.cookie
      .split(';')
      .find((part) => part.trim().startsWith(key));
    return cookie ? decodeURIComponent(cookie.trim().slice(key.length)) : null;
  }
}
