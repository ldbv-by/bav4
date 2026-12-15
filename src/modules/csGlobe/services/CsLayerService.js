/**
 * @module modules/csGlobe/services/CsLayerService
 */

import { Request as CesiumRequest, ImageryLayer, Resource, UrlTemplateImageryProvider, WebMapServiceImageryProvider } from '@cesium/engine';
import { UnavailableGeoResourceError } from '@src/domain/errors';
import { GeoResourceAuthenticationType, GeoResourceTypes } from '@src/domain/geoResources';
import { $injector } from '@src/injection';
import { requestBlobBAA, requestBlobWithAuthInterceptor } from '@src/services/provider/blobRequest.provider';

const Default_WMS_Version = '1.1.1';
const Default_WMS_TileWidth = 512;
const Default_WMS_TileHeight = 512;

/**
 * Converts a GeoResource to a ol layer instance.
 * @class
 * @author herrmutig
 */
export class CsLayerService {
	constructor() {}

	/**
	 *
	 * @param {string} layerId layerId
	 * @param {GeoResource} geoResource
	 * @param {Viewer} csViewer
	 * @throws UnavailableGeoResourceError
	 * @returns ImageryLayer
	 */
	toCsLayers(layerId, geoResource, csViewer) {
		const { GeoResourceService: geoResourceService, BaaCredentialService: baaCredentialService } = $injector.inject(
			'GeoResourceService',
			'BaaCredentialService'
		);

		const imageryLayerAsProxy = (geoResource, imageryLayer) => {
			const proxy = new Proxy(imageryLayer, {
				get: function () {
					return Reflect.get(...arguments);
				}
			});
			proxy.id = layerId;
			proxy.geoResourceId = geoResource.id;
			return proxy;
		};

		// const { minZoom, maxZoom, opacity } = geoResource;

		/**
		 * Here we just check if a BA-authenticated GeoResource can access its credentials.
		 * Note: This does not mean that the concrete loader of the GeoResource actually supports BAA.
		 */
		const credential = baaCredentialService.get(geoResource.url);
		if (geoResource.authenticationType === GeoResourceAuthenticationType.BAA && geoResource.url) {
			if (!credential) {
				throw new UnavailableGeoResourceError(
					`No credential available for GeoResource with id '${geoResource.id}' and url '${geoResource.url}'`,
					geoResource.id
				);
			}
		}

		switch (geoResource.getType()) {
			case GeoResourceTypes.FUTURE: {
				// in that case we return a placeholder layer
				//	return new CsLayer(geoResource.id, new ImageryLayer());
				break;
			}
			case GeoResourceTypes.WMS: {
				const wmsImageryProvider = this._createWebMapServiceImageryProvider(
					{
						url: geoResource.url,
						layers: geoResource.layers,
						tileWidth: Default_WMS_TileWidth,
						tileHeight: Default_WMS_TileHeight,
						parameters: {
							format: geoResource.format,
							version: Default_WMS_Version,
							transparent: true, // enforces to treat alpha channel of non-opaque wms as transparent
							...geoResource.extraParams
						}
					},
					geoResource.id,
					credential
				);

				/*
				switch (geoResource.authenticationType) {
					case GeoResourceAuthenticationType.BAA: {
						imageWmsSource.setImageLoadFunction(
							this._imageLoadFunctionProvider(geoResource.id, baaCredentialService.get(geoResource.url), geoResource.maxSize)
						);
						break;
					}
					default: {
						imageWmsSource.setImageLoadFunction(this._imageLoadFunctionProvider(geoResource.id, null, geoResource.maxSize));
					}
				} */

				// this._registerUpdateIntervalHandler(layer, geoResource, olMap);
				return [imageryLayerAsProxy(geoResource, new ImageryLayer(wmsImageryProvider))];
			}
			case GeoResourceTypes.XYZ: {
				const buildSubDomainPattern = (urls) => {
					const urlArray = Array.isArray(urls) ? urls : [urls];
					const subdomain_keyword = '{s}';
					const subdomains = Array.from(
						new Set(
							urlArray.map((url) => {
								const domain = url.split('://')[1].split('/')[0];
								return domain.split('.')[0];
							})
						)
					);

					return { pattern: urlArray[0].replace(subdomains[0], subdomain_keyword), subdomains: subdomains };
				};
				const subDomainPattern = buildSubDomainPattern(geoResource.urls);
				const urlTemplateProvider = this._createUrlTemplateImageryProvider({
					url: subDomainPattern.pattern,
					hasAlphaChannel: true,
					subdomains: subDomainPattern.subdomains
				});

				return [imageryLayerAsProxy(geoResource, new ImageryLayer(urlTemplateProvider))];
			}
			case GeoResourceTypes.AGGREGATE: {
				const csLayers = geoResource.geoResourceIds.flatMap((id) => this.toCsLayers(layerId, geoResourceService.byId(id), csViewer));
				return csLayers;
			}

			/*	case GeoResourceTypes.VECTOR:
			case GeoResourceTypes.STA:
			case GeoResourceTypes.OAF: {
				const vectorLayer = vectorLayerService.createLayer(id, geoResource, olMap);
				return this._registerUpdateIntervalHandler(vectorLayer, geoResource, olMap);
			}
			case GeoResourceTypes.RT_VECTOR: {
				return rtVectorLayerService.createLayer(id, geoResource, olMap);
			}

			case GeoResourceTypes.VT: {
				return new MapLibreLayer({
					id: id,
					geoResourceId: geoResource.id,
					opacity: opacity,
					minZoom: minZoom ?? undefined,
					maxZoom: maxZoom ?? undefined,
					mapLibreOptions: {
						style: geoResource.styleUrl
					}
				});
			}
 */
		}
		throw new Error(`GeoResource type "${geoResource.getType().description}" currently not supported`);
	}

	/**
	 *
	 * @param {WebMapServiceImageryProvider.ConstructorOptions} options
	 * @returns WebMapServiceImageryService
	 */
	_createWebMapServiceImageryProvider(options, geoResourceId, credential) {
		const requestFunction = async (request) => {
				const flipY = true;
				const skipColorSpaceConversion = false;

				const url = request.url;
				const promise = credential ? requestBlobBAA(url, geoResourceId, credential) : requestBlobWithAuthInterceptor(url, geoResourceId);

				return promise.then((blob) => {
					// Uses cesiums wrapper function to create an Image bitmap
					// it is internally very similar to JS createImageBitmap method
					return Resource.createImageBitmapFromBlob(blob, {
						flipY: flipY,
						premultiplyAlpha: false,
						skipColorSpaceConversion: skipColorSpaceConversion,
					});
				});
		};

		const provider = new WebMapServiceImageryProvider(options);
		const originalRequestImage = provider.requestImage.bind(provider);

		// Overrides requestImage to enforce proxy usage, as Cesium's internal 
		// request handling prevents passing custom request or cancel functions.
		provider.requestImage = (x, y, level, request) => {
			return originalRequestImage(x, y, level, this._createProxyRequest(request, requestFunction));
		};

		return provider;
	}

	/**
	 *
	 * @param {UrlTemplateImageryProvider.ConstructorOptions} options
	 * @returns UrlTemplateImageryProvider
	 */
	_createUrlTemplateImageryProvider(options) {
		return new UrlTemplateImageryProvider(options);
	}

	_createProxyRequest(request, resource, requestFunction, cancelFunction) {
		// @ts-ignore
		return new Proxy(request, {
			get(target, prop, receiver) {
				if (prop === 'requestFunction') {
					return () => {
						return requestFunction ? requestFunction(target, resource) : undefined;
					};
				}

				if (prop === 'cancelFunction') {
					return () => {
						return cancelFunction ? cancelFunction(target) : undefined;
					};
				}

				const value = Reflect.get(target, prop, receiver);

				if (typeof value === 'function') {
					return value.bind(target);
				}

				return Reflect.get(target, prop, receiver);
			}
		});
	}
}
