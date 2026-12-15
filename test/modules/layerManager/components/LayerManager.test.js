import expandSvg from '@src/assets/icons/expand.svg';
import legendSvg from '@src/assets/icons/legend.svg';
import clearSvg from '@src/assets/icons/x-square.svg';
import { VectorGeoResource, VectorSourceType } from '@src/domain/geoResources';
import { TabIds } from '@src/domain/mainMenu';
import { Tools } from '@src/domain/tools';
import { $injector } from '@src/injection';
import { Checkbox } from '@src/modules/commons/components/checkbox/Checkbox';
import chevronDoubleDownSvg from '@src/modules/layerManager/components/assets/chevronDoubleDown.svg';
import chevronDoubleUpSvg from '@src/modules/layerManager/components/assets/chevronDoubleUp.svg';
import { LayerItem } from '@src/modules/layerManager/components/LayerItem';
import { LayerManager } from '@src/modules/layerManager/components/LayerManager';
import { PredefinedConfiguration } from '@src/services/PredefinedConfigurationService.js';
import { bottomSheetReducer } from '@src/store/bottomSheet/bottomSheet.reducer';
import { activate, deactivate } from '@src/store/layerSwipe/layerSwipe.action';
import { layerSwipeReducer } from '@src/store/layerSwipe/layerSwipe.reducer';
import { geoResourceChanged, modifyLayer } from '@src/store/layers/layers.action';
import { createDefaultLayerProperties, layersReducer } from '@src/store/layers/layers.reducer';
import { legendsReducer } from '@src/store/legends/legends.reducer';
import { createNoInitialStateMainMenuReducer } from '@src/store/mainMenu/mainMenu.reducer';
import { toolsReducer } from '@src/store/tools/tools.reducer';
import { LAYER_DRAG_ID_KEY, TEST_ID_ATTRIBUTE_NAME } from '@src/utils/markup';
import { TestUtils } from '@test/test-utils';
import { expect } from 'vitest';

window.customElements.define(Checkbox.tag, Checkbox);
window.customElements.define(LayerItem.tag, LayerItem);
window.customElements.define(LayerManager.tag, LayerManager);

describe('LayerManager', () => {
	let store;

	const environmentServiceMock = {
		isTouch: () => false
	};

	const geoResourceId = 'geoResourceId0';
	const geoResourceLabel = 'label0';
	const geoResourceServiceMock = {
		byId: () => new VectorGeoResource(geoResourceId, geoResourceLabel, VectorSourceType.KML),
		getKeywords: () => []
	};

	const predefinedConfigurationService = {
		apply: () => {}
	};

	const fileStorageService = {
		isAdminId: () => false
	};

	const geoResourceLegendServiceMock = {
		available: async () => {
			return [];
		}
	};

	const setup = async (state) => {
		store = TestUtils.setupStoreAndDi(state, {
			layers: layersReducer,
			layerSwipe: layerSwipeReducer,
			legends: legendsReducer,
			tools: toolsReducer,
			bottomSheet: bottomSheetReducer,
			mainMenu: createNoInitialStateMainMenuReducer()
		});
		$injector
			.registerSingleton('TranslationService', { translate: (key) => key })
			.registerSingleton('EnvironmentService', environmentServiceMock)
			.registerSingleton('GeoResourceService', geoResourceServiceMock)
			.registerSingleton('FileStorageService', fileStorageService)
			.registerSingleton('PredefinedConfigurationService', predefinedConfigurationService)
			.registerSingleton('GeoResourceLegendService', geoResourceLegendServiceMock);
		return TestUtils.render(LayerManager.tag);
	};

	describe('when initialized', () => {
		it('with empty layers displays no layer item', async () => {
			const stateEmpty = {
				layers: {
					active: [],
					background: 'null'
				}
			};
			const element = await setup(stateEmpty);

			expect(element.shadowRoot.querySelectorAll('.layermanager__actions').length).toBe(0);
			expect(element.shadowRoot.querySelector('.layer')).toBeFalsy();
		});

		it('with one layer displays one layer item', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				geoResourceId: geoResourceId,
				visible: true,
				zIndex: 0
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};
			const element = await setup(state);

			expect(element.shadowRoot.querySelectorAll('.layer').length).toBe(1);
			expect(element.shadowRoot.querySelectorAll(`[${TEST_ID_ATTRIBUTE_NAME}]`)).toHaveLength(1);
			expect(element.shadowRoot.querySelector('.layer').hasAttribute(TEST_ID_ATTRIBUTE_NAME)).toBe(true);

			expect(element.shadowRoot.querySelectorAll('.layermanager__actions').length).toBe(1);
			expect(element.shadowRoot.querySelectorAll('#button_expand_or_collapse').length).toBe(1);
			expect(element.shadowRoot.querySelectorAll('.layermanager__expandOrCollapse').length).toBe(1);

			expect(element.shadowRoot.querySelectorAll('#button_remove_all').length).toBe(1);

			expect(element.shadowRoot.querySelectorAll('#button_layer_swipe').length).toBe(1);
		});

		it('with one not visible layer displays one layer item', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				geoResourceId: geoResourceId,
				visible: false,
				zIndex: 0
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};
			const element = await setup(state);
			const layerItem = element.shadowRoot.querySelector('ba-layer-item');
			const checkboxElement = layerItem.shadowRoot.querySelector('ba-checkbox');

			expect(checkboxElement.checked).toBe(false);
		});

		it('displays one out of two layers - one is hidden', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				geoResourceId: geoResourceId,
				visible: true,
				zIndex: 0
			};

			const hiddenLayer = {
				...createDefaultLayerProperties(),
				id: 'id1',
				geoResourceId: geoResourceId,
				visible: false,
				zIndex: 0,
				constraints: { hidden: true, alwaysOnTop: false }
			};
			const state = {
				layers: {
					active: [layer, hiddenLayer],
					background: 'bg0'
				}
			};
			const element = await setup(state);

			expect(element.shadowRoot.querySelectorAll('.layer').length).toBe(1);
		});

		it('shows a title', async () => {
			const stateEmpty = {
				layers: {
					active: [],
					background: 'null'
				}
			};
			const element = await setup(stateEmpty);

			expect(element.shadowRoot.querySelector('.title').innerText).toBe('layerManager_title');
		});
	});

	describe('when layer items are rendered', () => {
		let element;
		beforeEach(async () => {
			const layer0 = { ...createDefaultLayerProperties(), id: 'id0', geoResourceId: geoResourceId, visible: true, zIndex: 0, draggable: true };
			const layer1 = { ...createDefaultLayerProperties(), id: 'id0', geoResourceId: geoResourceId, visible: true, zIndex: 1, draggable: true };
			const layer2 = { ...createDefaultLayerProperties(), id: 'id0', geoResourceId: geoResourceId, visible: true, zIndex: 2, draggable: true };
			const state = {
				layers: {
					active: [layer0, layer1, layer2],
					background: 'bg0'
				}
			};
			element = await setup(state);
		});

		it('renders placeholder for dragging around the layers', () => {
			const listElements = element.shadowRoot.querySelectorAll('li');
			const layerElements = element.shadowRoot.querySelectorAll('.layer');
			const placeholderElements = element.shadowRoot.querySelectorAll('.placeholder');
			expect(listElements.length).toBe(7);
			expect(layerElements.length).toBe(3);
			expect(placeholderElements.length).toBe(4);
		});

		it('renders draggable elements', () => {
			// HINT: the existence of the behavior (user can drag an element) is additionally driven by css-classes specified in main.css and mvuElement.css.
			// All elements are not draggable by default, but can be activated with the 'draggable' class.
			const draggableClass = 'draggable';

			const listElements = element.shadowRoot.querySelectorAll('li');
			expect(listElements.length).toBe(7);
			expect([...listElements].every((element) => element.classList.contains(draggableClass))).toBe(true);
		});

		it('have only non-draggable placeholder items', () => {
			const placeholderElements = [...element.shadowRoot.querySelectorAll('.placeholder')];

			const nonDraggablePlaceholderElements = placeholderElements.filter((element) => {
				return !element.draggable;
			});

			expect(placeholderElements.length).toBe(4);
			expect(nonDraggablePlaceholderElements.length).toBe(4);
		});

		it('renders action buttons in the expected order', () => {
			const actionButtons = [...element.shadowRoot.querySelectorAll('.layermanager__actions ba-button')];

			expect(actionButtons.map((button) => button.id)).toEqual([
				'button_legend_panel',
				'button_layer_swipe',
				'button_expand_or_collapse',
				'button_remove_all'
			]);
		});

		it('renders util elements', () => {
			const buttonExpandOrCollapse = element.shadowRoot.querySelector('#button_expand_or_collapse');
			const buttonLayerSwipe = element.shadowRoot.querySelector('#button_layer_swipe');
			const buttonRemoveAll = element.shadowRoot.querySelector('#button_remove_all');
			const buttonOpenLegendPanel = element.shadowRoot.querySelector('#button_legend_panel');

			expect(buttonRemoveAll.label).toBe('layerManager_remove_all');
			expect(buttonRemoveAll.title).toBe('layerManager_remove_all_title');
			expect(buttonRemoveAll.icon).toBe(clearSvg);

			expect(buttonExpandOrCollapse.label).toBe('layerManager_expand_all');
			expect(buttonExpandOrCollapse.title).toBe('layerManager_expand_all_title');
			expect(buttonExpandOrCollapse.icon).toBe(chevronDoubleDownSvg);

			expect(buttonLayerSwipe.label).toBe('layerManager_compare');
			expect(buttonLayerSwipe.title).toBe('layerManager_compare_title');
			expect(buttonLayerSwipe.icon).toBe(expandSvg);

			expect(buttonOpenLegendPanel.label).toBe('layerManager_open_legend_panel');
			expect(buttonOpenLegendPanel.title).toBe('layerManager_open_legend_panel_title');
			expect(buttonOpenLegendPanel.icon).toBe(legendSvg);

			buttonExpandOrCollapse.click();
			activate(); // activate compare tool manually

			expect(buttonExpandOrCollapse.label).toBe('layerManager_collapse_all');
			expect(buttonExpandOrCollapse.title).toBe('layerManager_collapse_all_title');
			expect(buttonExpandOrCollapse.icon).toBe(chevronDoubleUpSvg);

			expect(buttonLayerSwipe.label).toBe('layerManager_compare_stop');
			expect(buttonLayerSwipe.title).toBe('layerManager_compare_stop_title');
		});
	});

	describe('when layer items dragged', () => {
		let element;
		beforeEach(async () => {
			const layer0 = { ...createDefaultLayerProperties(), id: 'id0', geoResourceId: geoResourceId, visible: true, zIndex: 0 };
			const layer1 = { ...createDefaultLayerProperties(), id: 'id1', geoResourceId: geoResourceId, visible: true, zIndex: 1 };
			const layer2 = { ...createDefaultLayerProperties(), id: 'id2', geoResourceId: geoResourceId, visible: true, zIndex: 2 };
			const state = {
				layers: {
					active: [layer0, layer1, layer2],
					background: 'bg0'
				}
			};
			element = await setup(state);
		});
		const createNewDataTransfer = () => {
			let data = {};
			return {
				clearData: function (key) {
					if (key === undefined) {
						data = {};
					} else {
						delete data[key];
					}
				},
				getData: function (key) {
					return data[key];
				},
				setData: function (key, value) {
					data[key] = value;
				},
				setDragImage: function () {},
				dropEffect: 'none',
				files: [],
				items: [],
				types: []
				// also effectAllowed
			};
		};

		it('on dragstart should abort on touch-devices', () => {
			const layerElement = element.shadowRoot.querySelector('.layer');
			vi.spyOn(environmentServiceMock, 'isTouch').mockImplementation(() => true);
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			expect(element.getModel().draggedItem).toBe(false);
		});

		it('on dragstart should update internal draggedItem', () => {
			const layerElement = element.shadowRoot.querySelector('.layer');

			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			expect(element.getModel().draggedItem).not.toBe(false);
		});

		it('on dragstart should update dataTransfer object with custom x-drag-id', () => {
			const layerElement = element.shadowRoot.querySelector('.layer');

			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			expect(dragstartEvt.dataTransfer.getData(LAYER_DRAG_ID_KEY)).toBe('ba-1');
		});

		it('on dragstart should update placeholder-content for dragging 1th layer', () => {
			const layers = element.shadowRoot.querySelectorAll('.layer');
			const layerElement = layers[0];

			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			const placeholders = [...element.shadowRoot.querySelectorAll('.placeholder')];
			const activePlaceholders = [...element.shadowRoot.querySelectorAll('.placeholder-active')];
			expect(placeholders.length).toBe(4);
			expect(activePlaceholders.length).toBe(2);
			expect(activePlaceholders[0].innerText).toBe('2');
			expect(activePlaceholders[1].innerText).toBe('3');
		});

		it('on dragstart should update placeholder-content for dragging 2th layer', () => {
			const layers = element.shadowRoot.querySelectorAll('.layer');
			const layerElement = layers[1];
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			const placeholders = [...element.shadowRoot.querySelectorAll('.placeholder')];
			const activePlaceholders = [...element.shadowRoot.querySelectorAll('.placeholder-active')];
			expect(placeholders.length).toBe(4);
			expect(activePlaceholders.length).toBe(2);
			expect(activePlaceholders[0].innerText).toBe('1');
			expect(activePlaceholders[1].innerText).toBe('3');
		});

		it('on dragstart should update placeholder-content for dragging 3th layer', () => {
			const layers = element.shadowRoot.querySelectorAll('.layer');
			const layerElement = layers[2];
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragstart', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, layerElement);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			layerElement.dispatchEvent(dragstartEvt);

			const placeholders = [...element.shadowRoot.querySelectorAll('.placeholder')];
			const activePlaceholders = [...element.shadowRoot.querySelectorAll('.placeholder-active')];
			expect(placeholders.length).toBe(4);
			expect(activePlaceholders.length).toBe(2);
			expect(activePlaceholders[0].innerText).toBe('1');
			expect(activePlaceholders[1].innerText).toBe('2');
		});

		it('does NOT add style on dragEnter of neighbouring placeholder', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_0');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragenter', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			neighbourPlaceholder.dispatchEvent(dragstartEvt);

			expect(neighbourPlaceholder.classList.contains('over')).toBe(false);
		});

		it('add style class on dragEnter of not neighbouring placeholder', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_4');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragenter', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			neighbourPlaceholder.dispatchEvent(dragstartEvt);

			expect(neighbourPlaceholder.classList.contains('over')).toBe(true);
		});

		it('does not add style class on dragEnter of unknown element ', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_4');
			element.signal('update_dragged_item', null);
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragenter', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragstartEvt.dataTransfer = createNewDataTransfer();
			neighbourPlaceholder.dispatchEvent(dragstartEvt);

			expect(neighbourPlaceholder.classList.contains('over')).toBe(false);
		});

		it('on dragEnd call event.preventDefault()', () => {
			const listElement = element.shadowRoot.querySelector('li');

			const dragendEvt = document.createEvent('MouseEvents');
			dragendEvt.initMouseEvent('dragend', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, listElement);
			dragendEvt.dataTransfer = createNewDataTransfer();
			dragendEvt.preventDefault = vi.fn();
			listElement.dispatchEvent(dragendEvt);

			expect(dragendEvt.preventDefault).toHaveBeenCalled();
		});

		it('on dragleave of not neighbouring placeholder remove style class', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_4');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			const dragstartEvt = document.createEvent('MouseEvents');
			dragstartEvt.initMouseEvent('dragleave', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragstartEvt.dataTransfer = createNewDataTransfer();

			neighbourPlaceholder.classList.add('over');
			neighbourPlaceholder.dispatchEvent(dragstartEvt);

			expect(neighbourPlaceholder.classList.contains('over')).toBe(false);
		});

		it("on dragover of not neighbouring placeholder dropEffect to 'all'", () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_4');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			const dragoverEvt = document.createEvent('MouseEvents');
			dragoverEvt.initMouseEvent('dragover', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragoverEvt.dataTransfer = createNewDataTransfer();

			neighbourPlaceholder.dispatchEvent(dragoverEvt);

			expect(dragoverEvt.dataTransfer.dropEffect).toBe('all');
		});

		it("on dragover of not neighbouring placeholder dropEffect to 'none'", () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_2');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			const dragoverEvt = document.createEvent('MouseEvents');
			dragoverEvt.initMouseEvent('dragover', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragoverEvt.dataTransfer = createNewDataTransfer();
			dragoverEvt.dataTransfer.dropEffect = 'foo';
			neighbourPlaceholder.dispatchEvent(dragoverEvt);

			expect(dragoverEvt.dataTransfer.dropEffect).toBe('none');
		});

		it("on dragover of unknown element (null) dropEffect to 'none'", () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_2');
			element.signal('update_dragged_item', null);
			const dragoverEvt = document.createEvent('MouseEvents');
			dragoverEvt.initMouseEvent('dragover', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dragoverEvt.dataTransfer = createNewDataTransfer();
			dragoverEvt.dataTransfer.dropEffect = 'foo';
			neighbourPlaceholder.dispatchEvent(dragoverEvt);

			expect(dragoverEvt.dataTransfer.dropEffect).toBe('none');
		});

		it('drops firstlayer on placeholder to be penultimate layer', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_4');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 1)[0]);
			expect(element.getModel().draggedItem.layer.id).toBe('id0');
			const dropEvt = document.createEvent('MouseEvents');
			dropEvt.initMouseEvent('drop', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dropEvt.dataTransfer = createNewDataTransfer();

			/*
			 *  0     0    1     1    2     2     3
			 * [p0] [id0] [p2] [id1] [p4] [id2] [p5]
			 *        |_______________^
			 */

			neighbourPlaceholder.classList.add('over');
			neighbourPlaceholder.dispatchEvent(dropEvt);

			expect(store.getState().layers.active[0].id).toBe('id1');
			expect(store.getState().layers.active[1].id).toBe('id0');
			expect(store.getState().layers.active[2].id).toBe('id2');
			expect(neighbourPlaceholder.classList.contains('over')).toBe(false);
		});

		it('drops last on placeholder to be penultimate layer', () => {
			const neighbourPlaceholder = element.shadowRoot.querySelector('#placeholder_2');
			element.signal('update_dragged_item', element.getModel().stackItems.filter((element) => element.listIndex === 5)[0]);
			expect(element.getModel().draggedItem.layer.id).toBe('id2');
			const dropEvt = document.createEvent('MouseEvents');
			dropEvt.initMouseEvent('drop', true, true, window, 1, 1, 1, 0, 0, false, false, false, false, 0, neighbourPlaceholder);
			dropEvt.dataTransfer = createNewDataTransfer();

			/*
			 *  0     0    1     1    2     2     3
			 * [p0] [id0] [p2] [id1] [p4] [id2] [p5]
			 *              ^_______________|
			 */

			neighbourPlaceholder.classList.add('over');
			neighbourPlaceholder.dispatchEvent(dropEvt);

			expect(store.getState().layers.active[0].id).toBe('id0');
			expect(store.getState().layers.active[1].id).toBe('id2');
			expect(store.getState().layers.active[2].id).toBe('id1');
			expect(neighbourPlaceholder.classList.contains('over')).toBe(false);
		});
	});

	describe('when layers are modified', () => {
		it('renders changed layer.opacity', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0'
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};
			const modifyableLayerProperties = { opacity: 0.55 };

			const element = await setup(state);
			const layerItem = element.shadowRoot.querySelector('ba-layer-item');

			const slider = layerItem.shadowRoot.querySelector('.opacity-slider');

			expect(slider.value).toBe('100');

			modifyLayer('id0', modifyableLayerProperties);
			expect(store.getState().layers.active[0].opacity).toBe(0.55);
			expect(slider.value).toBe('55');
		});

		it('renders changed layer.visible', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};
			const modifyableLayerProperties = { visible: true };

			const element = await setup(state);
			const layerItem = element.shadowRoot.querySelector('ba-layer-item');
			const checkbox = layerItem.shadowRoot.querySelector('ba-checkbox');
			expect(checkbox.checked).toBe(false);

			modifyLayer('id0', modifyableLayerProperties);
			expect(store.getState().layers.active[0].visible).toBe(true);
			expect(checkbox.checked).toBe(true);
		});

		it('renders changed label', async () => {
			const updatedGeoResourceLabel = 'updatedLabel';
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				geoResourceId: geoResourceId
			};
			const state = {
				layers: {
					active: [layer]
				}
			};
			const spy = vi
				.spyOn(geoResourceServiceMock, 'byId')
				.mockImplementation(() => new VectorGeoResource(geoResourceId, geoResourceLabel, VectorSourceType.KML));
			const element = await setup(state);
			const layerItem = element.shadowRoot.querySelector('ba-layer-item');
			let label = layerItem.shadowRoot.querySelector('ba-checkbox').innerText;

			expect(label).toBe(geoResourceLabel);

			spy.mockImplementation(() => new VectorGeoResource(geoResourceId, updatedGeoResourceLabel, VectorSourceType.KML));

			geoResourceChanged(geoResourceId);

			label = layerItem.shadowRoot.querySelector('ba-checkbox').innerText;

			expect(label).toBe(updatedGeoResourceLabel);
			expect(spy);
		});
	});

	describe('when layerItems are modified', () => {
		it('updates stackItems, when layerItem.collapsed changes', async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};

			const element = await setup(state);
			const updateSpy = vi.spyOn(element, 'update');
			const viewSpy = vi.spyOn(element, 'createView');
			const layerItem = element.shadowRoot.querySelector('ba-layer-item');
			const detailButton = layerItem.shadowRoot.querySelector('#button-detail');
			detailButton.click();

			const model = element.getModel();
			const actualStackItems = model.stackItems;
			expect(updateSpy).toHaveBeenCalledWith('update_collapse_change', expect.objectContaining({ collapsed: false }), expect.anything());
			expect(actualStackItems).toEqual(expect.arrayContaining([expect.objectContaining({ collapsed: false })]));
			expect(viewSpy).toHaveBeenCalled();
		});

		it("updates stackItems, when button for 'expand or collapse' is clicked", async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};

			const element = await setup(state);
			const spy = vi.spyOn(element, 'update');
			const buttonExpandOrCollapse = element.shadowRoot.querySelector('#button_expand_or_collapse');
			buttonExpandOrCollapse.click();

			expect(spy).toHaveBeenCalledWith(
				'update_stack_items',
				expect.arrayContaining([expect.objectContaining({ collapsed: false })]),
				expect.anything()
			);
			expect(element.getModel().stackItems).toEqual(expect.arrayContaining([expect.objectContaining({ collapsed: false })]));

			buttonExpandOrCollapse.click();

			expect(spy).toHaveBeenCalledWith(
				'update_stack_items',
				expect.arrayContaining([expect.objectContaining({ collapsed: true })]),
				expect.anything()
			);
			expect(element.getModel().stackItems).toEqual(expect.arrayContaining([expect.objectContaining({ collapsed: true })]));
		});

		it("updates stackItems, when button for 'remove all' is clicked", async () => {
			const layer0 = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const layer1 = {
				...createDefaultLayerProperties(),
				id: 'id1',
				visible: false
			};
			const state = {
				layers: {
					active: [layer0, layer1],
					background: 'bg0'
				}
			};

			const element = await setup(state);
			const buttonRemoveAll = element.shadowRoot.querySelector('#button_remove_all');
			buttonRemoveAll.click();

			expect(store.getState().layers.active.length).toBe(1);
			expect(store.getState().layers.active[0].id).toBe('id0');
		});

		it("opens legends tab when button for 'legends' is clicked", async () => {
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				}
			};

			vi.spyOn(geoResourceLegendServiceMock, 'available').mockResolvedValue(['a', 'b', 'c']);
			const element = await setup(state);
			const buttonOpenLegendPanel = element.shadowRoot.querySelector('#button_legend_panel');

			expect(store.getState().mainMenu).toBe(null);
			buttonOpenLegendPanel.dispatchEvent(new Event('click'));

			await TestUtils.timeout();
			expect(store.getState().mainMenu.tab).toBe(TabIds.LEGEND);
			expect(store.getState().legends.active).toEqual(['a', 'b', 'c']);
		});

		it("activates and deactivates layer swipe, when button for 'compare' is clicked", async () => {
			const predefinedConfigurationServiceSpy = vi.spyOn(predefinedConfigurationService, 'apply').mockImplementation(() => {});
			const layer = {
				...createDefaultLayerProperties(),
				id: 'id0',
				visible: false
			};
			const state = {
				layers: {
					active: [layer],
					background: 'bg0'
				},
				tools: {
					current: null
				}
			};

			const element = await setup(state);
			const buttonCompare = element.shadowRoot.querySelector('#button_layer_swipe');
			expect(store.getState().tools.current).toBe(null);
			expect(store.getState().layerSwipe.active).toBe(false);
			expect(buttonCompare.label).toBe('layerManager_compare');
			expect(element.shadowRoot.querySelectorAll('.chips__container').length).toBe(0);
			expect(element.shadowRoot.querySelectorAll('ba-share-chip').length).toBe(0);

			buttonCompare.click();
			expect(store.getState().tools.current).toBe(Tools.COMPARE);
			expect(predefinedConfigurationServiceSpy).toHaveBeenCalledExactlyOnceWith(PredefinedConfiguration.ADD_SECOND_LAYER_DIALOG);

			activate();
			expect(store.getState().layerSwipe.active).toBe(true);
			expect(buttonCompare.label).toBe('layerManager_compare_stop');
			expect(element.shadowRoot.querySelectorAll('.chips__container').length).toBe(1);
			expect(element.shadowRoot.querySelectorAll('ba-share-chip').length).toBe(1);
			expect(element.shadowRoot.querySelector('ba-share-chip').label).toBe('layerManager_compare_share');

			buttonCompare.click();
			expect(store.getState().tools.current).toBe(null);

			deactivate();
			expect(store.getState().layerSwipe.active).toBe(false);
			expect(buttonCompare.label).toBe('layerManager_compare');
			expect(element.shadowRoot.querySelectorAll('.chips__container').length).toBe(0);
			expect(element.shadowRoot.querySelectorAll('ba-share-chip').length).toBe(0);
		});
	});
});
