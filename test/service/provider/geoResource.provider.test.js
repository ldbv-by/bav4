import { UnavailableGeoResourceError } from '@src/domain/errors';
import {
	AbstractVectorGeoResource,
	GeoResourceFuture,
	GeoResourceTypes,
	OafGeoResource as StaGeoResource,
	VectorGeoResource,
	VectorSourceType,
	WmsGeoResource
} from '@src/domain/geoResources';
import { SourceType, SourceTypeName, SourceTypeResult, SourceTypeResultStatus } from '@src/domain/sourceType';
import { $injector } from '@src/injection';
import { getBvvAttribution } from '@src/services/provider/attribution.provider';
import {
	_definitionToGeoResource,
	_parseBvvAttributionDefinition,
	getBvvVectorGeoResourceLoaderForUrl,
	getDefaultVectorGeoResourceLoaderForUrl,
	loadBvvGeoResourceById,
	loadBvvGeoResources,
	loadExternalGeoResource
} from '@src/services/provider/geoResource.provider';
import { TestUtils } from '@test/test-utils';

describe('GeoResource provider', () => {
	const configService = {
		getValueAsPath() {}
	};
	const httpService = {
		async get() {}
	};
	const responseInterceptor = () => {};
	const geoResourceService = {
		addOrReplace() {},
		getAuthResponseInterceptorForGeoResource: () => responseInterceptor
	};
	const sourceTypeService = {
		async forUrl() {}
	};
	const importVectorDataService = {
		async forUrl() {}
	};
	const importWmsService = {
		async forUrl() {}
	};
	const importOafService = {
		async forUrl() {}
	};
	const importStaService = {
		async forUrl() {}
	};
	const urlService = {
		proxifyInstant() {}
	};

	beforeEach(() => {
		TestUtils.setupStoreAndDi();
		$injector
			.registerSingleton('ConfigService', configService)
			.registerSingleton('HttpService', httpService)
			.registerSingleton('GeoResourceService', geoResourceService)
			.registerSingleton('SourceTypeService', sourceTypeService)
			.registerSingleton('ImportVectorDataService', importVectorDataService)
			.registerSingleton('ImportWmsService', importWmsService)
			.registerSingleton('ImportOafService', importOafService)
			.registerSingleton('ImportStaService', importStaService)
			.registerSingleton('UrlService', urlService);
	});

	const basicAttribution = {
		copyright: 'copyright'
	};

	const wmsDefinition = {
		id: 'wmsId',
		label: 'wmsLabel',
		url: 'wmsUrl',
		layers: 'wmsLayer',
		format: 'image/png',
		type: 'wms',
		attribution: basicAttribution
	};
	const wmsDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		extraParams: { foo: 'bar' },
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		updateInterval: 100,
		maxSize: [210, 420],
		...wmsDefinition
	};
	const xyzDefinition = { id: 'xyzId', label: 'xyzLabel', urls: 'xyzUrl', type: 'xyz', attribution: basicAttribution };
	const xyzDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		tileGridId: 'tileGridId',
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		updateInterval: 100,
		...xyzDefinition
	};
	const vtDefinition = { id: 'vtId', label: 'vtLabel', url: 'vtStyleUrl', type: 'vt', attribution: basicAttribution };
	const vtDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		updateInterval: 100,
		...vtDefinition
	};
	const oafDefinition = {
		id: 'oafId',
		label: 'oafLabel',
		url: 'oafUrl',
		collectionId: 'oafCollectionId',
		type: 'oaf',
		attribution: basicAttribution
	};
	const oafDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		srid: 4326,
		crs: 'http://www.opengis.net/def/crs/OGC/1.3/CRS84',
		updateInterval: 100,
		limit: 4242,
		filter: 'filterExpr',
		apiLevel: 2,
		clusterParams: { foo: 'bar' },
		baseColor: '#ff0000',
		displayFeatureLabels: true,
		...oafDefinition
	};
	const staDefinition = {
		id: 'oafId',
		label: 'staLabel',
		url: 'staUrl',
		observedPropertyId: 'staObservedPropertyId',
		type: 'sta',
		attribution: basicAttribution
	};
	const staDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		updateInterval: 100,
		limit: 4242,
		maxTotalNumberOfFeatures: 2121,
		filter: 'filterExpr',
		clusterParams: { foo: 'bar' },
		baseColor: '#ff0000',
		displayFeatureLabels: true,
		...staDefinition
	};
	const vectorDefinition = {
		id: 'vectorId',
		label: 'vectorLabel',
		url: 'vectorUrl',
		sourceType: 'kml',
		type: 'vector',
		attribution: basicAttribution
	};
	const vectorDefinitionOptionalProperties = {
		clusterParams: { foo: 'bar' },
		baseColor: '#ff0000',
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		timestamps: ['20001231'],
		displayFeatureLabels: true,
		...vectorDefinition
	};
	const rtVectorDefinition = {
		id: 'rtVectorId',
		label: 'rtVectorLabel',
		url: 'rtVectorUrl',
		sourceType: 'kml',
		type: 'rtvector',
		attribution: basicAttribution
	};
	const rtVectorDefinitionOptionalProperties = {
		clusterParams: { foo: 'bar' },
		baseColor: '#ff0000',
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		authRoles: ['TEST'],
		displayFeatureLabels: true,
		...rtVectorDefinition
	};
	const aggregateDefinition = {
		id: 'xyzId',
		label: 'aggregateLabel',
		geoResourceIds: ['xyzId', 'wmsId'],
		type: 'aggregate',
		attribution: basicAttribution
	};
	const aggregateDefinitionOptionalProperties = {
		background: true,
		opacity: 0.5,
		hidden: true,
		legend: true,
		minZoom: 5,
		maxZoom: 19,
		queryable: false,
		exportable: false,
		...aggregateDefinition
	};

	const validateGeoResourceProperties = (geoResource, definition) => {
		expect(geoResource.id).toBe(definition.id);
		expect(geoResource.label).toBe(definition.label);
		expect(geoResource.opacity).toBe(1.0);
		expect(geoResource.hidden).toBe(false);
		expect(geoResource.legend).toBe(false);
		expect(geoResource.queryable).toBe(true);
		expect(Symbol.keyFor(geoResource.getType())).toBe(definition.type);

		if (geoResource instanceof AbstractVectorGeoResource) {
			expect(geoResource.displayFeatureLabels).toBe(false);
			expect(geoResource.clusterParams).toBeNull();
			expect(geoResource.styleHint).toBeNull();
			expect(geoResource.style).toBeNull();
			expect(geoResource.collaborativeData).toBe(false);
		}
	};

	describe('_definitionToGeoResource', () => {
		beforeEach(() => {
			vi.spyOn(configService, 'getValueAsPath').mockReturnValue('https://backend.url/');
		});

		it('maps a unknown BVV definition to a corresponding GeoResource instance', () => {
			expect(_definitionToGeoResource({ type: 'unknown' })).toBeNull();
		});

		it('maps a WMS BVV definition to a corresponding GeoResource instance', () => {
			const wmsGeoResource = _definitionToGeoResource(wmsDefinition);

			validateGeoResourceProperties(wmsGeoResource, wmsDefinition);
			expect(wmsGeoResource.url).toBe('wmsUrl');
			expect(wmsGeoResource.layers).toBe(wmsDefinition.layers);
			expect(wmsGeoResource.format).toBe(wmsDefinition.format);
			expect(wmsGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(wmsGeoResource._attribution).not.toBeNull();
			expect(wmsGeoResource.maxSize).toBeNull();
		});

		it('maps a WMS BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const wmsGeoResource = _definitionToGeoResource(wmsDefinitionOptionalProperties);

			expect(wmsGeoResource.opacity).toBe(0.5);
			expect(wmsGeoResource.hidden).toBe(true);
			expect(wmsGeoResource.legend).toBe(true);
			expect(wmsGeoResource.minZoom).toBe(5);
			expect(wmsGeoResource.maxZoom).toBe(19);
			expect(wmsGeoResource.extraParams).toEqual({ foo: 'bar' });
			expect(wmsGeoResource.queryable).toBe(false);
			expect(wmsGeoResource.exportable).toBe(false);
			expect(wmsGeoResource.maxSize).toEqual([210, 420]);
			expect(wmsGeoResource.authRoles).toEqual(['TEST']);
			expect(wmsGeoResource.timestamps).toEqual(['20001231']);
			expect(wmsGeoResource.updateInterval).toBe(100);
		});

		it('maps a XYZ BVV definition to a corresponding GeoResource instance', () => {
			const xyzGeoResource = _definitionToGeoResource(xyzDefinition);

			validateGeoResourceProperties(xyzGeoResource, xyzDefinition);
			expect(xyzGeoResource.urls).toBe('xyzUrl');
			expect(xyzGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(xyzGeoResource._attribution).not.toBeNull();
		});

		it('maps a XYZ BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const xyzGeoResource = _definitionToGeoResource(xyzDefinitionOptionalProperties);

			expect(xyzGeoResource.opacity).toBe(0.5);
			expect(xyzGeoResource.hidden).toBe(true);
			expect(xyzGeoResource.legend).toBe(true);
			expect(xyzGeoResource.minZoom).toBe(5);
			expect(xyzGeoResource.maxZoom).toBe(19);
			expect(xyzGeoResource.queryable).toBe(false);
			expect(xyzGeoResource.exportable).toBe(false);
			expect(xyzGeoResource.tileGridId).toBe('tileGridId');
			expect(xyzGeoResource.authRoles).toEqual(['TEST']);
			expect(xyzGeoResource.timestamps).toEqual(['20001231']);
			expect(xyzGeoResource.updateInterval).toBeNull();
		});

		it('maps a VT BVV definition to a corresponding GeoResource instance', () => {
			const vtGeoResource = _definitionToGeoResource(vtDefinition);

			validateGeoResourceProperties(vtGeoResource, vtDefinition);
			expect(vtGeoResource.styleUrl).toBe('vtStyleUrl');
			expect(vtGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(vtGeoResource._attribution).not.toBeNull();
		});

		it('maps a VT BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const vtGeoResource = _definitionToGeoResource(vtDefinitionOptionalProperties);

			expect(vtGeoResource.opacity).toBe(0.5);
			expect(vtGeoResource.hidden).toBe(true);
			expect(vtGeoResource.legend).toBe(true);
			expect(vtGeoResource.minZoom).toBe(5);
			expect(vtGeoResource.maxZoom).toBe(19);
			expect(vtGeoResource.queryable).toBe(false);
			expect(vtGeoResource.exportable).toBe(false);
			expect(vtGeoResource.authRoles).toEqual(['TEST']);
			expect(vtGeoResource.timestamps).toEqual(['20001231']);
			expect(vtGeoResource.updateInterval).toBeNull();
		});

		it('maps a OAF BVV definition to a corresponding GeoResource instance', () => {
			const oafGeoResource = _definitionToGeoResource(oafDefinition);

			validateGeoResourceProperties(oafGeoResource, oafDefinition);
			expect(oafGeoResource.collectionId).toBe('oafCollectionId');
			expect(oafGeoResource.apiLevel).toBe(3);
			expect(oafGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(oafGeoResource._attribution).not.toBeNull();
		});

		it('maps a OAF BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const oafGeoResource = _definitionToGeoResource(oafDefinitionOptionalProperties);

			expect(oafGeoResource.srid).toBe(4326);
			expect(oafGeoResource.crs).toBe('http://www.opengis.net/def/crs/OGC/1.3/CRS84');
			expect(oafGeoResource.opacity).toBe(0.5);
			expect(oafGeoResource.hidden).toBe(true);
			expect(oafGeoResource.legend).toBe(true);
			expect(oafGeoResource.minZoom).toBe(5);
			expect(oafGeoResource.maxZoom).toBe(19);
			expect(oafGeoResource.queryable).toBe(false);
			expect(oafGeoResource.exportable).toBe(false);
			expect(oafGeoResource.authRoles).toEqual(['TEST']);
			expect(oafGeoResource.timestamps).toEqual(['20001231']);
			expect(oafGeoResource.updateInterval).toBe(100);
			expect(oafGeoResource.filter).toBe('filterExpr');
			expect(oafGeoResource.apiLevel).toBe(2);
			expect(oafGeoResource.limit).toBe(4242);
			expect(oafGeoResource.clusterParams).toEqual({ foo: 'bar' });
			expect(oafGeoResource.style.baseColor).toBe('#ff0000');
			expect(oafGeoResource.displayFeatureLabels).toBe(true);
		});

		it('maps a STA BVV definition to a corresponding GeoResource instance', () => {
			const staGeoResource = _definitionToGeoResource(staDefinition);

			validateGeoResourceProperties(staGeoResource, staDefinition);
			expect(staGeoResource.observedPropertyId).toBe('staObservedPropertyId');
			expect(staGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(staGeoResource._attribution).not.toBeNull();
		});

		it('maps a STA BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const staGeoResource = _definitionToGeoResource(staDefinitionOptionalProperties);

			expect(staGeoResource.opacity).toBe(0.5);
			expect(staGeoResource.hidden).toBe(true);
			expect(staGeoResource.legend).toBe(true);
			expect(staGeoResource.minZoom).toBe(5);
			expect(staGeoResource.maxZoom).toBe(19);
			expect(staGeoResource.queryable).toBe(false);
			expect(staGeoResource.exportable).toBe(false);
			expect(staGeoResource.authRoles).toEqual(['TEST']);
			expect(staGeoResource.timestamps).toEqual(['20001231']);
			expect(staGeoResource.updateInterval).toBe(100);
			expect(staGeoResource.filter).toBe('filterExpr');
			expect(staGeoResource.limit).toBe(4242);
			expect(staGeoResource.maxTotalNumberOfFeatures).toBe(2121);
			expect(staGeoResource.clusterParams).toEqual({ foo: 'bar' });
			expect(staGeoResource.style.baseColor).toBe('#ff0000');
			expect(staGeoResource.displayFeatureLabels).toBe(true);
		});

		it('maps a VectorFile BVV definition to a corresponding GeoResource instance', async () => {
			const data = 'data';
			const urlServiceSpy = vi.spyOn(urlService, 'proxifyInstant').mockReturnValue(vectorDefinition.url);
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(data));
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);

			const vectorGeoResourceFuture = _definitionToGeoResource(vectorDefinition);
			const vectorGeoResource = await vectorGeoResourceFuture.get();

			validateGeoResourceProperties(vectorGeoResource, vectorDefinition);
			expect(vectorGeoResource.data).toBe(data);
			expect(vectorGeoResource.sourceType).toBe(Symbol.for(vectorDefinition.sourceType));
			expect(vectorGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(vectorGeoResource._attribution).not.toBeNull();
			expect(urlServiceSpy).toHaveBeenCalledWith(vectorDefinition.url);
			expect(httpServiceSpy).toHaveBeenCalledWith(vectorDefinition.url, { response: [responseInterceptor] });
			expect(vectorGeoResourceFuture.getExpectedType()).toEqual(GeoResourceTypes.VECTOR);
		});

		it('maps a VectorFile BVV definition with optional properties to a corresponding GeoResource instance', async () => {
			const data = 'data';
			const urlServiceSpy = vi.spyOn(urlService, 'proxifyInstant').mockReturnValue(vectorDefinitionOptionalProperties.url);
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(data));
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);

			const vectorGeoResourceFuture = _definitionToGeoResource(vectorDefinitionOptionalProperties);
			const vectorGeoResource = await vectorGeoResourceFuture.get();

			expect(vectorGeoResource.opacity).toBe(0.5);
			expect(vectorGeoResource.hidden).toBe(true);
			expect(vectorGeoResource.legend).toBe(true);
			expect(vectorGeoResource.minZoom).toBe(5);
			expect(vectorGeoResource.maxZoom).toBe(19);
			expect(vectorGeoResource.clusterParams).toEqual({ foo: 'bar' });
			expect(vectorGeoResource.style.baseColor).toBe('#ff0000');
			expect(vectorGeoResource.queryable).toBe(false);
			expect(vectorGeoResource.exportable).toBe(false);
			expect(vectorGeoResource.authRoles).toEqual(['TEST']);
			expect(vectorGeoResource.timestamps).toEqual(['20001231']);
			expect(vectorGeoResource.updateInterval).toBeNull();
			expect(vectorGeoResource.displayFeatureLabels).toBe(true);
			expect(urlServiceSpy).toHaveBeenCalledWith(vectorDefinition.url);
			expect(httpServiceSpy).toHaveBeenCalledWith(vectorDefinition.url, { response: [responseInterceptor] });
			expect(vectorGeoResourceFuture.getExpectedType()).toEqual(GeoResourceTypes.VECTOR);
		});

		it('throws an Error when GeoResourceFuture for a VectorGeoResource cannot be resolved', async () => {
			vi.spyOn(urlService, 'proxifyInstant').mockReturnValue(vectorDefinition.url);
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(null, { status: 404 }));
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);

			await expect(_definitionToGeoResource(vectorDefinition).get()).rejects.toThrow(
				new UnavailableGeoResourceError(`VectorGeoResource for '${vectorDefinition.url}' could not be loaded`, vectorDefinition.id, 404)
			);
		});

		it('maps a RTVectorFile BVV definition to a corresponding GeoResource instance', () => {
			const rtVectorGeoResource = _definitionToGeoResource(rtVectorDefinition);

			validateGeoResourceProperties(rtVectorGeoResource, rtVectorDefinition);
			expect(rtVectorGeoResource.url).toBe(rtVectorDefinition.url);
			expect(rtVectorGeoResource.sourceType).toBe(Symbol.for(vectorDefinition.sourceType));
			expect(rtVectorGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(rtVectorGeoResource._attribution).not.toBeNull();
		});

		it('maps a RTVectorFile BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const rtVectorGeoResource = _definitionToGeoResource(rtVectorDefinitionOptionalProperties);

			expect(rtVectorGeoResource.opacity).toBe(0.5);
			expect(rtVectorGeoResource.hidden).toBe(true);
			expect(rtVectorGeoResource.legend).toBe(true);
			expect(rtVectorGeoResource.minZoom).toBe(5);
			expect(rtVectorGeoResource.maxZoom).toBe(19);
			expect(rtVectorGeoResource.clusterParams).toEqual({ foo: 'bar' });
			expect(rtVectorGeoResource.style.baseColor).toBe('#ff0000');
			expect(rtVectorGeoResource.queryable).toBe(false);
			expect(rtVectorGeoResource.exportable).toBe(false);
			expect(rtVectorGeoResource.authRoles).toEqual(['TEST']);
			expect(rtVectorGeoResource.displayFeatureLabels).toBe(true);
		});

		it('maps a aggregate BVV definition to a corresponding GeoResource instance', () => {
			const aggregateGeoResource = _definitionToGeoResource(aggregateDefinition);

			validateGeoResourceProperties(aggregateGeoResource, aggregateDefinition);
			expect(aggregateGeoResource.geoResourceIds).toEqual(aggregateDefinition.geoResourceIds);
			expect(aggregateGeoResource._attributionProvider).toBe(getBvvAttribution);
			expect(aggregateGeoResource._attribution).not.toBeNull();
		});

		it('maps a aggregate BVV definition with optional properties to a corresponding GeoResource instance', () => {
			const aggregateGeoResource = _definitionToGeoResource(aggregateDefinitionOptionalProperties);

			expect(aggregateGeoResource.opacity).toBe(0.5);
			expect(aggregateGeoResource.hidden).toBe(true);
			expect(aggregateGeoResource.legend).toBe(true);
			expect(aggregateGeoResource.minZoom).toBe(5);
			expect(aggregateGeoResource.maxZoom).toBe(19);
			expect(aggregateGeoResource.queryable).toBe(false);
			expect(aggregateGeoResource.exportable).toBe(false);
		});
	});

	describe('_parseBvvAttributionDefinition', () => {
		it('returns null when basic attribution definition is missing', () => {
			const result = _parseBvvAttributionDefinition({});

			expect(result).toBeNull();
		});

		it('parses a basic attribution definition', () => {
			const attribution = {
				copyright: [
					{
						label: 'label',
						url: 'url'
					}
				],
				description: 'description'
			};
			const result = _parseBvvAttributionDefinition({ attribution });

			expect(result).toEqual(attribution);
		});

		it('parses extended attribution definitions', () => {
			const attributionDefinition = {
				attribution: {
					copyright: [
						{
							label: 'label',
							url: 'url'
						}
					],
					description: 'description'
				},
				extendedAttributions: [
					{},
					{
						copyright: [
							{
								label: 'label1',
								url: 'url1'
							}
						],
						description: 'description1'
					},
					{
						description: 'description2'
					}
				]
			};
			const result = _parseBvvAttributionDefinition(attributionDefinition);

			expect(result.length).toBe(3);
			//completely from basic attribution definition
			expect(result[0]).toEqual({
				copyright: [
					{
						label: 'label',
						url: 'url'
					}
				],
				description: 'description'
			});
			//completely from extended attribution definition
			expect(result[1]).toEqual({
				copyright: [
					{
						label: 'label1',
						url: 'url1'
					}
				],
				description: 'description1'
			});
			//partially from extended attribution definition
			expect(result[2]).toEqual({
				copyright: [
					{
						label: 'label',
						url: 'url'
					}
				],
				description: 'description2'
			});
		});

		it('sets extended attribution properties to NULL when not available', () => {
			const attributionDefinition = {
				attribution: {},
				extendedAttributions: [{}]
			};
			const result = _parseBvvAttributionDefinition(attributionDefinition);

			expect(result.length).toBe(1);
			expect(result[0]).toEqual({
				copyright: null,
				description: null
			});
		});
	});

	describe('loadBvvGeoResources', () => {
		it('loads GeoResources', async () => {
			const backendUrl = 'https://backend.url';
			const expectedArgs0 = `${backendUrl}/georesources/all`;

			const configServiceSpy = vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl + '/');
			const httpServiceSpy = vi
				.spyOn(httpService, 'get')
				.mockResolvedValue(new Response(JSON.stringify([wmsDefinition, xyzDefinition, vectorDefinition, aggregateDefinition])));

			const geoResources = await loadBvvGeoResources();

			expect(configServiceSpy).toHaveBeenCalledWith('BACKEND_URL');
			expect(httpServiceSpy).toHaveBeenCalledWith(expectedArgs0);
			expect(geoResources.length).toBe(4);

			const wmsGeoResource = geoResources[0];
			validateGeoResourceProperties(wmsGeoResource, wmsDefinition);

			const xyzGeoResource = geoResources[1];
			validateGeoResourceProperties(xyzGeoResource, xyzDefinition);

			const geoResourceFutureForVectorGeoResource /** Is's a GeoResourceFuture! */ = geoResources[2];
			validateGeoResourceProperties(geoResourceFutureForVectorGeoResource, { ...vectorDefinition, type: 'future' });

			const aggregateGeoResource = geoResources[3];
			validateGeoResourceProperties(aggregateGeoResource, aggregateDefinition);
		});

		it('logs a warn statement when GeoResource type cannot be resolved', async () => {
			const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const backendUrl = 'https://backend.url';
			vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl);
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(JSON.stringify([{ id: 'someId', type: 'somethingUnknown' }])));

			await loadBvvGeoResources();

			expect(warnSpy).toHaveBeenCalledWith('Could not create a GeoResource  for someId');
		});

		it('rejects when backend request cannot be fulfilled', async () => {
			const backendUrl = 'https://backend.url';
			const expectedArgs0 = backendUrl + 'georesources/all';

			const configServiceSpy = vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl);
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(null, { status: 404 }));

			await expect(loadBvvGeoResources()).rejects.toThrowError('GeoResources could not be loaded');
			expect(configServiceSpy).toHaveBeenCalledWith('BACKEND_URL');
			expect(httpServiceSpy).toHaveBeenCalledWith(expectedArgs0);
		});
	});

	describe('loadBvvGeoResourceById', () => {
		it('loads a GeoResource by id', async () => {
			const backendUrl = 'https://backend.url';
			const expectedArgs0 = `${backendUrl}/georesources/byId/${wmsDefinition.id}`;
			const configServiceSpy = vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl + '/');
			const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(JSON.stringify(wmsDefinition)));

			const future = loadBvvGeoResourceById(wmsDefinition.id);
			const geoResource = await future.get();

			expect(future.id).toBe(wmsDefinition.id);
			expect(future.label).toBeNull();
			expect(configServiceSpy).toHaveBeenCalledWith('BACKEND_URL');
			expect(httpServiceSpy).toHaveBeenCalledWith(expectedArgs0);
			expect(geoResourceServiceSpy).toHaveBeenCalled();
			expect(geoResource.id).toBe(wmsDefinition.id);
		});

		it('rejects when type is unknown', async () => {
			const id = 'foo';
			const backendUrl = 'https://backend.url';
			vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl);
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(JSON.stringify({ id: id, type: 'somethingUnknown' })));
			const future = loadBvvGeoResourceById(id);

			await expect(future.get()).rejects.toThrowError(`GeoResource for id '${id}' could not be loaded`);
		});

		it('rejects when backend request cannot be fulfilled', async () => {
			const id = 'foo';
			const backendUrl = 'https://backend.url';
			vi.spyOn(configService, 'getValueAsPath').mockReturnValue(backendUrl);
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(null, { status: 404 }));
			const future = loadBvvGeoResourceById(id);

			await expect(future.get()).rejects.toThrowError(`GeoResource for id '${id}' could not be loaded`);
		});
	});

	describe('loadExternalGeoResource', () => {
		describe('Vector Url', () => {
			it('loads a GEOJSON GeoResource', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.GEOJSON);
				const geoResourceId = `${url}`;
				const geoResource = new VectorGeoResource(geoResourceId, 'label', VectorSourceType.GEOJSON);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('loads a KML GeoResource', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.KML);
				const geoResourceId = `${url}`;
				const geoResource = new VectorGeoResource(geoResourceId, label, VectorSourceType.GEOJSON);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('KML GeoResource: sets the GeoResource `displayFeatureLabels` when provided', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.KML);
				const geoResourceId = `${url}||${label}||${'true'}`;
				const geoResource = new VectorGeoResource(geoResourceId, 'some label', VectorSourceType.EWKT);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(resolvedGeoResource.displayFeatureLabels).toBe(true);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
			});

			it('loads a GPX GeoResource', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.KML);
				const geoResourceId = `${url}`;
				const geoResource = new VectorGeoResource(geoResourceId, label, VectorSourceType.GPX);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('loads a EWKT GeoResource', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.KML);
				const geoResourceId = `${url}`;
				const geoResource = new VectorGeoResource(geoResourceId, label, VectorSourceType.EWKT);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('sets the GeoResource label when provided', async () => {
				const label = 'label';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.KML);
				const geoResourceId = `${url}||${label}`;
				const geoResource = new VectorGeoResource(geoResourceId, 'some label', VectorSourceType.EWKT);
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importVectorDataServiceSpy = vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(importVectorDataServiceSpy).toHaveBeenCalledWith(url, { sourceType, id: geoResourceId });
			});
		});

		describe('WMS Url', () => {
			it('loads a WMS GeoResource', async () => {
				const label = 'label';
				const layer = 'layer';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.WMS, '1.1.1');
				const geoResourceId = `${url}||${layer}`;
				const geoResource = new WmsGeoResource(geoResourceId, label, url, layer, 'image/png');
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importWmsServiceSpy = vi.spyOn(importWmsService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importWmsServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					layers: [layer],
					ids: [geoResourceId],
					isAuthenticated: false
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('loads an authenticated WMS GeoResource', async () => {
				const label = 'label';
				const layer = 'layer';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.WMS, '1.1.1');
				const geoResourceId = `${url}||${layer}`;
				const geoResource = new WmsGeoResource(geoResourceId, label, url, layer, 'image/png');
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.BAA_AUTHENTICATED, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importWmsServiceSpy = vi.spyOn(importWmsService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importWmsServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					layers: [layer],
					ids: [geoResourceId],
					isAuthenticated: true
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('returns the first GeoResource provided by the ImportService when no layer is available', async () => {
				const label = 'label';
				const layer = 'layer';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.WMS, '1.1.1');
				const geoResourceId = `${url}`;
				const geoResource0 = new WmsGeoResource(geoResourceId, label, url, layer, 'image/png');
				const geoResource1 = new WmsGeoResource('otherGeoResourceId', label, url, 'otherLayer', 'image/png');
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importWmsServiceSpy = vi.spyOn(importWmsService, 'forUrl').mockReturnValue([geoResource0, geoResource1]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource0);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importWmsServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					layers: [],
					ids: [geoResourceId],
					isAuthenticated: false
				});
				expect(importWmsServiceSpy).toHaveBeenCalled();
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('sets the GeoResource label when provided', async () => {
				const label = 'label';
				const layer = 'layer';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.WMS, '1.1.1');
				const geoResourceId = `${url}||${layer}||${label}`;
				const geoResource = new WmsGeoResource(geoResourceId, 'some label', url, layer, 'image/png');
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importWmsService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
			});

			it('throws an error when no WmsGeoResource was created', async () => {
				const layer = 'layer';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.WMS, '1.1.1');
				const geoResourceId = `${url}||${layer}`;
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importWmsService, 'forUrl').mockReturnValue([]);

				const future = loadExternalGeoResource(geoResourceId);

				await expect(future.get()).rejects.toThrowError("Unsupported WMS: 'http://foo.bar'");
			});
		});

		describe('OAF Url', () => {
			it('loads a OAF GeoResource', async () => {
				const label = 'label';
				const collectionId = 'collectionId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.OAF);
				const geoResourceId = `${url}||${collectionId}`;
				const geoResource = new StaGeoResource(geoResourceId, label, url, collectionId);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importOafServiceSpy = vi.spyOn(importOafService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importOafServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					collections: [collectionId],
					ids: [geoResourceId],
					isAuthenticated: false
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('loads an authenticated OAF GeoResource', async () => {
				const label = 'label';
				const collectionId = 'collectionId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.OAF);
				const geoResourceId = `${url}||${collectionId}`;
				const geoResource = new StaGeoResource(geoResourceId, label, url, collectionId);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.BAA_AUTHENTICATED, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importOafServiceSpy = vi.spyOn(importOafService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importOafServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					collections: [collectionId],
					ids: [geoResourceId],
					isAuthenticated: true
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('returns the first GeoResource provided by the ImportService when no collectionId is available', async () => {
				const label = 'label';
				const collectionId = 'collectionId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.OAF);
				const geoResourceId = `${url}`;
				const geoResource0 = new StaGeoResource(geoResourceId, label, url, collectionId);
				const geoResource1 = new StaGeoResource('otherGeoResourceId', label, url, 'otherCollectionId');
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importOafServiceSpy = vi.spyOn(importOafService, 'forUrl').mockReturnValue([geoResource0, geoResource1]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource0);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importOafServiceSpy).toHaveBeenCalledWith(url, { sourceType, collections: [], ids: [geoResourceId], isAuthenticated: false });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('sets the GeoResource label when provided', async () => {
				const label = 'label';
				const collectionId = 'collectionId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.OAF);
				const geoResourceId = `${url}||${collectionId}||${label}`;
				const geoResource = new WmsGeoResource(geoResourceId, 'some label', url, collectionId, 'image/png');
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importOafService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
			});

			it('throws an error when no OafGeoResource was created', async () => {
				const collectionId = 'collectionId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.OAF);
				const geoResourceId = `${url}||${collectionId}`;
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importOafService, 'forUrl').mockReturnValue([]);

				const future = loadExternalGeoResource(geoResourceId);

				await expect(future.get()).rejects.toThrowError("Unsupported OAF: 'http://foo.bar'");
			});
		});

		describe('STA Url', () => {
			it('loads a STA GeoResource', async () => {
				const label = 'label';
				const observedPropertyId = 'observedPropertyId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.STA);
				const geoResourceId = `${url}||${observedPropertyId}`;
				const geoResource = new StaGeoResource(geoResourceId, label, url, observedPropertyId);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importStaServiceSpy = vi.spyOn(importStaService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importStaServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					observedPropertyIds: [observedPropertyId],
					ids: [geoResourceId],
					isAuthenticated: false
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('loads an authenticated STA GeoResource', async () => {
				const label = 'label';
				const observedPropertyId = 'observedPropertyId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.STA);
				const geoResourceId = `${url}||${observedPropertyId}`;
				const geoResource = new StaGeoResource(geoResourceId, label, url, observedPropertyId);
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.BAA_AUTHENTICATED, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importStaServiceSpy = vi.spyOn(importStaService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importStaServiceSpy).toHaveBeenCalledWith(url, {
					sourceType,
					observedPropertyIds: [observedPropertyId],
					ids: [geoResourceId],
					isAuthenticated: true
				});
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('returns the first GeoResource provided by the ImportService when no collectionId is available', async () => {
				const label = 'label';
				const observedPropertyId = 'observedPropertyId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.STA);
				const geoResourceId = `${url}`;
				const geoResource0 = new StaGeoResource(geoResourceId, label, url, observedPropertyId);
				const geoResource1 = new StaGeoResource('otherGeoResourceId', label, url, 'otherCollectionId');
				const sourceTypeServiceSpy = vi
					.spyOn(sourceTypeService, 'forUrl')
					.mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				const geoResourceServiceSpy = vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				const importStaServiceSpy = vi.spyOn(importStaService, 'forUrl').mockReturnValue([geoResource0, geoResource1]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource0);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
				expect(sourceTypeServiceSpy).toHaveBeenCalledWith(url);
				expect(importStaServiceSpy).toHaveBeenCalledWith(url, { sourceType, observedPropertyIds: [], ids: [geoResourceId], isAuthenticated: false });
				expect(geoResourceServiceSpy).toHaveBeenCalled();
			});

			it('sets the GeoResource label when provided', async () => {
				const label = 'label';
				const observedPropertyId = 'observedPropertyId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.STA);
				const geoResourceId = `${url}||${observedPropertyId}||${label}`;
				const geoResource = new WmsGeoResource(geoResourceId, 'some label', url, observedPropertyId, 'image/png');
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importStaService, 'forUrl').mockReturnValue([geoResource]);

				const future = loadExternalGeoResource(geoResourceId);
				const resolvedGeoResource = await future.get();

				expect(future.id).toBe(geoResourceId);
				expect(future.label).toBeNull();
				expect(resolvedGeoResource).toEqual(geoResource);
				expect(resolvedGeoResource.id).toBe(geoResourceId);
				expect(resolvedGeoResource.label).toBe(label);
			});

			it('throws an error when no StaGeoResource was created', async () => {
				const observedPropertyId = 'observedPropertyId';
				const url = 'http://foo.bar';
				const sourceType = new SourceType(SourceTypeName.STA);
				const geoResourceId = `${url}||${observedPropertyId}`;
				vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
				vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
				vi.spyOn(importStaService, 'forUrl').mockReturnValue([]);

				const future = loadExternalGeoResource(geoResourceId);

				await expect(future.get()).rejects.toThrowError("Unsupported STA: 'http://foo.bar'");
			});
		});

		it('throws an error when source type is not supported', async () => {
			const url = 'http://foo.bar';
			const sourceType = new SourceType('FOO');
			const geoResourceId = `${url}`;
			const geoResource = new VectorGeoResource(geoResourceId, 'label', VectorSourceType.EWKT);
			vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OK, sourceType));
			const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
			vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

			const future = loadExternalGeoResource(geoResourceId);

			await expect(future.get()).rejects.toThrowError("Unsupported source type 'FOO'");
		});

		it('throws an error when SourceType status is not OK', async () => {
			const url = 'http://foo.bar';
			const sourceType = new SourceType(SourceTypeName.KML);
			const geoResourceId = `${url}`;
			const geoResource = new VectorGeoResource(geoResourceId, 'label', VectorSourceType.EWKT);
			vi.spyOn(sourceTypeService, 'forUrl').mockResolvedValue(new SourceTypeResult(SourceTypeResultStatus.OTHER, sourceType));
			const geoResourceFuture = new GeoResourceFuture(geoResourceId, async () => geoResource);
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);
			vi.spyOn(importVectorDataService, 'forUrl').mockReturnValue(geoResourceFuture);

			const future = loadExternalGeoResource(geoResourceId);

			await expect(future.get()).rejects.toThrowError('SourceTypeService returns status=OTHER for http://foo.bar');
		});

		it('returns NULL when id does not contain a valid URL', async () => {
			const url = 'foo.bar';
			const geoResourceId = `${url}`;

			const future = loadExternalGeoResource(geoResourceId);

			expect(future).toBeNull();
		});

		it('returns NULL when id does not contain a URL', async () => {
			const geoResourceId = 'some';

			const future = loadExternalGeoResource(geoResourceId);

			expect(future).toBeNull();
		});
	});

	describe('getDefaultVectorGeoResourceLoaderForUrl', () => {
		it('returns an GeoResourceLoader resolving to a VectorGeoResource', async () => {
			const data = 'data';
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(data));
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);

			const vectorGeoResource = await getDefaultVectorGeoResourceLoaderForUrl(
				vectorDefinition.url,
				Symbol.for(vectorDefinition.sourceType),
				vectorDefinition.id,
				vectorDefinition.label
			)();

			expect(vectorGeoResource.id).toBe(vectorDefinition.id);
			expect(vectorGeoResource.label).toBe(vectorDefinition.label);
			expect(vectorGeoResource.data).toBe(data);
			expect(vectorGeoResource.srid).toBe(4326);
			expect(Symbol.keyFor(vectorGeoResource.sourceType)).toBe(vectorDefinition.sourceType);
			expect(httpServiceSpy).toHaveBeenCalledWith(vectorDefinition.url);
		});

		it('returns an GeoResourceLoader resolving to a VectorGeoResource', async () => {
			const data = 'data';
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(data));
			vi.spyOn(geoResourceService, 'addOrReplace').mockImplementation((gr) => gr);

			const vectorGeoResource = await getDefaultVectorGeoResourceLoaderForUrl(vectorDefinition.url, Symbol.for(vectorDefinition.sourceType))();

			expect(vectorGeoResource.id).not.toBeNull();
			expect(vectorGeoResource.label).not.toBeNull();
			expect(vectorGeoResource.data).toBe(data);
			expect(vectorGeoResource.srid).toBe(4326);
			expect(Symbol.keyFor(vectorGeoResource.sourceType)).toBe(vectorDefinition.sourceType);
			expect(httpServiceSpy).toHaveBeenCalledWith(vectorDefinition.url);
		});

		it('returns an GeoResourceLoader throwing an Error when resource is not available', async () => {
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(null, { status: 404 }));

			await expect(getDefaultVectorGeoResourceLoaderForUrl(vectorDefinition.url, vectorDefinition.sourceType, vectorDefinition.id)()).rejects.toThrow(
				new UnavailableGeoResourceError(`VectorGeoResource for '${vectorDefinition.url}' could not be loaded`, vectorDefinition.id, 404)
			);
		});
	});

	describe('getBvvVectorGeoResourceLoaderForUrl', () => {
		it('returns an GeoResourceLoader resolving to a VectorGeoResource', async () => {
			const data = 'data';
			const httpServiceSpy = vi.spyOn(httpService, 'get').mockResolvedValue(new Response(data));
			const urlServiceSpy = vi.spyOn(urlService, 'proxifyInstant').mockReturnValue(vectorDefinition.url);

			const vectorGeoResource = await getBvvVectorGeoResourceLoaderForUrl(
				vectorDefinition.url,
				Symbol.for(vectorDefinition.sourceType),
				vectorDefinition.id,
				vectorDefinition.label
			)();

			expect(vectorGeoResource).toBeInstanceOf(VectorGeoResource);
			expect(vectorGeoResource.id).toBe(vectorDefinition.id);
			expect(vectorGeoResource.label).toBe(vectorDefinition.label);
			expect(vectorGeoResource.data).toBe(data);
			expect(vectorGeoResource.srid).toBe(4326);
			expect(Symbol.keyFor(vectorGeoResource.sourceType)).toBe(vectorDefinition.sourceType);
			expect(urlServiceSpy).toHaveBeenCalled();
			expect(httpServiceSpy).toHaveBeenCalledWith(vectorDefinition.url, { response: [responseInterceptor] });
			expect(urlServiceSpy).toHaveBeenCalledWith(vectorDefinition.url);
		});

		it('returns an GeoResourceLoader throwing an Error when resource is not available', async () => {
			vi.spyOn(httpService, 'get').mockResolvedValue(new Response(null, { status: 404 }));
			vi.spyOn(urlService, 'proxifyInstant').mockReturnValue(vectorDefinition.url);

			await expect(getBvvVectorGeoResourceLoaderForUrl(vectorDefinition.url, vectorDefinition.sourceType, vectorDefinition.id)()).rejects.toThrow(
				new UnavailableGeoResourceError(`VectorGeoResource for '${vectorDefinition.url}' could not be loaded`, vectorDefinition.id, 404)
			);
		});
	});
});
