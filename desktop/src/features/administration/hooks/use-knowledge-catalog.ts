import {
  isKnowledgeSourceConfigured,
  type KnowledgeData,
  type KnowledgeSource
} from '@pierre/shared/knowledge'
import { useCallback, useEffect, useRef, useState } from 'react'

import { serverApi } from '@/shared/api'
import { toast } from '@/shared/components/ui/toast'
import { ipcErrorMessage, isIpcData } from '@/shared/lib/ipc-error'
import { warnRenderer } from '@/shared/lib/renderer-log'
import type { IpcDataResult } from '@/shared/types/window-api'

export function useKnowledgeCatalog(url: string) {
  const [data, setData] = useState<KnowledgeData | null>(null)
  const [loadError, setLoadError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [buildStatus, setBuildStatus] = useState<string | null>(null)
  const seenBuild = useRef<{ id?: string; status?: string }>({})
  const pollInFlight = useRef(false)

  const apply = useCallback((res: IpcDataResult<KnowledgeData> | undefined) => {
    const err = ipcErrorMessage(res, 'Impossible de joindre le serveur.')
    if (err || !isIpcData(res)) return setLoadError(err ?? 'Impossible de joindre le serveur.')
    setData(res.data)
    setLoadError('')
    const status = res.data.lastBuild?.status ?? null
    setBuildStatus(status)
    seenBuild.current = {
      id: res.data.lastBuild?.id,
      status: status ?? undefined
    }
  }, [])
  const load = useCallback(
    async () => apply(await serverApi.getAdminKnowledge({ url })),
    [apply, url]
  )

  useEffect(() => {
    let cancelled = false
    void (serverApi.getAdminKnowledge({ url }) ?? Promise.resolve(undefined)).then(
      (res) => !cancelled && apply(res)
    )
    return () => {
      cancelled = true
    }
  }, [apply, url])

  useEffect(() => {
    if (buildStatus !== 'queued' && buildStatus !== 'running') return
    let cancelled = false
    const timer = window.setInterval(() => {
      if (pollInFlight.current) return
      pollInFlight.current = true
      void (async () => {
        try {
          const res = await serverApi.getKnowledgeBuilds({ url })
          if (cancelled || !isIpcData(res)) return
          const last = res.data.builds[0] ?? null
          if (last?.id !== seenBuild.current.id || last?.status !== seenBuild.current.status)
            await load()
        } catch (error) {
          warnRenderer('useKnowledgeCatalog.poll', error)
        } finally {
          pollInFlight.current = false
        }
      })()
    }, 1_500)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [buildStatus, load, url])

  function replaceSource(source: KnowledgeSource) {
    setData(
      (cur) =>
        cur && {
          ...cur,
          sources: cur.sources.map((s) => (s.id === source.id ? source : s))
        }
    )
    void load()
  }

  async function upload(): Promise<KnowledgeSource | null> {
    const picked = await window.api?.pickKnowledgeFiles()
    if (!picked?.length) return null
    setUploading(true)
    try {
      const res = await window.api?.uploadKnowledgeFiles({
        url,
        filePaths: picked.map((f) => f.path)
      })
      const err = ipcErrorMessage(res, 'Impossible de joindre le serveur.')
      if (err || !isIpcData(res)) {
        toast.add({
          title: err ?? 'Impossible de joindre le serveur.',
          type: 'error'
        })
        return null
      }
      await load()
      const changed = res.data.sources.filter((i) => i.changed).map((i) => i.source)
      toast.add({
        title: changed.length > 0 ? 'Sources mises à jour' : 'Fichiers inchangés',
        type: 'success'
      })
      return changed.find((s) => !isKnowledgeSourceConfigured(s)) ?? changed[0] ?? null
    } finally {
      setUploading(false)
    }
  }

  async function rebuild() {
    const res = await serverApi.rebuildKnowledge({ url })
    if (!res) return
    if ('error' in res) return void toast.add({ title: res.error.message, type: 'error' })
    await load()
  }

  async function removeSource(source: KnowledgeSource): Promise<boolean> {
    if (!(await serverApi.deleteKnowledgeSource({ url, id: source.id }))) {
      toast.add({ title: 'Impossible de supprimer la source.', type: 'error' })
      return false
    }
    await load()
    toast.add({
      title: source.fileType === 'xlsx' ? 'Onglet retiré' : 'Fichier supprimé',
      type: 'success'
    })
    return true
  }

  return {
    data,
    loadError,
    uploading,
    load,
    replaceSource,
    upload,
    rebuild,
    removeSource
  }
}
