import { BaFeature } from '@src/domain/feature';
import { BaGeometry } from '@src/domain/geometry';
import { SourceType, SourceTypeName } from '@src/domain/sourceType';
import { StyleHint } from '@src/domain/styles';

describe('Feature', () => {
	it('provides a constructor and getters for properties', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT));
		const feature = new BaFeature(geometry, 'id');

		expect(feature.geometry).toEqual(geometry);
		expect(feature.id).toBe('id');
		expect(feature.styleHint).toBeNull();
	});

	it('check the constructors arguments', () => {
		expect(() => new BaFeature('data')).toThrowError('<geometry> must be a Geometry');
		expect(() => new BaFeature(new BaGeometry('data', new SourceType(SourceTypeName.GPX)))).toThrowError('<id> must be a String');
	});

	it('provides set, get and remove methods for properties', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT));
		const feature = new BaFeature(geometry, 'id');

		expect(feature.getProperties()).toEqual({});

		feature.set('foo', 'bar').set('foo', 'bar1').set(123, 123);

		expect(feature.get('foo')).toBe('bar1');
		expect(feature.get('unknown')).toBeNull();
		expect(feature.get(123)).toBeNull();
		expect(feature.getProperties()).toEqual({ foo: 'bar1' });

		feature.remove('foo').remove(123);
		expect(feature.getProperties()).toEqual({});
	});

	it('provides set, get and check methods for a StyleHint', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT));
		const feature = new BaFeature(geometry, 'id');

		expect(feature.hasStyleHint()).toBe(false);

		feature.setStyleHint(null);

		expect(feature.hasStyleHint()).toBe(false);

		feature.setStyleHint(StyleHint.HIGHLIGHT);

		expect(feature.hasStyleHint()).toBe(true);
		expect(feature.styleHint).toBe(StyleHint.HIGHLIGHT);

		feature.setStyleHint(undefined);

		expect(feature.styleHint).toBe(StyleHint.HIGHLIGHT);
	});

	it('provides set, get and check methods for a Style', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT));
		const feature = new BaFeature(geometry, 'id');

		expect(feature.hasStyle()).toBe(false);

		feature.setStyle(null);

		expect(feature.hasStyle()).toBe(false);

		feature.setStyle({ baseColor: '#ff0000' });

		expect(feature.hasStyle()).toBe(true);
		expect(feature.style).toEqual({ baseColor: '#ff0000' });

		feature.setStyle(undefined);

		expect(feature.style).toEqual({ baseColor: '#ff0000' });
	});

	it('serializes and deserializes a feature', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT, null, 3857));
		const feature = new BaFeature(geometry, 'id').set('foo', 'bar').setStyleHint(StyleHint.HIGHLIGHT).setStyle({ baseColor: '#ff0000' });

		const json = feature.toJSON();
		const restored = BaFeature.fromJSON(json);

		expect(json).toEqual({
			id: 'id',
			geometry: geometry.toJSON(),
			styleHint: StyleHint.HIGHLIGHT,
			style: { baseColor: '#ff0000' },
			properties: { foo: 'bar' }
		});
		expect(restored.id).toBe(feature.id);
		expect(restored.geometry).toEqual(feature.geometry);
		expect(restored.styleHint).toBe(feature.styleHint);
		expect(restored.style).toEqual(feature.style);
		expect(restored.getProperties()).toEqual(feature.getProperties());
	});

	it('deserializes a feature from JSON text', () => {
		const feature = new BaFeature(new BaGeometry('data', new SourceType(SourceTypeName.GPX)), 'id');

		const restored = BaFeature.fromJSON(JSON.stringify(feature));

		expect(restored.id).toBe('id');
		expect(restored.geometry).toEqual(feature.geometry);
		expect(restored.getProperties()).toEqual({});
	});

	it('deserializes legacy feature fields', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.EWKT));
		const restored = BaFeature.fromJSON({
			_id: 'legacy-id',
			_geometry: geometry.toJSON(),
			_styleHint: StyleHint.HIGHLIGHT,
			_style: { baseColor: '#00ff00' },
			_properties: { name: 'Legacy feature' }
		});

		expect(restored.id).toBe('legacy-id');
		expect(restored.geometry).toEqual(geometry);
		expect(restored.styleHint).toBe(StyleHint.HIGHLIGHT);
		expect(restored.style).toEqual({ baseColor: '#00ff00' });
		expect(restored.getProperties()).toEqual({ name: 'Legacy feature' });
	});

	it('defaults to empty properties when serialized properties are null', () => {
		const geometry = new BaGeometry('data', new SourceType(SourceTypeName.GPX));
		const restored = BaFeature.fromJSON({
			id: 'id',
			geometry: geometry.toJSON(),
			properties: null,
			_properties: null
		});

		expect(restored.getProperties()).toEqual({});
	});
});
