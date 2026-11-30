import { PageLayout } from '@/components/admin/PageLayout'
import { RoleApplicationsTable } from '@/components/admin/RoleApplicationsTable'
import { listApplications } from '@/lib/data/reviewApplications'

export default async function HackerApplicationsPage() {
  const { rows, decisionsEnabled } = await listApplications('hacker')

  return (
    <PageLayout section="applications" title="Hacker Applications">
      <RoleApplicationsTable role="hacker" rows={rows} decisionsEnabled={decisionsEnabled} />
    </PageLayout>
  )
}
