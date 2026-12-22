interface DataSaver {
  readonly connection?: { readonly saveData?: boolean };
}

/** Less motion, less data or no WebGL 2: those visitors get the flat version. */
export function canShow3d(): boolean {
  if ((navigator as DataSaver).connection?.saveData) return false;
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true) return false;
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context !== null;
}
