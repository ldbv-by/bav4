/**
 * @module modules/csGlobe/utils/csLoadFunction_provider
 */
import { requestBlobBvv } from '@src/services/provider/blobRequest.provider';
import { Resource } from 'cesium';

export const getBvvBaaCsRequestFunction = (geoResourceId, credential, requestBlobProvider = requestBlobBvv) => {
	return async (request) => {
		const flipY = true;
		const skipColorSpaceConversion = false;
		const url = request.url;
		const promise = requestBlobProvider(url, geoResourceId, credential);

		return promise.then((blob) => {
			// Uses cesiums wrapper function to create an Image bitmap
			// it is internally very similar to JS createImageBitmap method
			return Resource.createImageBitmapFromBlob(blob, {
				flipY: flipY,
				premultiplyAlpha: false,
				skipColorSpaceConversion: skipColorSpaceConversion
			});
		});
	};
};
