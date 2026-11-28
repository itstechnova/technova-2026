import { Section, Text } from '@react-email/components'
import { EmailShell, Paragraph } from './shell'

export type AnswerGroup = {
  title: string
  answers: { question: string; answer: string }[]
}

type RoleApplicationCopyEmailProps = {
  /** "Mentor application". */
  applicationTitle: string
  firstName?: string
  groups: AnswerGroup[]
  portalUrl: string
  /** The account has a hacker application, so this one won't be reviewed (Figma note 10). */
  hackerOnFile: boolean
  /** Sent again after the applicant changed a submitted application. */
  updated: boolean
}

/** "Send me a copy of my responses": every answer, as submitted. */
export function RoleApplicationCopyEmail({
  applicationTitle,
  firstName,
  groups,
  portalUrl,
  hackerOnFile,
  updated,
}: RoleApplicationCopyEmailProps) {
  return (
    <EmailShell
      preview={`A copy of your TechNova ${applicationTitle.toLowerCase()}`}
      eyebrow={updated ? 'Application updated' : 'Application received'}
      title={`Your ${applicationTitle.toLowerCase()}`}
      action={{ label: 'Open the support portal', href: portalUrl }}
    >
      <Paragraph>
        {firstName ? `Hi ${firstName}, here` : 'Here'} is a copy of what you sent us. You can change your answers in the
        portal until applications close on Dec 11, 2026 at 11:59 PM ET.
      </Paragraph>
      {hackerOnFile && (
        <Paragraph>
          You&apos;ve also applied as a hacker. Hackers aren&apos;t considered for mentor, volunteer or judge roles, so
          this application won&apos;t be reviewed while your hacker application stands.
        </Paragraph>
      )}
      {groups.map((group) => (
        <Section key={group.title} style={groupStyle}>
          <Text style={groupTitle}>{group.title}</Text>
          {group.answers.map(({ question, answer }) => (
            <Section key={question} style={answerBlock}>
              <Text style={questionStyle}>{question}</Text>
              <Text style={answerStyle}>{answer}</Text>
            </Section>
          ))}
        </Section>
      ))}
    </EmailShell>
  )
}

export default function RoleApplicationCopyEmailPreview() {
  return (
    <RoleApplicationCopyEmail
      applicationTitle="Mentor application"
      firstName="Jordan"
      portalUrl="https://itstechnova.org/applicant/support"
      hackerOnFile={false}
      updated={false}
      groups={[
        {
          title: 'About you',
          answers: [
            { question: 'Email', answer: 'jordan@example.com' },
            { question: 'What is your phone number?', answer: '519 555 0100' },
          ],
        },
      ]}
    />
  )
}

const groupStyle = { margin: '28px 0 0' }
const groupTitle = { margin: '0 0 12px', color: '#9edae6', fontSize: '13px', letterSpacing: '0.08em', textTransform: 'uppercase' as const }
const answerBlock = { margin: '0 0 14px' }
const questionStyle = { margin: '0 0 2px', color: '#cfc4ff', fontSize: '14px', lineHeight: '1.4' }
const answerStyle = { margin: 0, color: '#ffffff', fontSize: '16px', lineHeight: '1.45', whiteSpace: 'pre-line' as const }
