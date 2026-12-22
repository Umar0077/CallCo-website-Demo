import { carePosts } from './customer-care.ts'
import { fieldPosts } from './field-guides.ts'

// The public fallback and the database seed must agree on article order.
const [featured, ...moreCare] = carePosts
export const posts = [featured, ...fieldPosts, ...moreCare]
