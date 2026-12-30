export const provide = (lang) => {
	switch (lang) {
		case 'en':
			return {
				globeNavigation_reset: 'Reset globe view',
				globeNavigation_rotation: 'Rotate the globe',
				globeNavigation_pitch: 'Adjust the globe pitch'
			};

		case 'de':
			return {
				globeNavigation_reset: 'Globusansicht zurücksetzen',
				globeNavigation_rotation: 'Globus drehen',
				globeNavigation_pitch: 'Neigung des Globus anpassen'
			};

		default:
			return {};
	}
};
