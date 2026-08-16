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
