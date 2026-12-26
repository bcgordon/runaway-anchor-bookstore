export default { base: './', server: { hmr: false }, build: { rolldownOptions: { input: ['index.html', 'computer.html'] }, target: 'es2022', assetsInlineLimit: 4096, chunkSizeWarningLimit: 1500 } };
