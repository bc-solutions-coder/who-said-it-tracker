/** Browser side effects, behind an object so tests can stub them. */
export const browser = {
  /**
   * Full top-level navigation through `/signin` (which the service worker
   * never serves), so Pangolin can run sign-in and send the user back here.
   */
  signIn() {
    const { pathname, search, hash } = window.location
    const next = encodeURIComponent(pathname + search + hash)
    window.location.assign(`/signin?next=${next}`)
  },
}
