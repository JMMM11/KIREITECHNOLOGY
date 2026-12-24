// Programación segura (ISO/IEC 27001 control 8.28 e ISO/IEC 5055). Qué cubre cada regla: docs/DESARROLLO-SEGURO.md.
// El CI corre "npm run revisar" y, si falla, la web no se publica.
import js from '@eslint/js';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';

const inseguro = [
  { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'CWE-79: no insertes HTML; usa JSX.' },
  { selector: "AssignmentExpression[left.property.name=/^(innerHTML|outerHTML|srcdoc)$/]", message: 'CWE-79: usa textContent o JSX.' },
  { selector: "CallExpression[callee.property.name='insertAdjacentHTML']", message: 'CWE-79: usa textContent o JSX.' },
  { selector: "CallExpression[callee.object.name='document'][callee.property.name=/^write(ln)?$/]", message: 'CWE-79: usa JSX.' },
  { selector: "JSXOpeningElement:has(JSXAttribute[name.name='target'][value.value='_blank']):not(:has(JSXAttribute[name.name='rel'][value.value=/noopener/]))", message: 'CWE-1022: agrega rel="noopener noreferrer".' },
  { selector: "Literal[value=/^http:\\u002F\\u002F(?!localhost|127\\.0\\.0\\.1|www\\.sitemaps\\.org|www\\.google\\.com\\u002Fschemas|base\\.google\\.com\\u002Fns|www\\.w3\\.org)/]", message: 'CWE-319: usa https.' },
];

export default [
  { ignores: ['dist/', '_*/', 'node_modules/', 'VIDEO DE WEB/', 'docs/', 'test-results/', 'playwright-report/', 'public/'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest', sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { 'react-hooks': hooks },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', 'no-script-url': 'error',
      'no-restricted-syntax': ['error', ...inseguro],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error',
      'max-lines': ['error', 1000], 'max-params': ['error', 7], 'max-depth': ['error', 5], complexity: ['error', 20],
    },
  },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['tests/e2e/**'], rules: { 'no-empty-pattern': 'off' } },   // Playwright exige "{}" como primer argumento
  // Deuda conocida: funciones que ya pasaban de 20. El número es su tope actual: puede bajar, nunca subir.
  ...Object.entries({
    'src/pages/Checkout.jsx': 46, 'src/components/tienda/DetalleProducto.jsx': 40, 'src/components/admin/PedidosAdmin.jsx': 30,
    'src/lib/configuracion.js': 25, 'src/pages/Catalogo.jsx': 24, 'src/components/ui/Campo.jsx': 22,
  }).map(([archivo, tope]) => ({ files: [archivo], rules: { complexity: ['error', tope] } })),
];
