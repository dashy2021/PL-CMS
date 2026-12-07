import type { Access, CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'

/** Who hears about each new lead. Override with LEAD_NOTIFY_TO (comma-separated). */
const DEFAULT_NOTIFY_TO = ['darshan@digitalsalt.in', 'ajay.gharge@digitalsalt.in']

const notifyTo = () => {
  const fromEnv = (process.env.LEAD_NOTIFY_TO || '')
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean)
  return fromEnv.length ? fromEnv : DEFAULT_NOTIFY_TO
}

/**
 * The website posts leads server-to-server with `Authorization: Bearer <LEADS_SECRET>`, so the
 * collection is never writable by the public directly. Logged-in admins can add leads by hand.
 */
const websiteOrAdmin: Access = ({ req }) => {
  if (req.user) return true
  const secret = process.env.LEADS_SECRET
  if (!secret) return false
  return req.headers.get('authorization') === `Bearer ${secret}`
}

const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )

/** Mails the walkthrough request to the sales inbox once it is saved. */
const sendLeadEmail: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== 'create') return doc
  const to = notifyTo()

  const rows: [string, unknown][] = [
    ['Full Name', doc.fullName],
    ['Work Email', doc.workEmail],
    ['Organization', doc.organization],
    ['Agent use case', doc.agent],
    ['Consent', doc.consent ? 'Yes - agreed to the Privacy Policy' : 'No'],
    ['Page', doc.pageUrl],
    ['Submitted', new Date(doc.createdAt).toUTCString()],
  ]
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#1a1a2e;max-width:600px">
      <h2 style="margin:0 0 8px">Request a full walkthrough of BUSINESSNEXT AI Agents</h2>
      <p style="margin:0 0 20px;color:#555">A visitor asked for a walkthrough of the agent capabilities, mapped to their workflows.</p>
      <table cellpadding="8" style="border-collapse:collapse;width:100%">
        ${rows
          .filter(([, value]) => value !== undefined && value !== null && value !== '')
          .map(
            ([label, value]) => `
          <tr>
            <td style="border:1px solid #e3e3ea;background:#f6f6fa;font-weight:bold;width:160px">${label}</td>
            <td style="border:1px solid #e3e3ea">${escapeHtml(value)}</td>
          </tr>`,
          )
          .join('')}
      </table>
    </div>`

  try {
    await req.payload.sendEmail({
      to,
      replyTo: doc.workEmail,
      subject: `AI Agent walkthrough request - ${doc.fullName} (${doc.organization})`,
      html,
    })
  } catch (err) {
    // The lead is already saved and visible in the admin - never fail the submission over mail.
    req.payload.logger.error(`AI agent lead email failed (${doc.id}): ${(err as Error).message}`)
  }
  return doc
}

/**
 * "Request a full walkthrough" submissions from the AI Agent In Action section of the
 * website's home page (the form shown after an agent's use-case video ends).
 */
export const AiAgentLeads: CollectionConfig<'ai-agent-leads'> = {
  slug: 'ai-agent-leads',
  labels: {
    singular: 'AI Agent Lead',
    plural: 'AI Agent Leads',
  },
  access: {
    create: websiteOrAdmin,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'workEmail', 'organization', 'agent', 'createdAt'],
    group: 'Leads',
  },
  defaultSort: '-createdAt',
  hooks: {
    afterChange: [sendLeadEmail],
  },
  fields: [
    { name: 'fullName', label: 'Full Name', type: 'text', required: true, maxLength: 120 },
    { name: 'workEmail', label: 'Work Email', type: 'email', required: true },
    { name: 'organization', label: 'Organization', type: 'text', required: true, maxLength: 160 },
    {
      name: 'consent',
      label: 'Agreed to the Privacy Policy',
      type: 'checkbox',
      required: true,
      validate: (value: boolean | null | undefined) =>
        value === true || 'Consent is required to submit a walkthrough request.',
    },
    {
      name: 'agent',
      label: 'Agent use case',
      type: 'text',
      maxLength: 120,
      admin: { description: 'The agent whose use-case video the visitor watched.' },
    },
    {
      name: 'pageUrl',
      label: 'Page',
      type: 'text',
      maxLength: 500,
      admin: { description: 'Website page the form was sent from.' },
    },
  ],
  timestamps: true,
}
