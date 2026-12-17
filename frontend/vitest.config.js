export default {
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.jsx'],
    coverage: {
      include: [
        'src/features/scholar/**/*.{js,jsx}',
        'src/pages/ScholarEase.jsx',
      ],
      exclude: ['**/*.test.jsx'],
    },
  },
}
