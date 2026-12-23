import type { AppStorage, AppRepository } from './types.ts'
import type { AppData } from './schema.ts'

export class LocalStorageRepository implements AppRepository {
  private readonly storage: AppStorage

  constructor(storage: AppStorage) {
    this.storage = storage
  }

  async load(): Promise<AppData | null> {
    return this.storage.loadData()
  }

  async save(data: AppData): Promise<void> {
    this.storage.saveData(data)
  }

  async status() {
    return this.storage.getStatus()
  }

  async export(): Promise<string> {
    return this.storage.exportData()
  }

  async preview(text: string) {
    return this.storage.previewImport(text)
  }

  async import(text: string): Promise<void> {
    this.storage.importData(text)
  }

  async reset(): Promise<void> {
    this.storage.resetData()
  }
}
