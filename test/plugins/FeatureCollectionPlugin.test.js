import { BaFeature } from '@src/domain/feature.js';
import { BaGeometry } from '@src/domain/geometry.js';
import { FEATURE_COLLECTION_GEORESOURCE_ID, VectorGeoResource } from '@src/domain/geoResources.js';
import { SourceType } from '@src/domain/sourceType.js';
import { $injector } from '@src/injection/index.js';
import { FEATURE_COLLECTION_LAYER_ID, FeatureCollectionPlugin } from '@src/plugins/FeatureCollectionPlugin.js';
import { getAttributionForLocallyImportedOrCreatedGeoResource } from '@src/services/provider/attribution.provider.js';
import { addFeatures, clearFeatures } from '@src/store/featureCollection/featureCollection.action.js';
import { featureCollectionReducer } from '@src/store/featureCollection/featureCollection.reducer.js';
import { modifyLayer, removeLayer, setReady } from '@src/store/layers/layers.action.js';
import { createDefaultLayer, layersReducer } from '@src/store/layers/layers.reducer.js';
import { TestUtils } from '@test/test-utils.js';
import { vi } from 'vitest';

describe('FeatureCollectionPlugin', () => {
	const geoResourceService = {
		addOrReplace: () => {}
	};

	const storageService = {
		saveFeatureCollection: () => {},
		loadFeatureCollection: () => {},
		clearFeatureCollection: () => {}
	};

	const setup = (state) => {
		const store = TestUtils.setupStoreAndDi(state, {
			featureCollection: featureCollectionReducer,
			layers: layersReducer
		});
		$injector
			.registerSingleton('GeoResourceService', geoResourceService)
			.registerSingleton('StorageService', storageService)
			.registerSingleton('TranslationService', { translate: (key) => key });
		return store;
	};

	describe('_getCurrentLayerProps', () => {
		it('returns properties from the active feature collection layer', () => {
			setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const store = {
				getState: () => ({
					layers: {
						active: [{ id: FEATURE_COLLECTION_LAYER_ID, visible: false, opacity: 0 }]
					}
				})
			};

			expect(instanceUnderTest._getCurrentLayerProps(store)).toEqual({ visible: false, opacity: 0 });
		});

		it('falls back to stored feature collection properties when the layer is not active', () => {
			setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const store = {
				getState: () => ({
					layers: {
						active: [{ id: 'another-layer', visible: true, opacity: 1 }]
					}
				})
			};
			const loadFeatureCollectionSpy = vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue({ visible: false, opacity: 0.4 });

			expect(instanceUnderTest._getCurrentLayerProps(store)).toEqual({ visible: false, opacity: 0.4 });

			loadFeatureCollectionSpy.mockRestore();
		});

		it('defaults missing properties when only persisted settings are available', () => {
			setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const store = { getState: () => ({ layers: { active: [] } }) };
			const loadFeatureCollectionSpy = vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue({ visible: false });

			expect(instanceUnderTest._getCurrentLayerProps(store)).toEqual({ visible: false, opacity: 1 });

			loadFeatureCollectionSpy.mockRestore();
		});

		it('uses default properties when neither an active layer nor stored collection exists', () => {
			setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const store = { getState: () => ({ layers: { active: [] } }) };
			const loadFeatureCollectionSpy = vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue(null);

			expect(instanceUnderTest._getCurrentLayerProps(store)).toEqual({ visible: true, opacity: 1 });

			loadFeatureCollectionSpy.mockRestore();
		});
	});

	describe('when StorageService initially returns a stored feature-collection', () => {
		it('adds the collection to the featureCollection s-o-s', async () => {
			const store = setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const feature0 = new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id1');
			const feature1 = new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id2');
			vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue({
				visible: false,
				opacity: 0.5,
				features: [feature0, feature1]
			});
			const geoResourceServiceAddOrReplaceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation(() => {});
			await instanceUnderTest.register(store);

			expect(store.getState().featureCollection.entries).toHaveLength(0);

			setReady();

			expect(store.getState().featureCollection.entries).toHaveLength(2);
			expect(store.getState().layers.active).toHaveLength(1);
			expect(store.getState().layers.active[0].id).toBe(FEATURE_COLLECTION_LAYER_ID);
			expect(store.getState().layers.active[0].visible).toBe(false);
			expect(store.getState().layers.active[0].opacity).toBe(0.5);
			expect(store.getState().layers.active[0].constraints.cloneable).toBe(false);
			expect(store.getState().layers.active[0].props.featureCount).toBe(2);
			expect(geoResourceServiceAddOrReplaceSpy).toHaveBeenCalledWith(
				new VectorGeoResource(FEATURE_COLLECTION_GEORESOURCE_ID, `global_featureCollection_layer_label`)
					.setFeatures([feature0, feature1])
					.markAsLocalData(true)
					.setHidden(true)
					.setDescription('global_featureCollection_georesource_desc')
					.setAttributionProvider(getAttributionForLocallyImportedOrCreatedGeoResource)
			);
		});
	});

	describe('when layer properties of a feature-collection layer changes', () => {
		it('calls the StorageService and updates the stored feature-collection', async () => {
			const store = setup({
				layers: {
					active: [createDefaultLayer(FEATURE_COLLECTION_LAYER_ID)]
				},
				featureCollection: {
					entries: [new BaFeature(new BaGeometry('data', SourceType.forGpx()), 'id')]
				}
			});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const feature0 = new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id1');
			const feature1 = new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id2');
			vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue({
				visible: false,
				opacity: 0.5,
				features: [feature0, feature1]
			});
			const storageServiceSpy = vi.spyOn(storageService, 'saveFeatureCollection');
			await instanceUnderTest.register(store);

			modifyLayer(FEATURE_COLLECTION_LAYER_ID, { visible: true, opacity: 0.2 });

			expect(storageServiceSpy).toHaveBeenCalledExactlyOnceWith(
				expect.objectContaining({ visible: true, opacity: 0.2, features: expect.any(Array) })
			);
		});
	});

	describe('when layer properties of any other layer changes', () => {
		it('does nothing', async () => {
			const store = setup({
				layers: {
					active: [createDefaultLayer('foo')]
				},
				featureCollection: {
					entries: [new BaFeature(new BaGeometry('data', SourceType.forGpx()), 'id')]
				}
			});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const feature0 = new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id1');
			const feature1 = new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id2');
			vi.spyOn(storageService, 'loadFeatureCollection').mockReturnValue({
				visible: false,
				opacity: 0.5,
				features: [feature0, feature1]
			});
			const storageServiceSpy = vi.spyOn(storageService, 'saveFeatureCollection');
			await instanceUnderTest.register(store);

			modifyLayer('foo', { visible: true, opacity: 0.2 });

			expect(storageServiceSpy).not.toHaveBeenCalled();
		});
	});

	describe('when featureCollection `entries` property changes', () => {
		it('removes an existing feature-collection layer and calls the StorageService', async () => {
			const store = setup({
				layers: {
					active: [createDefaultLayer(FEATURE_COLLECTION_LAYER_ID)]
				},
				featureCollection: {
					entries: [new BaFeature(new BaGeometry('data', SourceType.forGpx()), 'id')]
				}
			});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const storageServiceSpy = vi.spyOn(storageService, 'clearFeatureCollection');
			await instanceUnderTest.register(store);

			expect(store.getState().layers.active).toHaveLength(1);

			clearFeatures();

			expect(store.getState().layers.active).toHaveLength(0);
			expect(storageServiceSpy).toHaveBeenCalledOnce();
		});

		it('preserves existing features', async () => {
			const store = setup({
				featureCollection: {
					entries: [new BaFeature(new BaGeometry('data', SourceType.forGpx()), 'id0')]
				}
			});
			const instanceUnderTest = new FeatureCollectionPlugin();
			const storageServiceSpy = vi.spyOn(storageService, 'saveFeatureCollection');
			await instanceUnderTest.register(store);

			addFeatures([
				new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id1'),
				new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id2')
			]);

			expect(store.getState().featureCollection.entries).toHaveLength(3);
			expect(storageServiceSpy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ visible: true, opacity: 1, features: expect.any(Array) }));
		});

		it('adds a GeoResource for each feature and adds the feature-collection layer', async () => {
			const store = setup({});
			const instanceUnderTest = new FeatureCollectionPlugin();
			await instanceUnderTest.register(store);
			const feature0 = new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id0');
			const feature1 = new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id1');
			const geoResourceServiceAddOrReplaceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation(() => {});

			addFeatures([feature0, feature1]);

			expect(store.getState().layers.active).toHaveLength(1);
			expect(store.getState().layers.active[0].id).toBe(FEATURE_COLLECTION_LAYER_ID);
			expect(store.getState().layers.active[0].constraints.cloneable).toBe(false);
			expect(store.getState().layers.active[0].props.featureCount).toBe(2);
			expect(geoResourceServiceAddOrReplaceSpy).toHaveBeenCalledWith(
				new VectorGeoResource(FEATURE_COLLECTION_GEORESOURCE_ID, `global_featureCollection_layer_label`)
					.setFeatures([feature0, feature1])
					.markAsLocalData(true)
					.setHidden(true)
					.setDescription('global_featureCollection_georesource_desc')
					.setAttributionProvider(getAttributionForLocallyImportedOrCreatedGeoResource)
			);
		});
	});

	describe('when layers `removed` property changes', () => {
		describe('and the feature collection layer is removed', () => {
			it('clears the feature collection and calls the StorageService', async () => {
				const store = setup({});
				const storageServiceSpy = vi.spyOn(storageService, 'clearFeatureCollection');
				const instanceUnderTest = new FeatureCollectionPlugin();
				await instanceUnderTest.register(store);
				addFeatures([
					new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id0'),
					new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id1')
				]);

				expect(store.getState().featureCollection.entries).toHaveLength(2);

				removeLayer(FEATURE_COLLECTION_LAYER_ID);

				expect(store.getState().featureCollection.entries).toHaveLength(0);
				expect(storageServiceSpy).toHaveBeenCalledOnce();
			});
		});

		describe('and any other layer is removed', () => {
			it('does nothing', async () => {
				const layerId = 'someLayer';
				const store = setup({
					layers: {
						active: [createDefaultLayer(layerId)]
					}
				});
				const storageServiceSpy = vi.spyOn(storageService, 'clearFeatureCollection');
				const instanceUnderTest = new FeatureCollectionPlugin();
				await instanceUnderTest.register(store);
				addFeatures([
					new BaFeature(new BaGeometry('data0', SourceType.forGpx()), 'id0'),
					new BaFeature(new BaGeometry('data1', SourceType.forGpx()), 'id1')
				]);

				expect(store.getState().featureCollection.entries).toHaveLength(2);

				removeLayer(layerId);

				expect(store.getState().featureCollection.entries).toHaveLength(2);
				expect(storageServiceSpy).not.toHaveBeenCalled();
			});
		});
	});
});
