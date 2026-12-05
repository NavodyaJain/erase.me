'use client';

import { Skeleton } from '@erase/ui';
import { copy } from '@/copy/en';
import { useCompanies } from '@/lib/hooks';
import { ErrorNotice } from './ErrorNotice';
import { PageHead } from './PageHead';
import { PaidPlans } from './PaidPlans';
import { SampleLabel, SampleScreen } from './SampleScreen';

/** Money: the real companies that sent receipts, and apart from them the board's screen with sample amounts. */
export function MoneyScreen() {
  const companies = useCompanies();
  return (
    <div className="page">
      <PageHead title={copy.nav.money} sub={companies.data ? undefined : copy.common.loading} />
      {companies.isError ? (
        <ErrorNotice title={copy.overview.loadFailed} error={companies.error} onRetry={() => void companies.refetch()} />
      ) : companies.data ? (
        <PaidPlans companies={companies.data} />
      ) : (
        <Skeleton height={120} />
      )}
      <section className="sample-block" aria-label={copy.sample.label}>
        <h2>
          {copy.overview.paid.sampleTitle} <SampleLabel />
        </h2>
        <SampleScreen name="money" />
      </section>
    </div>
  );
}
