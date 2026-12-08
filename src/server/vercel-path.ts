export function restoreVercelSplatPath(
  requestUrl: string,
  splatPath: string | string[] | undefined,
): string {
  if (!requestUrl.includes('/api/[...path]') || !splatPath) return requestUrl;
  const path = Array.isArray(splatPath) ? splatPath.join('/') : splatPath;
  const url = new URL(requestUrl, 'http://localhost');
  url.searchParams.delete('path');
  return `/api/${path.replace(/^\/+|\/+$/g, '')}${url.search}`;
}
