import { emptyAppData, fromStored, toStored, type AppData, type AppDataRepository } from './appData'

const STORAGE_KEY = 'quran-vocab:data'

export function createLocalStorageRepository(storage: Storage = window.localStorage): AppDataRepository {
  return {
    load(): AppData {
      const json = storage.getItem(STORAGE_KEY)
      if (json === null) return emptyAppData()
      try {
        return fromStored(JSON.parse(json))
      } catch (error) {
        // Never silently wipe progress: keep a copy of the unreadable data before starting fresh.
        storage.setItem(`${STORAGE_KEY}:corrupted:${Date.now()}`, json)
        console.error('Stored data could not be read; a copy was kept.', error)
        return emptyAppData()
      }
    },
    save(data: AppData): void {
      storage.setItem(STORAGE_KEY, JSON.stringify(toStored(data)))
    },
  }
}
