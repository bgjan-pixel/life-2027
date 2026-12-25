import type { AppStorage, AppRepository } from './types.ts'
import type { AppData } from './schema.ts'

export class LocalStorageRepository implements AppRepository {
  private readonly storage: AppStorage

  private readonly owner: string
  constructor(storage: AppStorage, owner = 'guest') {
    this.owner = owner
    this.storage = storage
  }

  async load(): Promise<AppData | null> {
    return this.storage.loadData(this.owner)
  }

  async save(data: AppData): Promise<void> {
    this.storage.saveData(data, this.owner)
  }

  async status() {
    return this.storage.getStatus()
  }

  async export(): Promise<string> {
    return this.storage.exportData(this.owner)
  }

  async preview(text: string) {
    return this.storage.previewImport(text, this.owner)
  }

  async import(text: string): Promise<void> {
    this.storage.importData(text, this.owner)
  }

  async reset(): Promise<void> {
    this.storage.resetData(this.owner)
  }
}
