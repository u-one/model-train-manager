import 'server-only'

export { classifyProductMatch, productMatchKey } from './domain/matching'
export { productMatchQuery, matchingProductIds } from './infrastructure/matching'
export { requireProductMatch, findMatchingProduct } from './application/matching'
export { findProductId } from './infrastructure/records'
