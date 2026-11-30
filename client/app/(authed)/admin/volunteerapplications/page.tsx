import { PageLayout } from '@/components/admin/PageLayout'
import { RoleApplicationsTable } from '@/components/admin/RoleApplicationsTable'
import { listApplications } from '@/lib/data/reviewApplications'

export default async function VolunteerApplicationsPage() {
  const { rows, decisionsEnabled } = await listApplications('volunteer')

  return (
    <PageLayout section="applications" title="Volunteer Applications">
      <RoleApplicationsTable role="volunteer" rows={rows} decisionsEnabled={decisionsEnabled} />
    </PageLayout>
  )
}
