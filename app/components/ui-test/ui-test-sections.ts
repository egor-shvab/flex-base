export interface IUiTestSection {
  path: string
  label: string
  components: string[]
}

export const UI_TEST_SECTIONS: IUiTestSection[] = [
  { path: '/ui-test/buttons', label: 'Buttons', components: ['BaseButton'] },
  {
    path: '/ui-test/inputs',
    label: 'Inputs',
    components: [
      'BaseInput',
      'BaseTextarea',
      'BaseCheckbox',
      'BaseRange',
      'BaseRating',
      'BaseFileDrop',
      'BaseSegmented',
      'BaseReorderList',
      'BaseFieldMessage',
      'BaseColorPicker',
    ],
  },
  { path: '/ui-test/select', label: 'Select', components: ['BaseSelect'] },
  {
    path: '/ui-test/display',
    label: 'Display',
    components: [
      'BaseBadge',
      'BaseLinkedRecord',
      'BaseValueLink',
      'BaseAvatar',
      'BaseIdentity',
      'BaseDot',
      'BaseCount',
      'BaseSkeleton',
      'BaseErrorBanner',
      'BaseEmptyState',
    ],
  },
  {
    path: '/ui-test/layout',
    label: 'Layout',
    components: [
      'BasePageHead',
      'BaseSectionHead',
      'BaseCard',
      'BaseList',
      'BaseListRow',
      'BaseDetailList',
      'BaseDetailRow',
      'BaseActionRow',
      'BaseCenteredPanel',
    ],
  },
  {
    path: '/ui-test/navigation',
    label: 'Navigation',
    components: [
      'BaseBreadcrumbs',
      'BasePagination',
      'BaseTabStrip',
      'BaseMonthGrid',
      'BaseNavItem',
      'BaseMenu',
      'BaseMenuItem',
      'BaseMenuSeparator',
    ],
  },
  {
    path: '/ui-test/overlays',
    label: 'Overlays',
    components: ['BaseModal', 'ConfirmModal', 'BasePopoverPanel'],
  },
]
