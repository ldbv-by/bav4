import { ViewMode } from '@src/domain/view.js';
import { $injector } from '@src/injection/index.js';
import { GlobeNavigation, normalizeRotationDegrees } from '@src/modules/map/components/globeNavigation/GlobeNavigation.js';
import { positionReducer } from '@src/store/position/position.reducer.js';
import { viewReducer } from '@src/store/view/view.reducer.js';
import { TestUtils } from '@test/test-utils.js';

window.customElements.define(GlobeNavigation.tag, GlobeNavigation);

describe('GlobeNavigation', () => {
	let store;

	const setup = async (state = {}) => {
		store = TestUtils.setupStoreAndDi(state, { position: positionReducer, view: viewReducer });
		$injector.registerSingleton('TranslationService', { translate: (key) => key });

		return await TestUtils.render(GlobeNavigation.tag);
	};

	describe('normalizeRotationDegrees', () => {
		it.each([
			[0, 1],
			[45, 45],
			[360, 1],
			[-45, 315],
			[-361, 359]
		])('normalizes %s degrees to %s', (degrees, expected) => {
			expect(normalizeRotationDegrees(degrees)).toBe(expected);
		});
	});

	describe('when initialized', () => {
		it('renders no controls outside of 3D view mode', async () => {
			const element = await setup({
				view: { mode: ViewMode.D2 }
			});

			expect(element.shadowRoot.querySelector('.container')).toBeNull();
		});

		it('renders rotation and skew controls in 3D view mode', async () => {
			const element = await setup({
				position: {
					liveRotation: Math.PI / 2,
					livePitch: -Math.PI / 4
				},
				view: { mode: ViewMode.D3 }
			});

			expect(element.shadowRoot.querySelector('.rotation-slider').value).toBe('270');
			expect(Number(element.shadowRoot.querySelector('#skew-slider').value)).toBeCloseTo(-Math.PI / 4, 2);
			expect(element.shadowRoot.querySelector('.rotation-slider').title).toBe('globeNavigation_rotation');
			expect(element.shadowRoot.querySelector('#skew-slider').title).toBe('globeNavigation_pitch');
			expect(element.shadowRoot.querySelector('#skew-value').title).toBe('globeNavigation_pitch');
			expect(element.shadowRoot.querySelector('#rotation-value').value).toBe('270°');
			expect(element.shadowRoot.querySelector('#rotation-value').title).toBe('globeNavigation_rotation');
			expect(element.shadowRoot.querySelector('#skew-value').value).toBe('45°');
		});
	});

	describe('when controls are used', () => {
		it('updates rotation and pitch from the sliders', async () => {
			const element = await setup({
				position: { liveRotation: Math.PI / 2, livePitch: -Math.PI / 4 },
				view: { mode: ViewMode.D3 }
			});

			const rotationSlider = element.shadowRoot.querySelector('.rotation-slider');
			rotationSlider.value = '180';
			rotationSlider.dispatchEvent(new Event('input'));

			const skewSlider = element.shadowRoot.querySelector('#skew-slider');
			skewSlider.value = '-0.5';
			skewSlider.dispatchEvent(new Event('input'));
			const pitch = Number(skewSlider.value);

			expect(store.getState().position.rotation).toBeCloseTo(-Math.PI, 5);
			expect(store.getState().position.pitch).toBeCloseTo(pitch, 3);
			expect(element.shadowRoot.querySelector('#skew-value').value).toBe('61°');
		});

		it('resets rotation and pitch', async () => {
			const element = await setup({
				position: { liveRotation: Math.PI / 2, livePitch: -Math.PI / 4 },
				view: { mode: ViewMode.D3 }
			});

			element.shadowRoot.querySelector('.reset-button').click();

			expect(store.getState().position.rotation).toBe(0);
			expect(store.getState().position.pitch).toBeCloseTo(-Math.PI / 4, 5);
		});
	});
});
