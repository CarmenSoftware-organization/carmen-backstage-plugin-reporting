import type { TKey } from '@carmen/backstage-plugin-sdk/i18n';
import type { TemplateFormat } from '../../utils/designerReport';

export const TEMPLATE_FORMAT_LABEL_KEYS: Record<TemplateFormat, TKey> = {
  fastreport: 'pages.reportTemplates.templateFormatFastreport',
  carmen_report_designer: 'pages.reportTemplates.templateFormatDesigner',
};
