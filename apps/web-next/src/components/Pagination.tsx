interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

function pageRange(currentPage: number, totalPages: number) {
  const start = Math.max(1, currentPage - 2)
  const end = Math.min(totalPages, currentPage + 2)
  const pages: (number | 'before' | 'after')[] = []
  if (start > 1) pages.push(1)
  if (start > 2) pages.push('before')
  for (let i = start; i <= end; i++) pages.push(i)
  if (end < totalPages - 1) pages.push('after')
  if (end < totalPages) pages.push(totalPages)
  return pages
}

const navClass = "px-3 py-2 border border-gray-300 rounded text-sm text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null
  const first = currentPage === 1
  const last = currentPage === totalPages
  return (
    <div className="flex justify-center mt-8">
      <div className="flex items-center space-x-1">
        <button className={navClass} disabled={first} onClick={() => onPageChange(1)}>««</button>
        <button className={navClass} disabled={first} onClick={() => onPageChange(currentPage - 1)}>‹</button>
        {pageRange(currentPage, totalPages).map(page => typeof page === 'number' ? (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={`px-3 py-2 border rounded text-sm transition-colors ${
              page === currentPage
                ? 'bg-blue-600 text-white border-blue-600 font-medium'
                : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
            }`}
          >
            {page}
          </button>
        ) : (
          <span key={page} className="px-2 text-gray-500">...</span>
        ))}
        <button className={navClass} disabled={last} onClick={() => onPageChange(currentPage + 1)}>›</button>
        <button className={navClass} disabled={last} onClick={() => onPageChange(totalPages)}>»»</button>
      </div>
    </div>
  )
}
