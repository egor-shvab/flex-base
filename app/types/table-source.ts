/** The table a request is asked of: the one whose page is open, or the one a record belongs to. */
export interface ITableSource {
  workspaceAddress: string
  tableAddress: string
}
