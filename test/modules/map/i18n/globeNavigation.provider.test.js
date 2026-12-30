import { provide } from '@src/modules/map/i18n/globeNavigation.provider';

describe('i18n for map globe navigation', () => {
	it('provides translation for de', () => {
		const map = provide('de');

		expect(map.globeNavigation_reset).toBe('Globusansicht zurücksetzen');
		expect(map.globeNavigation_rotation).toBe('Globus drehen');
		expect(map.globeNavigation_pitch).toBe('Neigung des Globus anpassen');
	});

	it('provides translation for en', () => {
		const map = provide('en');

		expect(map.globeNavigation_reset).toBe('Reset globe view');
		expect(map.globeNavigation_rotation).toBe('Rotate the globe');
		expect(map.globeNavigation_pitch).toBe('Adjust the globe pitch');
	});

	it('provides an empty map for an unknown language', () => {
		expect(provide('unknown')).toEqual({});
	});
});
