import { useEffect, useState } from 'react'

const parse = () => {
  const [page = '', id = null] = window.location.hash.replace(/^#\/?/, '').split('/')
  return { page: page || 'home', id }
}

export const navigate = (path = '') => {
  const next = `#/${path}`
  if (window.location.hash === next) window.dispatchEvent(new HashChangeEvent('hashchange'))
  else window.location.hash = next
}

export default function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => setRoute(parse())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
