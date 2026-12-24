import { isRouteErrorResponse, Link } from 'react-router'

import { seo } from '@/utils/seo'

export const meta = () => seo({ title: 'Page Not Found' })

export function NotFound() {
  return (
    <div className="mx-8 pt-24 pb-10 text-center md:pb-24">
      <h1 className="text-4xl">404</h1>
      <p className="mt-4 text-gray-500 dark:text-gray-400">
        This page could not be found.
      </p>
      <Link className="text-nord10 dark:text-nord9 mt-8 inline-block" to="/">
        Back to home
      </Link>
    </div>
  )
}

// For a route with a dynamic segment, such as `/docs/:scope/:id`.
// An unknown id gets a 404 from its loader. Show the 404 page in the layout of the site.
// Other errors go to the error boundary of the root route.
export function NotFoundBoundary({ error }: { error: unknown }) {
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />
  throw error
}

export default NotFound
