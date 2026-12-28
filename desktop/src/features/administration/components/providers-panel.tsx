import type { ActivityListItem, ActivityModule } from '@pierre/shared/activities'
import { Copy, RefreshCw, Send } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'

import { serverApi } from '@/shared/api'
import { FileDrop } from '@/shared/components/file-drop'
import { CopyableInput, copyToClipboard, SelectField } from '@/shared/components/form-fields'
import type { SelectOption } from '@/shared/components/select-items'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/shared/components/ui/input-group'
import { Kbd } from '@/shared/components/ui/kbd'
import { Textarea } from '@/shared/components/ui/textarea'
import { toast } from '@/shared/components/ui/toast'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip'
import { useBinaryPreviewUrl } from '@/shared/hooks/use-binary-preview-url'

import {
  AdminDocumentShell,
  AdminRow,
  AdminRows,
  AdminSaveBar,
  AdminSection
} from './admin-document-layout'
import { StoredMark } from './stored-mark'

type ProvidersView = NonNullable<
  NonNullable<Awaited<ReturnType<typeof serverApi.getAdminProviders>>>['data']
>
type LlmType = 'anthropic' | 'openai' | 'openai-compatible'
type SectionKey = 'organism' | 'ai' | 'rcs' | 'email' | 'maileva'

const DEFAULT_URLS: Record<LlmType, string> = {
  anthropic: 'https://api.anthropic.com',
  openai: 'https://api.openai.com/v1',
  'openai-compatible': ''
}
const TYPES: SelectOption<LlmType>[] = [
  {
    value: 'anthropic',
    label: 'Anthropic',
    description: DEFAULT_URLS.anthropic
  },
  { value: 'openai', label: 'OpenAI', description: DEFAULT_URLS.openai },
  {
    value: 'openai-compatible',
    label: 'OpenAI-compatible',
    description: 'Mistral, Ollama, llama.cpp, vLLM…'
  }
]
const RCS_TEST_TEXT = 'Avez-vous bien reçu ce RCS ?'
function proposeSecret() {
  return [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
function isLlmType(v: string): v is LlmType {
  return v === 'anthropic' || v === 'openai' || v === 'openai-compatible'
}
function rcsSendContext(ids: readonly string[]): 'reclamations' | 'impayes' | null {
  return ids.includes('tickets') ? 'reclamations' : ids.includes('repayment') ? 'impayes' : null
}

function createInitialForm() {
  return {
    orgName: 'PIERRE',
    timezone: 'Europe/Paris',
    llmType: 'anthropic' as LlmType,
    llmBaseUrl: DEFAULT_URLS.anthropic,
    llmModel: 'claude-sonnet-5-5',
    llmEffort: 'medium',
    llmApiKey: '',
    rcsToken: '',
    rcsFrom: '',
    rcsSecret: proposeSecret(),
    emailDomain: '',
    emailToken: '',
    emailAccount: '',
    emailSecret: '',
    emailHtml: '',
    mailevaClientId: '',
    mailevaUsername: '',
    mailevaClientSecret: '',
    mailevaPassword: '',
    mailevaSenderId: '',
    mailevaTotp: '',
    mailevaName: '',
    mailevaStreet: '',
    mailevaPostal: '',
    mailevaCity: ''
  }
}

type ProvidersForm = ReturnType<typeof createInitialForm>
type StringKey = Exclude<keyof ProvidersForm, 'llmType'>
type RowTuple = readonly [
  StringKey,
  string,
  ReactNode?,
  {
    secret?: (f: ProvidersForm, v: ProvidersView | null) => boolean
    maxLength?: number
  }?
]

function ProviderFieldRows({
  rows,
  target,
  fieldId,
  form,
  view,
  serverValues,
  onUpdateField
}: {
  rows: readonly RowTuple[]
  target: SectionKey
  fieldId: string
  form: ProvidersForm
  view: ProvidersView | null
  serverValues: Partial<ProvidersForm>
  onUpdateField: (key: StringKey, value: string, target: SectionKey) => void
}) {
  return (
    <>
      {rows.map(([key, title, description, opts]) => {
        const marked = opts?.secret
          ? opts.secret(form, view) && form[key] === ''
          : Boolean(serverValues[key]) && form[key] === serverValues[key]
        return (
          <AdminRow key={key} title={title} description={description} htmlFor={`${fieldId}-${key}`}>
            <InputGroup>
              <InputGroupInput
                id={`${fieldId}-${key}`}
                mono
                type={opts?.secret ? 'password' : 'text'}
                value={form[key]}
                maxLength={opts?.maxLength}
                placeholder={opts?.secret && marked ? '••••••••' : undefined}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => onUpdateField(key, e.target.value, target)}
              />
              {marked ? (
                <InputGroupAddon align="inline-end">
                  <StoredMark name="Enregistré" />
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </AdminRow>
        )
      })}
    </>
  )
}

function viewToForm(v: ProvidersView): Partial<ProvidersForm> {
  const llmType = isLlmType(v.ai.type) ? v.ai.type : 'anthropic'
  const lines = v.maileva.address.split('\n')
  const match = /^(\d{5})\s+(.+)$/.exec((lines[5] ?? '').trim())
  return {
    llmType,
    llmBaseUrl: v.ai.baseUrl || DEFAULT_URLS[llmType],
    llmModel: v.ai.model || 'claude-sonnet-5-5',
    llmEffort: v.ai.effort || 'medium',
    rcsFrom: v.rcs.from,
    ...(v.rcs.secret ? { rcsSecret: v.rcs.secret } : {}),
    emailDomain: v.email.domain,
    emailAccount: v.email.account,
    mailevaClientId: v.maileva.clientId,
    mailevaUsername: v.maileva.username,
    mailevaSenderId: v.maileva.senderId,
    mailevaName: (lines[1] ?? '').trim(),
    mailevaStreet: (lines[3] ?? '').trim(),
    mailevaPostal: match?.[1] ?? '',
    mailevaCity: match?.[2]?.trim() ?? ''
  }
}

const LLM_PRICING = (
  <>
    Nom exact du modèle de langage qui sera utilisé à travers l'ensemble de l'application. Exemples
    et tarifications de modèles :{' '}
    <a
      href="https://platform.claude.com/docs/en/about-claude/pricing"
      target="_blank"
      rel="noreferrer"
    >
      Anthropic
    </a>
    {', '}
    <a href="https://developers.openai.com/api/docs/pricing" target="_blank" rel="noreferrer">
      OpenAI
    </a>
    {', '}
    <a href="https://docs.mistral.ai/inference/pricing" target="_blank" rel="noreferrer">
      Mistral
    </a>
    .
  </>
)

const ROWS: Record<'ai' | 'rcs' | 'emailId' | 'emailSecrets' | 'maileva', readonly RowTuple[]> = {
  ai: [
    ['llmModel', 'Modèle de langage', LLM_PRICING],
    [
      'llmEffort',
      'Effort de raisonnement',
      "Combien de temps le modèle de langage réfléchit-il avant de répondre à une question. Un effort de raisonnement plus important consomme davantage de tokens. Tous les modèles n’acceptent pas tous les niveaux. Se référer à la documentation de votre fournisseur d'inférence."
    ],
    [
      'llmBaseUrl',
      'Adresse de l’API',
      "Point d’accès du fournisseur d'inférence. Pour Anthropic et OpenAI la complétion est automatique. En local ou sur réseau interne (Ollama, llama.cpp, vLLM), http:// est autorisé (ex. http://127.0.0.1:11434/v1)."
    ],
    [
      'llmApiKey',
      'Clé de l’API',
      "Clé d'API du fournisseur d'inférence (facultative pour un serveur OpenAI-compatible local sans authentification). Un champ vide conserve la clé déjà enregistrée.",
      {
        secret: (f, v) =>
          v?.ai.hasKey === true && v.ai.type === f.llmType && v.ai.baseUrl === f.llmBaseUrl
      }
    ]
  ],
  rcs: [
    [
      'rcsFrom',
      'Expéditeur RCS/SMS',
      "Nom de l'expéditeurqui s'affichera dans vos RCS/SMS adreessés aux locataires et candidats. Il s'agit du nom de votre organisme déclaré chez CM.com, pas celui de l’agent."
    ],
    [
      'rcsToken',
      'Product token',
      "Identifiant disponible sous ce nom de « product token » dans l'interface d'administration de CM.com. Un champ vide conserve le token déjà enregistré.",
      { secret: (_f, v) => v?.rcs.configured === true }
    ]
  ],
  emailId: [
    [
      'emailDomain',
      'Domaine d’envoi',
      'Domaine des adresses depuis lesquelles partent les e-mails.'
    ],
    [
      'emailAccount',
      'Compte CM.com',
      'Compte e-mail ouvert chez CM.com. L’identifiant est un UUID.'
    ]
  ],
  emailSecrets: [
    [
      'emailToken',
      'Jeton produit',
      'Jeton remis par CM.com pour le canal e-mail. Un champ vide conserve le jeton déjà enregistré.',
      { secret: (_f, v) => v?.email.configured === true }
    ],
    [
      'emailSecret',
      'Secret du webhook',
      'Secret fourni par CM.com, pour vérifier que l’appel vient bien de chez eux. Un champ vide conserve le secret déjà enregistré.',
      { secret: (_f, v) => v?.email.configured === true }
    ]
  ],
  maileva: [
    ['mailevaClientId', 'Client ID', 'Identifiant de l’application fourni par Maileva.'],
    [
      'mailevaClientSecret',
      'Client Secret',
      'Secret de l’application. Un champ vide conserve le secret du même compte.',
      { secret: (_f, v) => v?.maileva.configured === true }
    ],
    [
      'mailevaUsername',
      'Username',
      'S’il commence par sandbox., Pierre sélectionne la sandbox. Sinon, la production.'
    ],
    [
      'mailevaPassword',
      'Password',
      'Mot de passe du Username, distinct du Client Secret. Un champ vide conserve celui du même compte.',
      { secret: (_f, v) => v?.maileva.configured === true }
    ],
    ['mailevaName', 'Nom / Société', '38 caractères maximum.', { maxLength: 38 }],
    ['mailevaStreet', 'Adresse', 'Facultative. 38 caractères maximum.', { maxLength: 38 }],
    ['mailevaPostal', 'Code postal', undefined, { maxLength: 5 }],
    ['mailevaCity', 'Ville', undefined, { maxLength: 32 }],
    [
      'mailevaSenderId',
      'Sender ID',
      'UUID renvoyé à la création de l’expéditeur. Inutile pour le courrier et le LRAR. Requis pour l’ERE et la LREQ.'
    ],
    [
      'mailevaTotp',
      'Clé OTP',
      'Clé Base32 permanente reçue de Maileva, pas le code à 6 chiffres. Utile seulement pour la LREQ. Un champ vide conserve la clé du même compte.',
      { secret: (_f, v) => v?.maileva.electronicReady === true }
    ]
  ]
}

async function followRcsTest(
  url: string,
  module: ActivityModule,
  ref: string,
  isCurrent: () => boolean,
  onStatus: (text: string) => void
) {
  function line(items: ActivityListItem[], ch: 'rcs' | 'sms') {
    const s = items.find((i) => i.type === 'message_sortant' && i.channel === ch)
    if (!s || s.type !== 'message_sortant') return null
    const n = ch === 'rcs' ? 'RCS' : 'SMS'
    return s.status === 'distribue' || s.status === 'lu'
      ? `${n} envoyé, webhook ok`
      : s.status === 'echoue'
        ? `${n} envoyé, webhook échec`
        : `${n} envoyé`
  }
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000))
    if (!isCurrent()) return
    const items =
      (
        await serverApi.getActivities({
          url,
          module,
          targetRef: ref,
          limit: 20
        })
      )?.data ?? []
    const incoming = items.find(
      (x) =>
        x.type === 'message_entrant' &&
        (x.content?.includes('« Oui »') || x.content?.includes('« Non »'))
    )
    const reply =
      incoming?.type === 'message_entrant'
        ? incoming.content?.includes('« Oui »')
          ? 'Oui'
          : 'Non'
        : null
    onStatus(
      [line(items, 'rcs'), line(items, 'sms'), reply ? `Réponse : ${reply}` : null]
        .filter(Boolean)
        .join(' · ') || 'RCS envoyé'
    )
    if (reply) return
  }
  if (isCurrent()) onStatus('Aucune réponse reçue')
}

function AddonTip(p: {
  label: string
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <InputGroupButton
            type="button"
            size="icon-xs"
            aria-label={p.label}
            disabled={p.disabled}
            onClick={p.onClick}
          />
        }
      >
        {p.children}
      </TooltipTrigger>
      <TooltipContent>{p.label}</TooltipContent>
    </Tooltip>
  )
}

export function ProvidersPanel({
  url,
  moduleIds,
  onBack
}: {
  url: string
  moduleIds: readonly string[]
  onBack: () => void
}) {
  const fieldId = useId()
  const [view, setView] = useState<ProvidersView | null>(null)
  const [form, setForm] = useState<ProvidersForm>(createInitialForm)
  const [logo, setLogo] = useState({ stored: false, version: 0 })
  const [sending, setSending] = useState({ email: false, rcs: false })
  const [rcsTest, setRcsTest] = useState({ phone: '', status: '' })
  const rcsPoll = useRef(0)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState<Record<SectionKey, string>>({
    organism: 'Aucune modification',
    ai: 'Aucune modification',
    rcs: 'Aucune modification',
    email: 'Aucune modification',
    maileva: 'Aucune modification'
  })

  const logoUrl = useBinaryPreviewUrl({
    enabled: logo.stored && Boolean(serverApi.getSetupFile),
    cacheKey: `${url}:${logo.version}`,
    mime: 'image/png',
    fetcher: () => serverApi.getSetupFile?.({ url, id: 'email/logo.png' }) ?? Promise.resolve(null)
  })
  const serverValues = view ? viewToForm(view) : {}
  function setSectionStatus(target: SectionKey, msg: string) {
    return setStatus((cur) => ({ ...cur, [target]: msg }))
  }
  function updateField<K extends keyof ProvidersForm>(
    key: K,
    value: ProvidersForm[K],
    target: SectionKey
  ) {
    setForm((cur) => ({ ...cur, [key]: value }))
    setSectionStatus(target, 'Modifications à enregistrer')
  }

  useEffect(() => {
    let cancelled = false
    void Promise.all([serverApi.getAdminProviders({ url }), serverApi.getAdminSetup({ url })]).then(
      ([providers, setup]) => {
        if (cancelled) return
        if (providers?.data) {
          setView(providers.data)
          setForm((cur) => ({ ...cur, ...viewToForm(providers.data) }))
        }
        if (!setup) return
        setLogo((l) => ({
          ...l,
          stored: setup.binaries.includes('email/logo.png')
        }))
        const updates: Partial<ProvidersForm> = {
          emailHtml: setup.texts['email/html'] ?? ''
        }
        if (setup.texts?.['global']) {
          try {
            const p = JSON.parse(setup.texts['global']) as {
              name?: unknown
              timezone?: unknown
            }
            if (typeof p.name === 'string' && p.name.trim()) updates.orgName = p.name
            if (typeof p.timezone === 'string' && p.timezone.trim()) updates.timezone = p.timezone
          } catch {
            // Keep default organism values
          }
        }
        setForm((cur) => ({ ...cur, ...updates }))
      }
    )
    return () => {
      cancelled = true
    }
  }, [url])

  useEffect(
    () => () => {
      rcsPoll.current += 1
    },
    []
  )

  async function saveSection(target: SectionKey) {
    type Outcome = {
      error?: string
      clear?: Partial<ProvidersForm>
      message?: string
    }
    function fail(res: { error?: { message: string } } | null | undefined): Outcome {
      return {
        error: res?.error?.message ?? 'Enregistrement impossible'
      }
    }
    const [mName, mStreet, mPostal, mCity] = [
      form.mailevaName.trim(),
      form.mailevaStreet.trim(),
      form.mailevaPostal.trim(),
      form.mailevaCity.trim()
    ]
    const locality = `${mPostal} ${mCity}`.trim()
    if (target === 'maileva') {
      if (
        (mName || mStreet || mPostal || mCity) &&
        (!mName || !/^\d{5}$/.test(mPostal) || !mCity)
      ) {
        return setSectionStatus('maileva', 'L’adresse exige un nom, un code postal et une ville.')
      }
      if (locality.length > 38)
        return setSectionStatus('maileva', 'Le code postal et la ville font 38 caractères maximum.')
    }

    setPending(true)
    try {
      async function put(
        body: Parameters<typeof serverApi.putAdminProviders>[0]['body'],
        clear: Partial<ProvidersForm>
      ): Promise<Outcome> {
        const res = await serverApi.putAdminProviders({ url, body })
        if (!res || 'error' in res) return fail(res)
        return {
          clear: {
            ...clear,
            ...(res.data.rcsSecret ? { rcsSecret: res.data.rcsSecret } : {})
          },
          message: res.data.warning ?? 'Enregistré'
        }
      }

      let out: Outcome = {}
      if (target === 'organism') {
        const res = await serverApi.putAdminSetup({
          url,
          id: 'global',
          body: JSON.stringify({
            name: form.orgName.trim(),
            timezone: form.timezone.trim()
          })
        })
        if (!res || 'error' in res) out = fail(res)
      } else if (target === 'ai') {
        out = await put(
          {
            group: 'ai',
            llmType: form.llmType,
            llmBaseUrl: form.llmBaseUrl,
            llmApiKey: form.llmApiKey,
            llmModel: form.llmModel,
            llmEffort: form.llmEffort
          },
          { llmApiKey: '' }
        )
      } else if (target === 'rcs') {
        out = await put(
          {
            group: 'rcs',
            rcsToken: form.rcsToken,
            rcsFrom: form.rcsFrom,
            rcsSecret: form.rcsSecret
          },
          { rcsToken: '' }
        )
      } else if (target === 'email') {
        const html = await serverApi.putAdminSetup({
          url,
          id: 'email/html',
          body: form.emailHtml
        })
        if (!html || 'error' in html) out = fail(html)
        else if (
          form.emailDomain &&
          form.emailAccount &&
          (view?.email.configured || (form.emailToken && form.emailSecret))
        ) {
          out = await put(
            {
              group: 'email',
              emailDomain: form.emailDomain,
              emailToken: form.emailToken,
              emailAccount: form.emailAccount,
              emailSecret: form.emailSecret
            },
            { emailToken: '', emailSecret: '' }
          )
        }
      } else {
        out = await put(
          {
            group: 'maileva',
            clientId: form.mailevaClientId,
            username: form.mailevaUsername,
            clientSecret: form.mailevaClientSecret,
            password: form.mailevaPassword,
            senderId: form.mailevaSenderId,
            totpSecret: form.mailevaTotp,
            address: mName || mStreet || locality ? `${mName}\n${mStreet}\n${locality}` : ''
          },
          { mailevaClientSecret: '', mailevaPassword: '', mailevaTotp: '' }
        )
      }

      if (out.error) {
        return setSectionStatus(target, out.error)
      }
      if (out.clear) setForm((cur) => ({ ...cur, ...out.clear }))
      if (target !== 'organism') {
        const fresh = await serverApi.getAdminProviders({ url })
        if (fresh?.data) {
          setView(fresh.data)
          setForm((cur) => ({ ...cur, ...viewToForm(fresh.data) }))
        }
      }
      setSectionStatus(target, out.message ?? 'Enregistré')
      toast.add({ title: 'Enregistré', type: 'success' })
    } catch {
      setSectionStatus(target, 'Impossible d’enregistrer les paramètres.')
    } finally {
      setPending(false)
    }
  }

  async function uploadLogo(file: File) {
    if (file.type !== 'image/png' && !file.name.toLowerCase().endsWith('.png')) {
      return void toast.add({
        title: 'Le logo doit être un PNG',
        type: 'error'
      })
    }
    const res = await serverApi.putAdminSetup({
      url,
      id: 'email/logo.png',
      bytes: new Uint8Array(await file.arrayBuffer())
    })
    if (!res || 'error' in res)
      return setSectionStatus('email', res?.error.message ?? 'Téléversement refusé')
    setLogo((l) => ({ stored: true, version: l.version + 1 }))
    toast.add({ title: 'Téléversé', type: 'success' })
  }

  async function sendRcsTest() {
    const module = rcsSendContext(moduleIds)
    if (!module) return
    const gen = ++rcsPoll.current
    const ref = `rcs-test-${crypto.randomUUID()}`
    setSending((s) => ({ ...s, rcs: true }))
    setRcsTest((t) => ({ ...t, status: '' }))
    const res = await serverApi.sendCommunication({
      url,
      idempotencyKey: crypto.randomUUID(),
      channel: 'rcs',
      module,
      targetRef: ref,
      recipient: rcsTest.phone.trim(),
      content: {
        body: RCS_TEST_TEXT,
        sms_fallback: RCS_TEST_TEXT,
        choices: [
          { type: 'reply', label: 'Oui' },
          { type: 'reply', label: 'Non' }
        ]
      }
    })
    if (gen !== rcsPoll.current) return
    if (!res || 'error' in res) {
      setSending((s) => ({ ...s, rcs: false }))
      return setRcsTest((t) => ({
        ...t,
        status: res?.error.message ?? 'Envoi impossible'
      }))
    }
    await followRcsTest(
      url,
      module,
      ref,
      () => gen === rcsPoll.current,
      (text) =>
        setRcsTest((t) => ({
          ...t,
          status: text === 'Aucune réponse reçue' && t.status ? `${t.status} · ${text}` : text
        }))
    )
    if (gen === rcsPoll.current) setSending((s) => ({ ...s, rcs: false }))
  }

  async function sendTestEmail() {
    setSending((s) => ({ ...s, email: true }))
    const res = await serverApi.postEmailTest({ url })
    setSending((s) => ({ ...s, email: false }))
    if (!res || 'error' in res) setSectionStatus('email', res?.error.message ?? 'Envoi impossible')
    else toast.add({ title: 'Email de test envoyé', type: 'success' })
  }

  function section(
    id: string,
    title: string,
    target: SectionKey,
    children: ReactNode,
    opts?: { mark?: string; pending?: boolean }
  ) {
    return (
      <AdminSection id={id} title={title} mark={opts?.mark} pending={opts?.pending} spaced>
        <AdminRows>{children}</AdminRows>
        <AdminSaveBar
          disabled={pending || view === null}
          status={status[target]}
          onSave={() => void saveSection(target)}
        />
      </AdminSection>
    )
  }

  function webhookRow(title: string, description: string, value: string) {
    return (
      <AdminRow title={title} description={description}>
        <CopyableInput value={value} ariaLabel={title} copyLabel={`Copier ${title}`} />
      </AdminRow>
    )
  }

  const emailTestReady =
    ['logo_inline_cid', 'message'].every((f) => form.emailHtml.includes(`{{ ${f} }}`)) &&
    logo.stored
  const mailevaEnv = form.mailevaUsername.trim().toLowerCase().startsWith('sandbox.')
    ? 'Sandbox'
    : form.mailevaUsername.trim()
      ? 'Production'
      : ''

  return (
    <AdminDocumentShell title="Paramètres généraux + Services" onBack={onBack}>
      {section(
        'organisme',
        'Organisme',
        'organism',
        <>
          <AdminRow
            title="Nom de l’agent"
            htmlFor={`${fieldId}-name`}
            description={
              <>
                Nom de l'agent à travers l'ensemble de l’application. On sollicite son intervention
                ou son aide dans un dossier, ou sur un sujet, en saisissant{' '}
                <Kbd>@{form.orgName.trim() || 'nom'}</Kbd> dans l'interface.
              </>
            }
          >
            <Input
              id={`${fieldId}-name`}
              mono
              value={form.orgName}
              spellCheck={false}
              onChange={(e) => updateField('orgName', e.target.value, 'organism')}
            />
          </AdminRow>
          <AdminRow
            title="Fuseau horaire"
            htmlFor={`${fieldId}-zone`}
            description={
              <>
                Fuseau horaire utilisé à travers l'ensemble de l’instance. Indiquer{' '}
                <Kbd>Europe/Paris</Kbd> pour la métropole. Consulter{' '}
                <a
                  href="https://en.wikipedia.org/wiki/List_of_tz_database_time_zones"
                  target="_blank"
                  rel="noreferrer"
                >
                  la liste complète
                </a>{' '}
                pour d'autres localisations.
              </>
            }
          >
            <Input
              id={`${fieldId}-zone`}
              mono
              value={form.timezone}
              spellCheck={false}
              onChange={(e) => updateField('timezone', e.target.value, 'organism')}
            />
          </AdminRow>
        </>
      )}

      {section(
        'langage',
        'Intelligence artificielle (LLM)',
        'ai',
        <>
          <AdminRow
            title="Type d'API utilisée"
            description="Format de l'API du fournisseur d'inférence : Anthropic, OpenAI, ou OpenAI-compatible (Mistral, Ollama, llama.cpp, vLLM, serveur GPU interne…)."
            htmlFor={`${fieldId}-kind`}
          >
            <SelectField
              id={`${fieldId}-kind`}
              items={TYPES}
              value={form.llmType}
              onValueChange={(next) => {
                if (!isLlmType(next)) return
                setForm((cur) => ({
                  ...cur,
                  llmType: next,
                  llmBaseUrl: DEFAULT_URLS[next]
                }))
                setSectionStatus('ai', 'Modifications à enregistrer')
              }}
            />
          </AdminRow>
          <ProviderFieldRows
            rows={ROWS.ai}
            target="ai"
            fieldId={fieldId}
            form={form}
            view={view}
            serverValues={serverValues}
            onUpdateField={updateField}
          />
        </>
      )}

      {section(
        'rcs',
        'RCS/SMS (via CM.com)',
        'rcs',
        <>
          <ProviderFieldRows
            rows={ROWS.rcs}
            target="rcs"
            fieldId={fieldId}
            form={form}
            view={view}
            serverValues={serverValues}
            onUpdateField={updateField}
          />
          {webhookRow(
            'Webhook RCS',
            'Adresse que CM.com appelle quand un message RCS arrive. À coller dans leur console.',
            view?.webhooks.rcs ?? ''
          )}
          <AdminRow
            title="Secret à recopier dans CM.com"
            description="Affiché une seule fois. À recopier dans CM.com pour qu’il signe ses appels."
          >
            <InputGroup>
              <InputGroupInput
                mono
                readOnly
                value={form.rcsSecret}
                aria-label="Secret à recopier dans CM.com"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  aria-label="Copier Secret à recopier dans CM.com"
                  disabled={!form.rcsSecret}
                  onClick={() => void copyToClipboard(form.rcsSecret, 'Copié')}
                >
                  <Copy />
                </InputGroupButton>
                <AddonTip
                  label="Nouveau secret"
                  disabled={pending}
                  onClick={() => updateField('rcsSecret', proposeSecret(), 'rcs')}
                >
                  <RefreshCw />
                </AddonTip>
              </InputGroupAddon>
            </InputGroup>
          </AdminRow>
          <AdminRow
            title="Test d'envoi RCS/SMS"
            description="Adresse un RCS/SMS au numéro de téléphone spécifié."
            htmlFor={`${fieldId}-rcs-test`}
          >
            <div className="flex flex-col gap-2">
              <InputGroup>
                <InputGroupInput
                  id={`${fieldId}-rcs-test`}
                  value={rcsTest.phone}
                  spellCheck={false}
                  onChange={(e) => setRcsTest((t) => ({ ...t, phone: e.target.value }))}
                />
                <InputGroupAddon align="inline-end">
                  <AddonTip
                    label="Envoyer"
                    disabled={
                      !view?.rcs.configured ||
                      !rcsSendContext(moduleIds) ||
                      !rcsTest.phone.trim() ||
                      sending.rcs ||
                      pending
                    }
                    onClick={() => void sendRcsTest()}
                  >
                    <Send />
                  </AddonTip>
                </InputGroupAddon>
              </InputGroup>
              {rcsTest.status ? (
                <p className="text-muted-foreground text-xs leading-4" aria-live="polite">
                  {rcsTest.status}
                </p>
              ) : null}
            </div>
          </AdminRow>
        </>,
        {
          mark: view?.rcs.configured ? 'RCS paramétré' : undefined,
          pending: view != null
        }
      )}

      {section(
        'email',
        'Email',
        'email',
        <>
          <ProviderFieldRows
            rows={ROWS.emailId}
            target="email"
            fieldId={fieldId}
            form={form}
            view={view}
            serverValues={serverValues}
            onUpdateField={updateField}
          />
          {webhookRow(
            'Webhook email',
            'Adresse que CM.com appelle quand un e-mail arrive. À coller dans leur console.',
            view?.webhooks.email ?? ''
          )}
          <ProviderFieldRows
            rows={ROWS.emailSecrets}
            target="email"
            fieldId={fieldId}
            form={form}
            view={view}
            serverValues={serverValues}
            onUpdateField={updateField}
          />
          <AdminRow
            title="Logo"
            description="Image de l’organisme dans les e-mails. PNG transparent, bord à bord."
            htmlFor={`${fieldId}-logo`}
          >
            <div className="flex min-w-0 items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo enregistré"
                  className="border-input bg-background h-8 w-auto max-w-48 shrink-0 rounded-md border object-contain p-0.5"
                />
              ) : null}
              <FileDrop
                id={`${fieldId}-logo`}
                className="min-w-0 flex-1"
                accept=".png"
                placeholder="Déposer le PNG"
                onFiles={([file]) => file && void uploadLogo(file)}
              />
            </div>
          </AdminRow>
          <Field>
            <FieldLabel htmlFor={`${fieldId}-email-html`}>Gabarit</FieldLabel>
            <FieldDescription>
              Mise en page des e-mails. {'{{ logo_inline_cid }}'} et {'{{ message }}'} restent : le
              premier place le logo, le second le texte envoyé.
            </FieldDescription>
            <Textarea
              id={`${fieldId}-email-html`}
              value={form.emailHtml}
              spellCheck={false}
              mono
              className="max-h-96"
              onChange={(e) => updateField('emailHtml', e.target.value, 'email')}
            />
          </Field>
          <AdminRow
            title="E-mail de test"
            description="Envoie le gabarit et le logo déjà enregistrés, pour vérifier la mise en page."
          >
            <Button
              type="button"
              variant="outline"
              disabled={!emailTestReady || sending.email || pending}
              onClick={() => void sendTestEmail()}
            >
              Envoyer
            </Button>
          </AdminRow>
        </>
      )}

      {section(
        'courrier',
        'Courrier (via La Poste)',
        'maileva',
        <>
          <AdminRow
            title="Environnement détecté"
            description="Déduit du Username. Un Username qui commence par sandbox. sélectionne la sandbox."
          >
            <Input mono readOnly value={mailevaEnv} aria-label="Environnement détecté" />
          </AdminRow>
          <ProviderFieldRows
            rows={ROWS.maileva}
            target="maileva"
            fieldId={fieldId}
            form={form}
            view={view}
            serverValues={serverValues}
            onUpdateField={updateField}
          />
        </>,
        {
          mark: view?.maileva.configured ? 'Identifiants Maileva enregistrés' : undefined,
          pending: view != null
        }
      )}

      <AdminSection id="signature" title="Signature électronique (via La Poste)">
        <FieldDescription>Intégration en cours</FieldDescription>
      </AdminSection>
    </AdminDocumentShell>
  )
}
