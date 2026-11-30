import { PageLayout } from '@/components/admin/PageLayout'
import { MembersTable } from '@/components/admin/MembersTable'
import { getMembers } from '@/lib/data/members'

export default async function MembersPage() {
  const members = await getMembers()

  return (
    <PageLayout section="manage" title="Members">
      <MembersTable members={members} />
    </PageLayout>
  )
}
