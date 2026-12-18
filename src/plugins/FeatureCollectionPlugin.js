/**
 * @module plugins/FeatureCollectionPlugin
 */

import { FEATURE_COLLECTION_GEORESOURCE_ID, VectorGeoResource } from '../domain/geoResources';
import { $injector } from '../injection/index';
import { getAttributionForLocallyImportedOrCreatedGeoResource } from '../services/provider/attribution.provider';
import { addFeatures, clearFeatures } from '../store/featureCollection/featureCollection.action';
import { addLayer, removeLayer } from '../store/layers/layers.action';
import { observe } from '../utils/storeUtils';
import { BaPlugin } from './BaPlugin';

/**
 * Id of the layer used for the visualization of a feature collection
 */
export const FEATURE_COLLECTION_LAYER_ID = 'feature_collection_layer';

/**
 *  This plugin observes the "featureCollection" slice-of-state.
 * @author taulinger
 */
export class FeatureCollectionPlugin extends BaPlugin {
	#geoResourceService;
	#translationService;
	#storageService;
	constructor() {
		super();
		const {
			GeoResourceService: geoResourceService,
			TranslationService,
			StorageService
		} = $injector.inject('GeoResourceService', 'TranslationService', 'StorageService');

		this.#geoResourceService = geoResourceService;
		this.#translationService = TranslationService;
		this.#storageService = StorageService;
	}
	/**
	 * @override
	 * @param {Store} store
	 */
	async register(store) {
		const translate = (key) => this.#translationService.translate(key);
		let ignoreLayerRemoval = false;
		const onEntriesChanged = (entries, layerProps) => {
			/**
			 * Currently an ol Layer won't be update when the backing GeoResource changed.
			 * Therefore we update the map by removing and re-adding the layer,
			 */
			ignoreLayerRemoval = true;

			const { visible, opacity } = layerProps;

			removeLayer(FEATURE_COLLECTION_LAYER_ID);
			if (entries.length > 0) {
				this.#geoResourceService.addOrReplace(
					new VectorGeoResource(FEATURE_COLLECTION_GEORESOURCE_ID, `${translate('global_featureCollection_layer_label')}`)
						.setFeatures(entries)
						.markAsLocalData(true)
						.setHidden(true)
						.setDescription(`${translate('global_featureCollection_georesource_desc')}`)
						.setAttributionProvider(getAttributionForLocallyImportedOrCreatedGeoResource)
				);
				addLayer(FEATURE_COLLECTION_LAYER_ID, {
					geoResourceId: FEATURE_COLLECTION_GEORESOURCE_ID,
					visible,
					opacity,
					constraints: { cloneable: false },
					props: { featureCount: entries.length }
				});
			}
			ignoreLayerRemoval = false;

			// sync storage
			if (entries.length > 0) {
				this.#storageService.saveFeatureCollection({ visible, opacity, features: [...entries] });
			} else {
				this.#storageService.clearFeatureCollection();
			}
		};

		observe(
			store,
			(state) => state.featureCollection.entries,
			(entries) => onEntriesChanged(entries, this._getCurrentLayerProps(store))
		);

		const onLayerRemoved = (eventLike) => {
			if ([FEATURE_COLLECTION_LAYER_ID].some((id) => eventLike.payload.includes(id)) && !ignoreLayerRemoval) {
				clearFeatures();
			}
		};

		observe(
			store,
			(state) => state.layers.removed,
			(eventLike) => onLayerRemoved(eventLike)
		);

		const onLayersChanged = (layers) => {
			const layer = layers.find((l) => l.id === FEATURE_COLLECTION_LAYER_ID);
			if (layer) {
				const featureCollection = this.#storageService.loadFeatureCollection();
				if (featureCollection) {
					const { visible, opacity } = layer;
					this.#storageService.saveFeatureCollection({ ...featureCollection, visible, opacity });
				}
			}
		};

		observe(
			store,
			(state) => state.layers.active,
			(active) => onLayersChanged(active)
		);

		const featureCollection = this.#storageService.loadFeatureCollection();
		if (featureCollection) {
			observe(
				store,
				(state) => state.layers.ready,
				(ready) => addFeatures(featureCollection.features)
			);
		}
	}

	_getCurrentLayerProps(store) {
		const layer = store.getState().layers.active.find((l) => l.id === FEATURE_COLLECTION_LAYER_ID);
		const { visible = true, opacity = 1 } = layer ?? this.#storageService.loadFeatureCollection() ?? {};

		return { visible, opacity };
	}
}
