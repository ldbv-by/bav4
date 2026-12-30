/**
 * @module modules/map/components/globeNavigation/GlobeNavigation
 */
import { html, nothing } from 'lit-html';
import { styleMap } from 'lit-html/directives/style-map.js';
import { ViewMode } from '../../../../domain/view';
import { $injector } from '../../../../injection';
import { changePitch, changeRotation } from '../../../../store/position/position.action';
import { throttled } from '../../../../utils/timer';
import { MvuElement } from '../../../MvuElement';
import arrow from './assets/arrow-counterclockwise.svg';
import css from './globeNavigation.css?inline';

const Update_Live_Rotation = 'update_live_rotation';
const Update_Live_Skew = 'update_live_skew';
const Update_View_Mode = 'update_view_mode';

/**
 * Normalizes a rotation angle to 1-360 degrees.
 * @param {number} degrees rotation angle in degrees
 * @returns {number} normalized angle
 */
export const normalizeRotationDegrees = (degrees) => Math.ceil(((degrees % 360) + 360) % 360) || 1;

/**
 * Navigation controls for the 3D globe view.
 * @class
 * @author alsturm
 */
export class GlobeNavigation extends MvuElement {
	/**
	 * Creates the globe navigation element.
	 */
	constructor() {
		super({ liveRotation: 0, liveSkew: -Math.PI / 2, viewMode: null });

		const { TranslationService: translationService } = $injector.inject('TranslationService');
		this._translationService = translationService;
		this._timeoutId = null;
	}

	/**
	 * Applies an internal model update.
	 * @override
	 * @param {string} type update type
	 * @param {number|object|string|null} data update data
	 * @param {object} model current model
	 * @returns {object|undefined} updated model
	 */
	update(type, data, model) {
		switch (type) {
			case Update_Live_Rotation:
				return { ...model, liveRotation: data };
			case Update_Live_Skew:
				return { ...model, liveSkew: data };
			case Update_View_Mode:
				return { ...model, viewMode: data };
		}
	}

	/**
	 * Observes view mode and live map position state.
	 * @override
	 */
	onInitialize() {
		this.observe(
			(store) => store.view.mode,
			(viewMode) => this.signal(Update_View_Mode, viewMode),
			true
		);
		// Throttle live rotation updates to avoid flickering the navigation icon.
		const update = throttled(GlobeNavigation.THROTTLE_DELAY_MS, (liveRotation) => this.signal(Update_Live_Rotation, liveRotation));
		// Cancel a pending hide delay when the live rotation exceeds the visibility threshold.
		this.observe(
			(store) => store.position.liveRotation,
			(liveRotation) => {
				if (Math.abs(liveRotation) >= GlobeNavigation.VISIBILITY_THRESHOLD_RAD) {
					if (this._timeoutId) {
						clearTimeout(this._timeoutId);
						this._timeoutId = null;
					}
				}
				update(liveRotation);
			},
			true
		);
		this.observe(
			(store) => store.position.livePitch,
			(livePitch) => this.signal(Update_Live_Skew, livePitch),
			true
		);
	}

	/**
	 * Creates the globe navigation view.
	 * @override
	 * @param {object} model current model
	 * @returns {import('lit-html').TemplateResult|import('lit-html').nothing}
	 */
	createView(model) {
		const { liveRotation, liveSkew, viewMode } = model;
		const translate = (key) => this._translationService.translate(key);
		const liveSkewDegrees = Math.round((liveSkew * 180) / Math.PI) + 90;

		if (viewMode !== ViewMode.D3) {
			return nothing;
		}

		if (!this._timeoutId) {
			const resetView = () => {
				changeRotation(0);
				changePitch((-45 * Math.PI) / 180);
			};
			const stylesRotation = {
				transform: `rotate(${liveRotation}rad)`
			};
			const stylesSkew = {
				transform: `rotateX(${(liveSkew * 180) / Math.PI - 270}deg)`
			};

			const degrees = (liveRotation * 180) / Math.PI;
			const normalizedDegrees = normalizeRotationDegrees(-degrees);

			return html`
				<style>
					${css}
				</style>
				<div class="container">
				<div id="rotation-target">
				<div class="skew-container" style=${styleMap(stylesSkew)}>
						<div id="map" class="test"  style=${styleMap(stylesRotation)}>
								<i class="icon rotation-icon"></i>
								<div class="triangle-nord"></div>
								<div class="triangle-south"></div>
								</div>
						</div>
						<input
							class="rotation-slider"
							type="range"
							min="1"
							max="360"
							step="1"
							title=${translate('globeNavigation_rotation')}
							.value=${normalizedDegrees}
							@input=${(event) => changeRotation((-Number(event.target.value) * Math.PI) / 180)}
						>
						<input
							id="skew-slider"
							class="skew-slider"
							type="range"
							min=${-Math.PI / 2}
							max="0"
							step="0.01"
							title=${translate('globeNavigation_pitch')}
							.value=${liveSkew}
							@input=${(event) => {
								const skew = Number(event.target.value);
								this.signal(Update_Live_Skew, skew);
								changePitch(skew);
							}}
						>
					</div>
					<input id="skew-value" type="text" title=${translate('globeNavigation_pitch')} value=${liveSkewDegrees + '°'} readonly>
					<input id="rotation-value" type="text" title=${translate('globeNavigation_rotation')} .value=${normalizedDegrees + '°'} readonly>
					<ba-icon class="reset-button" title=${translate('globeNavigation_reset')} .icon=${arrow} .size=${2} @click=${resetView}></ba-icon>
				</div>
			`;
		}
		return nothing;
	}

	static get tag() {
		return 'ba-globe-navigation';
	}

	static get HIDE_BUTTON_DELAY_MS() {
		return 1000;
	}

	static get THROTTLE_DELAY_MS() {
		return 10;
	}

	static get VISIBILITY_THRESHOLD_RAD() {
		return 0.0001;
	}
}
