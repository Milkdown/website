import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
  index('routes/home.tsx'),
  route('playground', 'routes/playground.tsx'),
  route('blog', 'routes/blog-list.tsx'),
  route('blog/:id', 'routes/blog-post.tsx'),
  route('docs/:scope/:id', 'routes/doc.tsx'),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig
