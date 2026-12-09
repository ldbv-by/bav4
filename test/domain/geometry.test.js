import { BaGeometry } from '@src/domain/geometry';
import { SourceType, SourceTypeName } from '@src/domain/sourceType';

describe('Geometry', () => {
	it('provides a constructor and getters for properties', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.GPX));

		expect(geometry.data).toBe('data');
		expect(geometry.sourceType).toEqual(new SourceType(SourceTypeName.GPX));
	});

	it('provides a constructor that stringifies a GeoJSON', () => {
		const json = { foo: 'bar' };
		const geometry = new BaGeometry(json, new SourceType(SourceTypeName.GEOJSON));

		expect(geometry.data).toBe(JSON.stringify(json));
		expect(geometry.sourceType).toEqual(new SourceType(SourceTypeName.GEOJSON));
	});

	it('check the constructors arguments', () => {
		expect(() => new BaGeometry('data', new SourceType(SourceTypeName.WMS))).toThrowError('Unsupported source type: wms');
		expect(() => new BaGeometry('data')).toThrowError('<sourceType> must be a SourceType');
		expect(() => new BaGeometry(123, new SourceType(SourceTypeName.GPX))).toThrowError('<data> must be a String');
	});

	describe('serialization', () => {
		it('serializes and deserializes geometry', () => {
			const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT, null, 3857));

			expect(geometry.toJSON()).toEqual({
				data: 'data',
				sourceType: { name: SourceTypeName.EWKT, version: null, srid: 3857 }
			});
			expect(BaGeometry.fromJSON(geometry.toJSON())).toEqual(geometry);
		});

		it('deserializes geometry from JSON text', () => {
			const geometry = new BaGeometry('data', new SourceType(SourceTypeName.GPX));

			expect(BaGeometry.fromJSON(JSON.stringify(geometry))).toEqual(geometry);
		});

		it('deserializes geometry with a source type name', () => {
			const geometry = BaGeometry.fromJSON({ data: 'data', sourceType: SourceTypeName.GPX });

			expect(geometry.sourceType).toEqual(new SourceType(SourceTypeName.GPX));
		});

		it('deserializes legacy serialized field names', () => {
			const geometry = BaGeometry.fromJSON({
				_data: 'data',
				_sourceType: { _name: SourceTypeName.EWKT, _version: '1.0', _srid: 3857 }
			});

			expect(geometry.toJSON()).toEqual({
				data: 'data',
				sourceType: { name: SourceTypeName.EWKT, version: '1.0', srid: 3857 }
			});
		});

		it('reuses an existing SourceType instance', () => {
			const sourceType = new SourceType(SourceTypeName.GPX, '1.1', 4326);

			expect(BaGeometry.fromJSON({ data: 'data', sourceType }).sourceType).toBe(sourceType);
		});
	});

	describe('static SupportedVectorSourceTypes', () => {
		it('provides an array of all supported vector SourceTypeName', () => {
			expect(Object.isFrozen(BaGeometry.SupportedVectorSourceTypes)).toBe(true);
			expect(BaGeometry.SupportedVectorSourceTypes).toEqual([SourceTypeName.EWKT, SourceTypeName.GEOJSON, SourceTypeName.GPX, SourceTypeName.KML]);
		});
	});
});
