// Only the separately published CDN shell opts into the public snapshot.
export const published =
  document.querySelector('meta[name="menu-api"]')?.getAttribute('content') ===
  'https://api.xiong35.cn/menu/'
export const apiBase = published ? 'https://api.xiong35.cn/menu/' : '/api/'
