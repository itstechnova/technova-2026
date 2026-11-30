import { PageLayout } from '@/components/admin/PageLayout'
import { RoleApplicationsTable } from '@/components/admin/RoleApplicationsTable'
import { listApplications } from '@/lib/data/reviewApplications'

export default async function MentorApplicationsPage() {
  const { rows, decisionsEnabled } = await listApplications('mentor')

  return (
    <PageLayout section="applications" title="Mentor Applications">
      <RoleApplicationsTable role="mentor" rows={rows} decisionsEnabled={decisionsEnabled} />
    </PageLayout>
  )
}
