/**
 * @module services/provider/blobRequest_provider
 */
import { UnavailableGeoResourceError } from '@src/domain/errors';
import { $injector } from '@src/injection';
import { encodeBase64 } from '@src/utils/base64';

const handleUnexpectedStatusCode = (geoResourceId, response) => {
	// we have to throw the UnavailableGeoResourceError in a asynchronous manner, otherwise it would be caught by ol and not be  propagated to the window (see GlobalErrorPlugin)
	return Promise.reject(new UnavailableGeoResourceError(`Unexpected network status`, geoResourceId, response?.status));
};

export const requestBlobBvv = async (url, geoResourceId, credential) => {
	return credential ? _requestBlobBAA(url, geoResourceId, credential) : _requestBlobWithAuthInterceptor(url, geoResourceId);
};

const _requestBlobBAA = async (url, geoResourceId, credential) => {
	const timeout = 30000;
	const { HttpService: httpService } = $injector.inject('HttpService');

	try {
		const { username, password } = credential;
		const response = await httpService.get(url, {
			timeout,
			headers: new Headers({
				Authorization: `Basic ${encodeBase64(`${username}:${password}`)}`
			})
		});

		if (response.status !== 200) {
			return handleUnexpectedStatusCode(geoResourceId, response);
		}
		return await response.blob();
	} catch (error) {
		throw new UnavailableGeoResourceError(error.message, geoResourceId);
	}
};

const _requestBlobWithAuthInterceptor = async (url, geoResourceId) => {
	const timeout = 30000;
	const { HttpService: httpService, GeoResourceService: geoResourceService } = $injector.inject('HttpService', 'GeoResourceService');

	try {
		const response = await httpService.get(
			url,
			{
				timeout
			},
			{ response: [geoResourceService.getAuthResponseInterceptorForGeoResource(geoResourceId)] }
		);

		if (response.status !== 200) {
			return handleUnexpectedStatusCode(geoResourceId, response);
		}
		return await response.blob();
	} catch (error) {
		throw new UnavailableGeoResourceError(error.message, geoResourceId);
	}
};
