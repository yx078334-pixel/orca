import { useEffect, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslate } from '@/i18n/use-translate'
import { AccountProvider } from '../account-provider'
import { SearchableSetting } from '../../section-layout/SearchableSetting'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RuntimeClientTarget } from '#shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  RelayAccountsStatus,
  RelayProviderStatus
} from '#shared/agent-accounts/relay-balance/relay-balance-types'
import { formatRelayBalanceAmount } from '#shared/agent-accounts/relay-balance/relay-balance-parse'
import { ACCOUNTS_RELAY_SECTION_ID } from '../accounts-relay-search'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'

export function RelayAccountsSection({ owner }: { owner: RuntimeClientTarget }): React.JSX.Element {
  const t = useTranslate()
  const [status, setStatus] = useState<RelayAccountsStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const webClient = isWebClientLocation()

  const load = async (refresh: boolean, providerId?: string): Promise<void> => {
    try {
      const next = refresh
        ? await callRuntimeRpc(owner, 'accounts.relayRefresh', providerId ? { providerId } : {})
        : await callRuntimeRpc(owner, 'accounts.relayStatus')
      setStatus(next)
      setError(null)
    } catch {
      setError(
        t(
          'auto.components.settings.RelayAccountsSection.loadFailed',
          'Could not read relay balances on this host.'
        )
      )
    }
  }

  const ownerKey = owner.kind === 'environment' ? owner.environmentId : 'local'
  useEffect(() => {
    void load(true)
    // Reload when the Settings host changes; `load` closes over that owner.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerKey])

  return (
    <AccountProvider
      id={ACCOUNTS_RELAY_SECTION_ID}
      usageOnly
      name="API relays"
      configured={status?.providers.some((provider) => provider.apiKeyConfigured) === true}
      title={t('auto.components.settings.RelayAccountsSection.title', 'API relays')}
      description={t(
        'auto.components.settings.RelayAccountsSection.subtitle',
        'Show remaining balance for mxxzzz and other OpenAI-compatible New API relays.'
      )}
    >
      {error ? <p className="py-3 text-xs text-destructive">{error}</p> : null}
      {(status?.providers ?? []).map((provider) => (
        <RelayProviderRow
          key={provider.provider.id}
          owner={owner}
          provider={provider}
          webClient={webClient}
          onStatus={setStatus}
        />
      ))}
      {webClient ? null : (
        <AddRelayForm
          onSaved={(next) => {
            setStatus(next)
          }}
          owner={owner}
        />
      )}
    </AccountProvider>
  )
}

function RelayProviderRow({
  owner,
  provider,
  webClient,
  onStatus
}: {
  owner: RuntimeClientTarget
  provider: RelayProviderStatus
  webClient: boolean
  onStatus: (status: RelayAccountsStatus) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [refreshing, setRefreshing] = useState(false)
  const [draft, setDraft] = useState('')
  const balance = provider.balance

  return (
    <div className="space-y-2 border-t py-3 first:border-t-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-xs font-medium">{provider.provider.name}</p>
          <p className="text-xs text-muted-foreground">{provider.provider.apiBaseUrl}</p>
          {balance ? (
            <p className="text-xs tabular-nums">
              {t(
                'auto.components.settings.RelayAccountsSection.remaining',
                'Remaining {{amount}}',
                {
                  amount: formatRelayBalanceAmount(balance.remaining, balance)
                }
              )}
              {balance.used !== null
                ? ` · ${t('auto.components.settings.RelayAccountsSection.used', 'Used {{amount}}', {
                    amount: formatRelayBalanceAmount(balance.used, balance)
                  })}`
                : ''}
              {balance.total !== null
                ? ` · ${t(
                    'auto.components.settings.RelayAccountsSection.total',
                    'Total {{amount}}',
                    {
                      amount: formatRelayBalanceAmount(balance.total, balance)
                    }
                  )}`
                : ''}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {provider.apiKeyConfigured
                ? t(
                    'auto.components.settings.RelayAccountsSection.noBalance',
                    'Refresh to load the remaining balance.'
                  )
                : t(
                    'auto.components.settings.RelayAccountsSection.needKey',
                    'Save an API key or configure one in OpenCode.'
                  )}
            </p>
          )}
          {provider.keySource === 'opencode' ? (
            <p className="text-xs text-muted-foreground">
              {t(
                'auto.components.settings.RelayAccountsSection.opencodeKey',
                'Using the API key from OpenCode config.'
              )}
            </p>
          ) : null}
          {provider.error ? <p className="text-xs text-destructive">{provider.error}</p> : null}
        </div>
        <Button
          variant="outline"
          size="xs"
          disabled={refreshing}
          onClick={() => {
            setRefreshing(true)
            void callRuntimeRpc(owner, 'accounts.relayRefresh', {
              providerId: provider.provider.id
            })
              .then(onStatus)
              .finally(() => setRefreshing(false))
          }}
          className="shrink-0"
        >
          {refreshing ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            <RefreshCw className="size-3" />
          )}
          {t('auto.components.settings.RelayAccountsSection.refresh', 'Refresh')}
        </Button>
      </div>
      {webClient ? null : (
        <SearchableSetting
          title={t('auto.components.settings.RelayAccountsSection.keyTitle', 'API key')}
          className="space-y-2"
        >
          <Label>{t('auto.components.settings.RelayAccountsSection.keyTitle', 'API key')}</Label>
          <div className="flex gap-2">
            <Input
              type="password"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                provider.apiKeyConfigured
                  ? t('auto.components.settings.RelayAccountsSection.keySaved', 'Saved')
                  : t('auto.components.settings.RelayAccountsSection.keyPlaceholder', 'sk-…')
              }
              className="flex-1"
              spellCheck={false}
            />
            <Button
              variant="outline"
              size="xs"
              disabled={!draft.trim()}
              onClick={() => {
                void callRuntimeRpc(owner, 'accounts.relaySaveApiKey', {
                  providerId: provider.provider.id,
                  apiKey: draft
                }).then((next) => {
                  setDraft('')
                  onStatus(next)
                })
              }}
            >
              {t('auto.components.settings.RelayAccountsSection.save', 'Save')}
            </Button>
            {provider.keySource === 'saved' ? (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  void callRuntimeRpc(owner, 'accounts.relayClearApiKey', {
                    providerId: provider.provider.id
                  }).then(onStatus)
                }}
              >
                {t('auto.components.settings.RelayAccountsSection.forget', 'Forget key')}
              </Button>
            ) : null}
          </div>
        </SearchableSetting>
      )}
    </div>
  )
}

function AddRelayForm({
  owner,
  onSaved
}: {
  owner: RuntimeClientTarget
  onSaved: (status: RelayAccountsStatus) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [name, setName] = useState('')
  const [apiBaseUrl, setApiBaseUrl] = useState('')
  return (
    <div className="space-y-2 border-t py-3">
      <p className="text-xs font-medium">
        {t('auto.components.settings.RelayAccountsSection.addTitle', 'Add another relay')}
      </p>
      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={t('auto.components.settings.RelayAccountsSection.addName', 'Relay name')}
      />
      <Input
        value={apiBaseUrl}
        onChange={(event) => setApiBaseUrl(event.target.value)}
        placeholder={t(
          'auto.components.settings.RelayAccountsSection.addUrlPlaceholder',
          'https://relay.example/v1'
        )}
        spellCheck={false}
      />
      <Button
        variant="outline"
        size="xs"
        disabled={!name.trim() || !apiBaseUrl.trim()}
        onClick={() => {
          void callRuntimeRpc(owner, 'accounts.relaySaveProvider', {
            name,
            apiBaseUrl
          }).then((next) => {
            setName('')
            setApiBaseUrl('')
            onSaved(next)
          })
        }}
      >
        {t('auto.components.settings.RelayAccountsSection.add', 'Add relay')}
      </Button>
    </div>
  )
}
