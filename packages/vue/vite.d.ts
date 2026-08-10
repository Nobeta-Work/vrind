import type { Plugin } from 'vite'

/**
 * Serve Vrind's local runtime assets during development and copy them into
 * the Vite production output.
 */
export declare function vrindAssets(): Plugin

export default vrindAssets
