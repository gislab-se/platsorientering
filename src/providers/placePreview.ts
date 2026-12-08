import observations from '../../tests/fixtures/nominatim-fridhem-vallentuna.observed.json' with { type: 'json' };
import { parseNominatimPlaces } from './nominatimResponse.ts';

// Lokal simulering av sökresultat med tidigare observerade OSM-poster. Inga API-anrop.
export const loadPlacePreview = () => parseNominatimPlaces(observations);
