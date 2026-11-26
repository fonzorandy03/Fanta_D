// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // il file di esempio del template Expo dà un errore noto: si cancella insieme agli esempi
    ignores: ['dist/*', 'src/hooks/use-color-scheme.web.ts'],
  },
]);
