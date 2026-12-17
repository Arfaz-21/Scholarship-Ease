export default function Skeleton({ width = 'w-full', height = 'h-4', className = '', count = 1 }) {
  return (
    <>
      {Array(count)
        .fill(0)
        .map((_, i) => (
          <div
            key={i}
            className={`${width} ${height} bg-gray-200 rounded animate-pulse ${className} ${
              i > 0 ? 'mt-2' : ''
            }`}
          />
        ))}
    </>
  )
}
