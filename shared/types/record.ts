import type { IUserRef } from '#shared/types/auth'
import type { IField } from '#shared/types/field'
import type { IFileRef } from '#shared/types/file'
import type { IRecordSort, TRecordFilterValues, TSortDirection } from '#shared/types/filter'
import type { ITable } from '#shared/types/table'

export type TRecordSingleValue = string | number | boolean | null

export type TRecordValue = TRecordSingleValue | string[]

export type TRecordData = Record<string, TRecordValue>

export interface IRecord {
  id: string
  number: number
  /** Whose record it is under an `OWN` scope; `null` once its author's account is gone. */
  createdById: string | null
  /** Who saved it last; `null` once that account is gone. */
  updatedById: string | null
  data: TRecordData
  createdAt: string
  updatedAt: string
}

/** Who wrote a record. Only the one-record read carries it; a list does not join the users. */
export interface IRecordWithAuthors extends IRecord {
  createdBy: IUserRef | null
  updatedBy: IUserRef | null
}

export interface IRecordPage {
  records: IRecord[]
  total: number
  totalCapped: boolean
  page: number
  pageSize: number
  linkedRecords: Record<string, Record<string, ILinkedRecord>>
  referencedUsers: Record<string, IUserRef>
  referencedFiles: Record<string, IFileRef>
}

/** One field's footer cell, computed over every record the view matches — never one page. */
export type TAggregateResult =
  | { aggregate: 'SUM'; value: number | null }
  /** `count` is how many values the average read: blanks are left out. */
  | { aggregate: 'AVERAGE'; value: number | null; count: number }
  | { aggregate: 'RANGE'; min: TRecordSingleValue; max: TRecordSingleValue }
  | { aggregate: 'FILLED' | 'EMPTY' | 'UNIQUE'; count: number }

export interface IRecordAggregates {
  /** Exact, where a page's `total` is capped: the aggregates read every matching row anyway. */
  recordCount: number
  /** By field key; a field with no aggregate is absent. */
  results: Record<string, TAggregateResult>
}

export interface ILinkedRecord {
  number: number
  label: string | null
}

export interface IRecordOption extends ILinkedRecord {
  id: string
}

export interface IOpenRecord {
  tableAddress: string
  recordAddress: string
}

export interface IRecordDetail {
  table: Pick<ITable, 'id' | 'number' | 'name'>
  fields: IField[]
  record: IRecordWithAuthors
  linkedRecords: Record<string, Record<string, ILinkedRecord>>
  referencedUsers: Record<string, IUserRef>
  referencedFiles: Record<string, IFileRef>
}

export interface IRecordQueryState {
  page: number
  sort: IRecordSort
  filters: TRecordFilterValues
  search: string
}

export interface IRecordQuery extends IRecordQueryState {
  pageSize: number
}

export interface IRecordQueryParams extends Record<string, unknown> {
  page: number
  pageSize: number
  sort?: string
  dir: TSortDirection
  search?: string
}
