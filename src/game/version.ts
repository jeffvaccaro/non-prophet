declare const __APP_VERSION__: string;
declare const __BUILD_NUM__: string;

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.10.0';
export const BUILD_NUM = typeof __BUILD_NUM__ !== 'undefined' ? __BUILD_NUM__ : 'local';
export const VERSION_LABEL = BUILD_NUM === 'local' ? `v${APP_VERSION}` : `v${APP_VERSION} (${BUILD_NUM})`;
