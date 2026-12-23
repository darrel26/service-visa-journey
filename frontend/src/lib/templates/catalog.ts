import { AU_STUDENT_500_TEMPLATE } from './au-student-500';
import { AU_WHV_462_TEMPLATE } from './au-whv-462';
import { CHEVENING_UK_TEMPLATE } from './chevening-uk';
import { CUSTOM_BLANK_TEMPLATE } from './custom-blank';
import { LPDP_SCHOLARSHIP_TEMPLATE } from './lpdp-scholarship';
import type { JourneyTemplate } from './types';

export const DEFAULT_TEMPLATE_ID = AU_WHV_462_TEMPLATE.id;

export const TEMPLATE_CATALOG: JourneyTemplate[] = [
	AU_WHV_462_TEMPLATE,
	LPDP_SCHOLARSHIP_TEMPLATE,
	AU_STUDENT_500_TEMPLATE,
	CHEVENING_UK_TEMPLATE,
	CUSTOM_BLANK_TEMPLATE
];

export function getTemplateById(templateId: string): JourneyTemplate {
	return TEMPLATE_CATALOG.find((t) => t.id === templateId) ?? AU_WHV_462_TEMPLATE;
}
