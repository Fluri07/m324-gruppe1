export type Page = 'calculator' | 'login' | 'register'

type Access = 'public' | 'guest' | 'user'

const PAGE_ACCESS: Record<Page, Access> = {
  calculator: 'public',
  login: 'guest',
  register: 'guest',
}

export function pageFromHash(): Page {
  const hash = window.location.hash.slice(1)
  return Object.hasOwn(PAGE_ACCESS, hash) ? (hash as Page) : 'calculator'
}

export function allowedPage(page: Page, isLoggedIn: boolean): Page {
  const access = PAGE_ACCESS[page]
  if (access === 'guest' && isLoggedIn) {
    return 'calculator'
  }
  if (access === 'user' && !isLoggedIn) {
    return 'login'
  }
  return page
}

export function goTo(page: Page) {
  window.location.hash = page === 'calculator' ? '' : page
}
