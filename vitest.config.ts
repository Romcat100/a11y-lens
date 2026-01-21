import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
	viteConfig,
	defineConfig({
		test: {
			globals: true,
			environment: 'happy-dom',
			setupFiles: ['./src/test/setup.ts'],
			coverage: {
				provider: 'v8',
				reporter: ['text', 'json', 'html'],
				include: ['src/**/*.{ts,tsx}'],
				exclude: [
					'src/**/*.test.{ts,tsx}',
					'src/**/__tests__/**',
					'src/test/**',
				],
				thresholds: {
					statements: 80,
					branches: 75,
					functions: 82,
					lines: 80,
				},
			},
			mockReset: false,
			restoreMocks: false,
			clearMocks: true,
		},
	})
);
