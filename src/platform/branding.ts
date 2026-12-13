/** Use the same name as the browser's extension manager. */
export const APP_NAME = globalThis.chrome?.runtime?.getManifest?.()?.name || 'share-md'
