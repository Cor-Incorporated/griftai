export function startDocumentPdfFetch(
  url: string,
  doc: Pick<Document, 'createElement' | 'body'> = document,
): boolean {
  const href = typeof url === 'string' ? url.trim() : '';
  if (!href) return false;
  const anchor = doc.createElement('a');
  anchor.href = href;
  anchor.download = '';
  anchor.rel = 'noopener';
  doc.body.appendChild(anchor);
  anchor.click();
  if (typeof anchor.remove === 'function') anchor.remove();
  else anchor.parentNode?.removeChild(anchor);
  return true;
}