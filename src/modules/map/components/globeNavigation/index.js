import { GlobeNavigation } from './GlobeNavigation';

if (!window.customElements.get(GlobeNavigation.tag)) {
	window.customElements.define(GlobeNavigation.tag, GlobeNavigation);
}
