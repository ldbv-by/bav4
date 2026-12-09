/**
 * @module services/StorageService
 */

import { BaFeature } from '@src/domain/feature';
import { isObject } from '@src/utils/checks';

const Scope_Preferences = 'prefs';
const Scope_FeatureCollection = 'featCollection';

/**
 * @typedef {Object} StoredFeatureCollection
 * @property {number} [opacity] The  `opacity` value (0, 1)
 * @property {boolean} [visible] The `visible` value
 * @property {BaFeature[]} features
 */

/**
 * Provides persistent access to application preferences and feature collections.
 *
 * Data is stored in the browser's local storage as JSON. Preferences are
 * managed individually by key, while feature collections are restored to
 * domain feature objects when loaded.
 *
 * @class
 */
export class StorageService {
	/**
	 * Clears the complete local storage.
	 * @returns {void}
	 */
	clear() {
		localStorage.clear();
	}
	/**
	 * Returns all stored preferences.
	 * @returns {Object<string, *>} all stored preferences
	 */
	getAllPreferences() {
		return this.#load(Scope_Preferences, {});
	}

	/**
	 * Returns a stored preference.
	 * @param {string} key preference key
	 * @param {*} [defaultValue=null] value returned when the preference is not stored
	 * @returns {*} the stored preference or the default value
	 */
	getPreference(key, defaultValue = null) {
		return this.#load(Scope_Preferences, {})[key] ?? defaultValue;
	}

	/**
	 * Stores or updates a preference.
	 * @param {string} key preference key
	 * @param {*} value preference value
	 * @returns {void}
	 */
	savePreference(key, value) {
		const prefs = this.#load(Scope_Preferences, {});
		prefs[key] = value;
		this.#save(Scope_Preferences, prefs);
	}

	/**
	 * Removes a stored preference.
	 * @param {string} key preference key
	 * @returns {void}
	 */
	resetPreference(key) {
		const prefs = this.#load(Scope_Preferences, {});
		delete prefs[key];
		this.#save(Scope_Preferences, prefs);
	}

	/**
	 * Loads the stored feature collection.
	 * @returns {module:services/StorageService~StoredFeatureCollection|null} the stored feature collection or `null`
	 */
	loadFeatureCollection() {
		const featureCollection = this.#load(Scope_FeatureCollection);
		// return result ? result.map((featureAsJson) => BaFeature.fromJSON(featureAsJson)) : result;

		return featureCollection
			? {
					opacity: featureCollection.opacity,
					visible: featureCollection.visible,
					features: featureCollection.features.map((featureAsJson) => BaFeature.fromJSON(featureAsJson))
				}
			: null;
	}

	/**
	 * Stores a feature collection.
	 * @param {module:services/StorageService~StoredFeatureCollection} featureCollection feature collection
	 * @returns {void}
	 */
	saveFeatureCollection(featureCollection) {
		this.#save(Scope_FeatureCollection, featureCollection);
	}

	/**
	 * Removes the stored feature collection.
	 * @returns {void}
	 */
	clearFeatureCollection() {
		this.#clear(Scope_FeatureCollection);
	}

	/**
	 * Loads and parses a value from local storage.
	 * @param {string} scopeId local storage key
	 * @param {*} defaultValue value returned when no value is stored
	 * @returns {*} the parsed value or the default value
	 */
	#load(scopeId, defaultValue = null) {
		const storedValue = localStorage.getItem(scopeId);
		if (storedValue === null) {
			return defaultValue;
		}
		try {
			const value = JSON.parse(storedValue);
			if (value === null) {
				return defaultValue;
			}
			if (isObject(defaultValue) && !Array.isArray(defaultValue)) {
				return isObject(value) && value !== null && !Array.isArray(value) ? value : defaultValue;
			}
			return value;
		} catch {
			return defaultValue;
		}
	}

	/**
	 * Serializes and stores a value in local storage.
	 * @param {string} scopeId local storage key
	 * @param {*} value value to store
	 * @returns {void}
	 */
	#save(scopeId, value) {
		localStorage.setItem(scopeId, JSON.stringify(value));
	}

	/**
	 * Remove a value for a certain scopeId
	 * @param {string} scopeId local storage key
	 */
	#clear(scopeId) {
		localStorage.removeItem(scopeId);
	}
}
