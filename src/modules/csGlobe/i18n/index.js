import { $injector } from '../../../injection';
import { provide as csGlobeProvide } from './csGlobe.provider';

const { TranslationService: translationService } = $injector.inject('TranslationService');
translationService.register('globeProvider', csGlobeProvide);
