import { BaFeature } from '@src/domain/feature';
import { BaGeometry } from '@src/domain/geometry';
import { SourceType, SourceTypeName } from '@src/domain/sourceType';
import { StorageService } from '@src/services/StorageService';

describe('StorageService', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	afterEach(() => {
		localStorage.clear();
	});

	describe('clear', () => {
		it('clears all entries from local storage', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'dark' }));
			localStorage.setItem('unrelated', 'value');
			const instanceUnderTest = new StorageService();

			instanceUnderTest.clear();

			expect(localStorage.length).toBe(0);
		});
	});

	describe('getAllPreferences', () => {
		it('returns an empty object when no preferences are stored', () => {
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getAllPreferences()).toEqual({});
		});

		it('returns an empty object for malformed preferences', () => {
			localStorage.setItem('prefs', '{invalid');
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getAllPreferences()).toEqual({});
		});

		it('returns an empty object for a non-object preferences value', () => {
			localStorage.setItem('prefs', JSON.stringify([]));
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getAllPreferences()).toEqual({});
		});

		it('returns an empty object when preferences are stored as JSON null', () => {
			localStorage.setItem('prefs', 'null');
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getAllPreferences()).toEqual({});
		});

		it('returns all stored preferences', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'dark', layer: 42 }));
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getAllPreferences()).toEqual({ theme: 'dark', layer: 42 });
		});
	});

	describe('getPreference', () => {
		it('returns a stored preference', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'dark' }));
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getPreference('theme')).toBe('dark');
		});

		it('returns the default value when a preference is missing', () => {
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getPreference('theme', 'light')).toBe('light');
		});

		it('returns null by default when a preference is missing', () => {
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getPreference('theme')).toBeNull();
		});

		it('returns nullish preference values with the default value', () => {
			localStorage.setItem('prefs', JSON.stringify({ missing: null, theme: undefined }));
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getPreference('missing', 'light')).toBe('light');
			expect(instanceUnderTest.getPreference('theme', 'light')).toBe('light');
		});

		it('does not replace other falsy preference values with the default', () => {
			localStorage.setItem('prefs', JSON.stringify({ count: 0, enabled: false, label: '' }));
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.getPreference('count', 1)).toBe(0);
			expect(instanceUnderTest.getPreference('enabled', true)).toBe(false);
			expect(instanceUnderTest.getPreference('label', 'default')).toBe('');
		});
	});

	describe('savePreference', () => {
		it('stores a new preference', () => {
			const instanceUnderTest = new StorageService();

			instanceUnderTest.savePreference('theme', 'dark');

			expect(instanceUnderTest.getAllPreferences()).toEqual({ theme: 'dark' });
			expect(localStorage.getItem('prefs')).toBe(JSON.stringify({ theme: 'dark' }));
		});

		it('updates an existing preference while preserving others', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'light', layer: 42 }));
			const instanceUnderTest = new StorageService();

			instanceUnderTest.savePreference('theme', 'dark');

			expect(instanceUnderTest.getAllPreferences()).toEqual({ theme: 'dark', layer: 42 });
		});
	});

	describe('resetPreference', () => {
		it('removes an existing preference while preserving others', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'dark', layer: 42 }));
			const instanceUnderTest = new StorageService();

			instanceUnderTest.resetPreference('theme');

			expect(instanceUnderTest.getAllPreferences()).toEqual({ layer: 42 });
			expect(localStorage.getItem('prefs')).toBe(JSON.stringify({ layer: 42 }));
		});

		it('saves unchanged preferences when resetting a missing key', () => {
			localStorage.setItem('prefs', JSON.stringify({ theme: 'dark' }));
			const instanceUnderTest = new StorageService();

			instanceUnderTest.resetPreference('missing');

			expect(instanceUnderTest.getAllPreferences()).toEqual({ theme: 'dark' });
		});
	});

	describe('feature collection', () => {
		const createFeature = (id = 'feature-1') => {
			const geometry = new BaGeometry('POINT(1 2)', new SourceType(SourceTypeName.EWKT));
			return new BaFeature(geometry, id).set('name', 'Test feature');
		};

		it('loads null when no feature collection is stored', () => {
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.loadFeatureCollection()).toBeNull();
		});

		it('loads null from malformed feature collection JSON', () => {
			localStorage.setItem('featCollection', '{invalid');
			const instanceUnderTest = new StorageService();

			expect(instanceUnderTest.loadFeatureCollection()).toBeNull();
		});

		it('saves and loads feature collections', () => {
			const instanceUnderTest = new StorageService();
			const feature = createFeature();
			const featureCollection = { opacity: 0.5, visible: true, features: [feature] };

			instanceUnderTest.saveFeatureCollection(featureCollection);

			expect(localStorage.getItem('featCollection')).toBe(JSON.stringify(featureCollection));

			const restoredCollection = instanceUnderTest.loadFeatureCollection();
			const [restoredFeature] = restoredCollection.features;
			expect(restoredCollection.opacity).toBe(0.5);
			expect(restoredCollection.visible).toBe(true);
			expect(restoredFeature).toBeInstanceOf(BaFeature);
			expect(restoredFeature.id).toBe(feature.id);
			expect(restoredFeature.geometry).toEqual(feature.geometry);
			expect(restoredFeature.getProperties()).toEqual(feature.getProperties());
		});

		it('loads multiple stored features in collection order', () => {
			const instanceUnderTest = new StorageService();
			const features = [createFeature('feature-1'), createFeature('feature-2')];
			const featureCollection = { opacity: 1, visible: false, features };

			instanceUnderTest.saveFeatureCollection(featureCollection);

			const restoredCollection = instanceUnderTest.loadFeatureCollection();
			expect(restoredCollection.features.map((feature) => feature.id)).toEqual(['feature-1', 'feature-2']);
		});

		it('clears a stored feature collection', () => {
			const instanceUnderTest = new StorageService();
			instanceUnderTest.saveFeatureCollection({ features: [createFeature()] });

			instanceUnderTest.clearFeatureCollection();

			expect(localStorage.getItem('featCollection')).toBeNull();
			expect(instanceUnderTest.loadFeatureCollection()).toBeNull();
		});
	});
});
