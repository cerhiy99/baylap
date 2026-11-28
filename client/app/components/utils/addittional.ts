export function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}.-]+/gu, '');
}

export function fromSlug(slug: string): string {
  return slug.replace(/-/g, ' ').toUpperCase();
}
