import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layout, PageHeader, TabStrip, type TabStripItem } from '@carmen/backstage-plugin-sdk/ui';
import { useI18n, useAuth } from '@carmen/backstage-plugin-sdk/hooks';
import { BACKSTAGE_SCOPED_RECORD } from '@carmen/backstage-plugin-sdk/utils';
import type { TKey } from '@carmen/backstage-plugin-sdk/i18n';
import TemplateListPanel from './dashboardTemplates/TemplateListPanel';
import DeployPanel from './dashboardTemplates/DeployPanel';

type Tab = 'system' | 'bu_default' | 'deploy';
const TAB_ORDER: Tab[] = ['system', 'bu_default', 'deploy'];
const TAB_LABEL: Record<Tab, TKey> = {
  system: 'pages.dashboardTemplates.tabSystem',
  bu_default: 'pages.dashboardTemplates.tabBuDefault',
  deploy: 'pages.dashboardTemplates.tabDeploy',
};

export default function DashboardTemplateManagement() {
  const { t } = useI18n();
  const { hasPermission } = useAuth();
  const [params, setParams] = useSearchParams();
  const canDeploy = hasPermission('dashboard_template.deploy', { clusterId: BACKSTAGE_SCOPED_RECORD });

  const tabs = useMemo<TabStripItem<Tab>[]>(
    () => TAB_ORDER.filter((id) => id !== 'deploy' || canDeploy).map((id) => ({ id, label: t(TAB_LABEL[id]) })),
    [canDeploy, t],
  );
  const requested = params.get('tab');
  const tab: Tab = tabs.find((x) => x.id === requested)?.id ?? 'system';

  return (
    <Layout>
      <div className="space-y-4 sm:space-y-6">
        <PageHeader title={t('nav.dashboardTemplates')} subtitle={t('pages.dashboardTemplates.subtitle')} />
        <TabStrip tabs={tabs} value={tab} onChange={(next) => setParams({ tab: next }, { replace: true })} />
        {tab === 'deploy' ? <DeployPanel /> : <TemplateListPanel key={tab} kind={tab} />}
      </div>
    </Layout>
  );
}
