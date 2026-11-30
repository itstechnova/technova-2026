import { PageLayout } from '@/components/admin/PageLayout'
import { RoleApplicationsTable } from '@/components/admin/RoleApplicationsTable'
import { listApplications } from '@/lib/data/reviewApplications'

export default async function JudgeApplicationsPage() {
  const { rows, decisionsEnabled } = await listApplications('judge')

  return (
    <PageLayout section="applications" title="Judge Applications">
      <RoleApplicationsTable role="judge" rows={rows} decisionsEnabled={decisionsEnabled} />
    </PageLayout>
  )
}
