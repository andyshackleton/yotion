const icons = {
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
  request: '<path d="M14 3H6v18h12V7zm0 0v5h4M9 12h6m-6 4h6"/>',
  signOut: '<path d="M11 4H5v16h6m-1-8h10m-4-4 4 4-4 4"/>',
  attention: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.25"/>',
  brief: '<path d="M7 3h7l4 4v14H7zm7 0v5h4M10 12h5m-5 4h5"/>',
} as const;

export function adminIcon(name: keyof typeof icons) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
