import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { readFileSync } from 'fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

// Plugin to fix Chrome extension paths after build
function chromeExtensionPlugin(): Plugin {
	return {
		name: 'chrome-extension-fix',
		writeBundle: {
			sequential: true,
			async handler() {
				const { readFile, writeFile, rm } = await import('fs/promises');
				const { existsSync } = await import('fs');

				// Move HTML to correct location and fix paths
				const srcHtml = resolve(__dirname, 'dist/src/sidepanel/index.html');
				const destHtml = resolve(__dirname, 'dist/sidepanel/index.html');

				if (existsSync(srcHtml)) {
					let html = await readFile(srcHtml, 'utf-8');
					// Fix absolute paths to relative
					html = html.replace(/"\//g, '"../');
					await writeFile(destHtml, html);
					await rm(resolve(__dirname, 'dist/src'), { recursive: true });
				}
			},
		},
	};
}

export default defineConfig({
	plugins: [preact(), tailwindcss(), chromeExtensionPlugin()],
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	resolve: {
		alias: {
			'@': resolve(__dirname, 'src'),
		},
	},
	publicDir: 'public',
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		sourcemap: true,
		chunkSizeWarningLimit: 600,
		rollupOptions: {
			input: {
				sidepanel: resolve(__dirname, 'src/sidepanel/index.html'),
				background: resolve(__dirname, 'src/background/service-worker.ts'),
				content: resolve(__dirname, 'src/content/content-script.ts'),
			},
			output: {
				entryFileNames: (chunkInfo) => {
					if (chunkInfo.name === 'background') {
						return 'background/service-worker.js';
					}
					if (chunkInfo.name === 'content') {
						return 'content/content-script.js';
					}
					return 'sidepanel/[name]-[hash].js';
				},
				chunkFileNames: 'sidepanel/[name]-[hash].js',
				assetFileNames: 'assets/[name]-[hash].[ext]',
			},
		},
	},
});
