import { vi } from 'vitest';

interface StorageMock {
	get: ReturnType<typeof vi.fn>;
	set: ReturnType<typeof vi.fn>;
	remove: ReturnType<typeof vi.fn>;
	clear: ReturnType<typeof vi.fn>;
	_getStore: () => Record<string, unknown>;
	_setStore: (newStore: Record<string, unknown>) => void;
}

const createStorage = (): StorageMock => {
	let store: Record<string, unknown> = {};

	const storage = {
		get: vi.fn(),
		set: vi.fn(),
		remove: vi.fn(),
		clear: vi.fn(),
		_getStore: () => store,
		_setStore: (newStore: Record<string, unknown>) => {
			store = newStore;
		},
	};

	// Set default implementations that persist through mock resets
	storage.get.mockImplementation((keys?: string[] | string | null) => {
		if (!keys) {
			return Promise.resolve({ ...store });
		}
		const keyArray = Array.isArray(keys) ? keys : [keys];
		const result: Record<string, unknown> = {};
		keyArray.forEach((key) => {
			if (key in store) {
				result[key] = store[key];
			}
		});
		return Promise.resolve(result);
	});

	storage.set.mockImplementation((items: Record<string, unknown>) => {
		store = { ...store, ...items };
		return Promise.resolve();
	});

	storage.remove.mockImplementation((keys: string | string[]) => {
		const keyArray = Array.isArray(keys) ? keys : [keys];
		keyArray.forEach((key) => delete store[key]);
		return Promise.resolve();
	});

	storage.clear.mockImplementation(() => {
		store = {};
		return Promise.resolve();
	});

	return storage;
};

const chromeMock = {
	storage: {
		local: createStorage(),
		session: createStorage(),
		sync: createStorage(),
	},
	runtime: {
		sendMessage: vi.fn(),
		onMessage: {
			addListener: vi.fn(),
			removeListener: vi.fn(),
			hasListener: vi.fn(),
		},
		getManifest: vi.fn(() => ({
			version: '0.1.0',
			name: 'A11y Lens',
			manifest_version: 3,
		})),
		id: 'test-extension-id',
		lastError: undefined,
	},
	tabs: {
		query: vi.fn(),
		sendMessage: vi.fn(),
		get: vi.fn(),
		getCurrent: vi.fn(),
		create: vi.fn(),
		update: vi.fn(),
		onRemoved: {
			addListener: vi.fn(),
			removeListener: vi.fn(),
		},
		onUpdated: {
			addListener: vi.fn(),
			removeListener: vi.fn(),
		},
	},
	scripting: {
		executeScript: vi.fn(),
		insertCSS: vi.fn(),
		removeCSS: vi.fn(),
	},
	sidePanel: {
		setPanelBehavior: vi.fn(),
		open: vi.fn(),
		getOptions: vi.fn(),
		setOptions: vi.fn(),
	},
};

global.chrome = chromeMock as any;

export default chromeMock;
