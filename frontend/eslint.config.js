import globals from 'globals'
import react from 'eslint-plugin-react'
export default [
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react },
    rules: {
      'react/jsx-uses-vars': 'error',
      'react/jsx-no-undef': 'error',
      'no-undef': 'error',
      'no-unused-vars': 'error',
    },
  },
]
