/**
 * @module domain/geometry
 */

import { isString } from '../utils/checks';
import { SourceType, SourceTypeName } from './sourceType';

/**
 * A "framework-neutral" geometry in the BA context.
 * The actual geometry is encoded as the specified SourceType or `null` if it is unknown (in that case a consumer can use the `SourceTypeService`  for determination).
 */
export class BaGeometry {
	#data;
	#sourceType;
	/**
	 *
	 * @param {String|object} data The data of this geometry (Note: type `object` is only allowed in case of sourceType == `SourceType.GeoJSON`)
	 * @param {SourceType} sourceType The source type of this geometry.
	 */
	constructor(data, sourceType) {
		if (!(sourceType instanceof SourceType)) {
			throw new Error('<sourceType> must be a SourceType');
		}
		if (sourceType && !BaGeometry.SupportedVectorSourceTypes.includes(sourceType.name)) {
			throw new Error(`Unsupported source type: ${sourceType.name.toString()}`);
		}
		if (!isString(data) && sourceType.name !== SourceTypeName.GEOJSON) {
			throw new Error('<data> must be a String');
		}
		this.#data = isString(data) ? data : JSON.stringify(data);
		this.#sourceType = sourceType;
	}

	get data() {
		return this.#data;
	}

	get sourceType() {
		return this.#sourceType;
	}

	/**
	 * Serializes this geometry and its source type.
	 * @returns {{data: string, sourceType: {name: string, version: string|null, srid: number|null}}}
	 */
	toJSON() {
		return {
			data: this.#data,
			sourceType: {
				name: this.#sourceType.name,
				version: this.#sourceType.version,
				srid: this.#sourceType.srid
			}
		};
	}

	/**
	 * Creates a geometry from its serialized representation.
	 * @param {object|string} json serialized geometry object or JSON text
	 * @returns {BaGeometry}
	 */
	static fromJSON(json) {
		const value = isString(json) ? JSON.parse(json) : json;
		const data = value.data ?? value._data;
		const sourceType = value.sourceType ?? value._sourceType;

		if (isString(sourceType)) {
			return new BaGeometry(data, new SourceType(sourceType));
		}

		const restoredSourceType =
			sourceType instanceof SourceType
				? sourceType
				: new SourceType(
						sourceType.name ?? sourceType._name,
						sourceType.version ?? sourceType._version ?? null,
						sourceType.srid ?? sourceType._srid ?? null
					);

		return new BaGeometry(data, restoredSourceType);
	}

	/**
	 * Returns an Array of all supported vector source type names.
	 * @return {Readonly<Array<SourceTypeName>>}
	 */
	static get SupportedVectorSourceTypes() {
		return Object.freeze([SourceTypeName.EWKT, SourceTypeName.GEOJSON, SourceTypeName.GPX, SourceTypeName.KML]);
	}
}
