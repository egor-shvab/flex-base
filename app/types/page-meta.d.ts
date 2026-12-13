declare module '#app' {
  interface PageMeta {
    /**
     * In the compact view the shell drops its header and most of its padding: the page's own bar
     * carries the sidebar's toggle.
     */
    denseShell?: boolean
  }
}

export {}
