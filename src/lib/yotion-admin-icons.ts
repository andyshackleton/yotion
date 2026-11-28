const icons = {
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
  request: '<path d="M14 3H6v18h12V7zm0 0v5h4M9 12h6m-6 4h6"/>',
  signOut: '<path d="M11 4H5v16h6m-1-8h10m-4-4 4 4-4 4"/>',
  attention: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.25"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  message: '<path d="M4 5h16v11H9l-5 4zM8 9h8m-8 3h5"/>',
  mail: '<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  brief: '<path d="M7 3h7l4 4v14H7zm7 0v5h4M10 12h5m-5 4h5"/>',
} as const;

export function adminIcon(name: keyof typeof icons) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
