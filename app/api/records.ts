import { buildIfMatchHeaders, useApi } from '~/api/client'
import { apiPath } from '~/api/paths'
import type {
  IRecordCreatedResponse,
  IRecordDeletedResponse,
  IRecordResponse,
} from '#shared/types/api'
import type {
  IRecordAggregates,
  IRecordBoard,
  IRecordBoardSlice,
  IRecordCalendar,
  IRecordDetail,
  IRecordPage,
  IRecordQueryState,
  TRecordData,
} from '#shared/types/record'
import type { IDayWindow } from '#shared/utils/calendar-day'
import { toRecordQueryParams } from '#shared/utils/record-query'

/** A board reads the list's filters, search and sort, never its page. */
function toBoardQueryParams(query: IRecordQueryState, groupFieldKey: string) {
  return { ...toRecordQueryParams({ ...query, page: 1 }), groupField: groupFieldKey }
}

export function useRecordsApi() {
  const api = useApi()

  return {
    list: (
      workspaceAddress: string,
      tableAddress: string,
      query: IRecordQueryState,
      signal?: AbortSignal,
    ) =>
      api<IRecordPage>(apiPath.records(workspaceAddress, tableAddress), {
        query: toRecordQueryParams(query),
        signal,
      }),
    aggregates: (
      workspaceAddress: string,
      tableAddress: string,
      query: IRecordQueryState,
      signal?: AbortSignal,
    ) =>
      api<IRecordAggregates>(apiPath.recordAggregates(workspaceAddress, tableAddress), {
        query: toRecordQueryParams(query),
        signal,
      }),
    board: (
      workspaceAddress: string,
      tableAddress: string,
      groupFieldKey: string,
      query: IRecordQueryState,
      signal?: AbortSignal,
    ) =>
      api<IRecordBoard>(apiPath.recordBoard(workspaceAddress, tableAddress), {
        query: toBoardQueryParams(query, groupFieldKey),
        signal,
      }),
    /** `value` `null` is the «No {field}» column, sent as no `groupValue` at all. */
    boardColumn: (
      workspaceAddress: string,
      tableAddress: string,
      groupFieldKey: string,
      query: IRecordQueryState,
      column: { value: string | null; offset: number },
      signal?: AbortSignal,
    ) =>
      api<IRecordBoardSlice>(apiPath.recordBoardColumn(workspaceAddress, tableAddress), {
        query: {
          ...toBoardQueryParams(query, groupFieldKey),
          groupValue: column.value ?? undefined,
          offset: String(column.offset),
        },
        signal,
      }),
    /** A calendar reads the list's filters and search; its days order themselves. */
    calendar: (
      workspaceAddress: string,
      tableAddress: string,
      dateFieldKey: string,
      query: IRecordQueryState,
      window: IDayWindow,
      signal?: AbortSignal,
    ) =>
      api<IRecordCalendar>(apiPath.recordCalendar(workspaceAddress, tableAddress), {
        query: {
          ...toRecordQueryParams({ ...query, page: 1 }),
          calendarField: dateFieldKey,
          calendarFrom: window.from,
          calendarTo: window.to,
        },
        signal,
      }),
    detail: (workspaceAddress: string, tableAddress: string, recordAddress: string) =>
      api<IRecordDetail>(apiPath.record(workspaceAddress, tableAddress, recordAddress)),
    create: (workspaceAddress: string, tableAddress: string, data: TRecordData) =>
      api<IRecordCreatedResponse>(apiPath.records(workspaceAddress, tableAddress), {
        method: 'POST',
        body: data,
      }),
    /** `readUpdatedAt` is the version the form was opened on; a newer one on the server is a 412. */
    update: (
      workspaceAddress: string,
      tableAddress: string,
      recordAddress: string,
      data: TRecordData,
      readUpdatedAt: string,
    ) =>
      api<IRecordResponse>(apiPath.record(workspaceAddress, tableAddress, recordAddress), {
        method: 'PATCH',
        body: data,
        headers: buildIfMatchHeaders(readUpdatedAt),
      }),
    remove: (workspaceAddress: string, tableAddress: string, recordAddress: string) =>
      api<IRecordDeletedResponse>(apiPath.record(workspaceAddress, tableAddress, recordAddress), {
        method: 'DELETE',
      }),
  }
}
