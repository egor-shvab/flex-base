import { createError } from 'h3'
import { prisma } from '#server/db/prisma'
import { memberSelect, toSharedMember, type TMemberRow } from '#server/db/workspaces'
import { RoleService } from '#server/services/roles'
import { isMissingRow } from '#server/db/prisma-errors'
import { buildChangedMeanwhileError, toHttpError } from '#server/utils/http-errors'
import { userRefSelect } from '#server/db/users'
import { MEMBER_OPTIONS_LIMIT } from '#shared/constants/record'
import { isComputedField, readFieldValue } from '#shared/field-types/computed'
import { isUserReference } from '#shared/field-types/reference'
import type { IUserRef } from '#shared/types/auth'
import type { IField } from '#shared/types/field'
import type { TRecordFilterValues } from '#shared/types/filter'
import type { IRecord, TRecordData } from '#shared/types/record'
import type { IWorkspaceMember, IWorkspaceMembership } from '#shared/types/workspace'
import { canManageMember, hasPermission } from '#shared/utils/permissions'
import { toReferenceIds } from '#shared/utils/reference-ids'

const memberErrors = { notFound: 'Member not found' }

/** A member as the caller may see them: roles and ownership reach only whoever may see roles. */
function toMemberForViewer(
  member: IWorkspaceMember,
  actor: IWorkspaceMembership,
): IWorkspaceMember {
  if (hasPermission(actor, 'ROLES_VIEW')) return member
  return { ...member, isOwner: false, role: null }
}

async function listMembers(actor: IWorkspaceMembership): Promise<IWorkspaceMember[]> {
  const rows = await prisma.workspaceMember.findMany({
    where: { workspaceId: actor.workspace.id },
    orderBy: { createdAt: 'asc' },
    select: memberSelect,
  })

  return rows.map((row) => toMemberForViewer(toSharedMember(row), actor))
}

/** Within the workspace, so a member id from another one is a 404 like any missing member. */
async function getMember(workspaceId: string, memberId: string): Promise<TMemberRow> {
  const row = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: memberSelect,
  })

  if (!row) throw createError({ statusCode: 404, statusMessage: memberErrors.notFound })

  return row
}

interface IManagedMemberRow {
  row: TMemberRow
  roleUpdatedAt: Date
}

/** The owner, the actor themself, or a member whose role reaches past the actor's access. */
async function getManagedMember(
  actor: IWorkspaceMembership,
  memberId: string,
): Promise<IManagedMemberRow> {
  const row = await getMember(actor.workspace.id, memberId)
  const reach = await RoleService.getRoleReach(actor, row.role.id)

  if (!canManageMember(actor, toSharedMember(row), reach.isWithinActor)) {
    throw createError({ statusCode: 403, statusMessage: "You can't change or remove this member" })
  }

  return { row, roleUpdatedAt: reach.updatedAt }
}

/**
 * The decision rests on the member's role as read, so the write repeats it: the same role at the
 * same version, or nothing is written. Without it, a member raised past the actor's reach in
 * between could still be changed or removed by them.
 */
function buildManagedMemberWhere(actor: IWorkspaceMembership, managed: IManagedMemberRow) {
  return {
    id: managed.row.id,
    workspaceId: actor.workspace.id,
    roleId: managed.row.role.id,
    role: { updatedAt: managed.roleUpdatedAt },
  }
}

async function toMemberWriteError(error: unknown, actor: IWorkspaceMembership, memberId: string) {
  if (isMissingRow(error)) {
    const current = await prisma.workspaceMember.findFirst({
      where: { id: memberId, workspaceId: actor.workspace.id },
      select: { id: true },
    })
    if (current) return buildChangedMeanwhileError('member')
  }
  return toHttpError(error, memberErrors)
}

/**
 * The new role is checked, not repeated in the write: widening it meanwhile takes someone allowed
 * to, so the member ends with what that person set, never more than the actor could grant.
 */
async function changeMemberRole(
  actor: IWorkspaceMembership,
  memberId: string,
  roleId: string,
): Promise<IWorkspaceMember> {
  const managed = await getManagedMember(actor, memberId)
  await RoleService.requireAssignableRole(actor, roleId)

  try {
    return toSharedMember(
      await prisma.workspaceMember.update({
        where: buildManagedMemberWhere(actor, managed),
        data: { roleId },
        select: memberSelect,
      }),
    )
  } catch (error) {
    throw await toMemberWriteError(error, actor, memberId)
  }
}

async function removeMember(actor: IWorkspaceMembership, memberId: string): Promise<void> {
  const managed = await getManagedMember(actor, memberId)

  try {
    await prisma.workspaceMember.delete({
      where: buildManagedMemberWhere(actor, managed),
      select: { id: true },
    })
  } catch (error) {
    throw await toMemberWriteError(error, actor, memberId)
  }
}

/** Who a member picker offers: the workspace's members now, as names alone. */
async function listMemberOptions(workspaceId: string, search = ''): Promise<IUserRef[]> {
  const rows = await prisma.user.findMany({
    where: {
      memberships: { some: { workspaceId } },
      ...(search === '' ? {} : { name: { contains: search, mode: 'insensitive' } }),
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: MEMBER_OPTIONS_LIMIT,
    select: userRefSelect,
  })

  return rows.map((row) => ({ id: row.id, name: row.name }))
}

/**
 * The names behind every user id the page shows — in a visible field's value or its record
 * column — in one query. A filter's ids are resolved only for current members: a typed id would
 * otherwise read back the name of any account at all.
 */
async function resolveReferencedUsers(
  fields: IField[],
  records: readonly IRecord[],
  filters: TRecordFilterValues,
  workspaceId: string,
): Promise<Record<string, IUserRef>> {
  const userFields = fields.filter(isUserReference)
  if (userFields.length === 0) return {}

  const shownIds = new Set(
    userFields.flatMap((field) =>
      records.flatMap((record) => toReferenceIds(readFieldValue(record, field))),
    ),
  )
  const filteredIds = new Set(userFields.flatMap((field) => toReferenceIds(filters[field.key])))
  if (shownIds.size === 0 && filteredIds.size === 0) return {}

  const rows = await prisma.user.findMany({
    where: {
      OR: [
        { id: { in: [...shownIds] } },
        { id: { in: [...filteredIds] }, memberships: { some: { workspaceId } } },
      ],
    },
    select: userRefSelect,
  })

  return Object.fromEntries(rows.map((row) => [row.id, { id: row.id, name: row.name }]))
}

/**
 * A member named anew must belong to the workspace now. One already stored stays though they have
 * left, or the record could not be saved again; `findStoredData` is asked only then.
 */
async function assertMemberReferences(
  fields: IField[],
  data: TRecordData,
  workspaceId: string,
  findStoredData: () => Promise<TRecordData | null> = async () => null,
): Promise<void> {
  const named = fields
    .filter((field) => isUserReference(field) && !isComputedField(field))
    .map((field) => ({ field, ids: toReferenceIds(data[field.key]) }))
    .filter(({ ids }) => ids.length > 0)
  if (named.length === 0) return

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId, userId: { in: named.flatMap(({ ids }) => ids) } },
    select: { userId: true },
  })
  const memberIds = new Set(members.map((member) => member.userId))
  let stored: TRecordData | null | undefined

  for (const { field, ids } of named) {
    for (const id of ids) {
      if (memberIds.has(id)) continue

      stored ??= await findStoredData()
      if (toReferenceIds(stored?.[field.key]).includes(id)) continue

      throw createError({
        statusCode: 400,
        statusMessage: `${field.name}: choose a member of this workspace`,
      })
    }
  }
}

export const MemberService = {
  listMembers,
  getMember,
  changeMemberRole,
  removeMember,
  listMemberOptions,
  resolveReferencedUsers,
  assertMemberReferences,
}
