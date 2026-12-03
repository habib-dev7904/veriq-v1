import RunsTable from '../components/RunsTable';
import { EmptyState, ErrorBanner, Loading, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export default function Runs() {
  const { data, error, loading } = useAsync(api.runs);
  return (
    <>
      <PageHeader title="Run history" description="Every execution, newest first." />
      <ErrorBanner error={error} />
      {loading && !data && <Loading />}
      {data && data.length === 0 && <EmptyState title="No runs yet" description="Run a test and its result will be saved here." />}
      {data && data.length > 0 && <RunsTable runs={data} />}
    </>
  );
}
