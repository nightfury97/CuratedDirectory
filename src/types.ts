export interface Entry {
  id: string
  title: string
  url: string
  description: string
  category: string
  tags: string
  submittedBy: string
  approved: boolean
  createdAt: string
  updatedAt: string
}

export interface SubmitPayload {
  title: string
  url: string
  description: string
  category: string
  tags: string
  submittedBy: string
}

export interface AdminEntryInput {
  title: string
  url: string
  description: string
  category: string
  tags: string
  submittedBy: string
  approved: boolean
}

export interface DevLogRow {
  id: string
  entryId: string
  title: string
  body: string
  kind: string
  version: string
  author: string
  source: string
  isPrivate: boolean
  createdAt: string
}

export interface DevLogItem extends DevLogRow {
  product: { id: string; title: string; url: string; host: string; category: string }
}

export interface DevLogInput {
  entryId: string
  title: string
  body: string
  kind: string
  version: string
  author: string
  isPrivate: boolean
}
