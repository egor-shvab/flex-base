<template>
  <span v-if="isDetail" class="barcode-cell barcode-cell--detail">
    <span
      ref="symbolRef"
      class="barcode-cell__symbol"
      :role="symbolStatus === 'ready' ? 'img' : undefined"
      :aria-label="symbolStatus === 'ready' ? symbolName : undefined"
    />
    <span class="barcode-cell__value">{{ value }}</span>
  </span>
  <span v-else class="barcode-cell">
    <Icon :name="FIELD_ICON" class="barcode-cell__icon" aria-hidden="true" />
    <span class="barcode-cell__value">{{ value }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { BARCODE_FORMAT_LABELS, readBarcodeFormat } from '#shared/field-types/barcode'
import type { TBarcodeFormat } from '#shared/types/field'
import type { IFieldCellProps } from '~/field-types/types'
import type { TLoadStatus } from '~/types/load-status'

const props = withDefaults(defineProps<IFieldCellProps>(), { layout: 'row' })

const FIELD_ICON = 'material-symbols:qr-code-rounded'

const SYMBOLOGY_BY_FORMAT: Record<TBarcodeFormat, string> = {
  qr: 'qrcode',
  code128: 'code128',
  ean13: 'ean13',
}

const isDetail = computed(() => props.layout === 'detail' && typeof props.value === 'string')

const format = computed(() => readBarcodeFormat(props.field))

const symbolName = computed(() => `${BARCODE_FORMAT_LABELS[format.value]} for ${props.value}`)

const symbolRef = useTemplateRef<HTMLSpanElement>('symbolRef')
const symbolStatus = ref<TLoadStatus>('idle')

/**
 * Drawn in the browser only, and the encoder loaded only here: it is the largest dependency the
 * app has. Its SVG carries no text (`includetext: false`) — only bars and modules — so no value a
 * user typed is ever parsed as markup.
 */
async function drawSymbol() {
  const element = symbolRef.value
  if (!element || typeof props.value !== 'string') return

  symbolStatus.value = 'loading'
  try {
    const { toSVG } = await import('bwip-js/browser')
    const svg = toSVG({
      bcid: SYMBOLOGY_BY_FORMAT[format.value],
      text: props.value,
      scale: 2,
      includetext: false,
    })
    const drawing = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement

    // Drawn at its own size, which the encoder gives only as a viewBox; CSS caps it to the column
    const [, , width = ''] = drawing.getAttribute('viewBox')?.split(' ') ?? []
    drawing.setAttribute('width', width)
    drawing.setAttribute('aria-hidden', 'true')
    element.replaceChildren(document.importNode(drawing, true))
    symbolStatus.value = 'ready'
  } catch {
    element.replaceChildren()
    symbolStatus.value = 'failed'
  }
}

onMounted(drawSymbol)

// After the patch: a value arriving can be what renders the element the symbol is drawn into
watch([format, () => props.value], drawSymbol, { flush: 'post' })
</script>

<style lang="scss" scoped>
.barcode-cell {
  display: inline-flex;
  align-items: center;
  gap: rem(6);
  max-width: 100%;

  &--detail {
    @include stack(8);

    align-items: flex-start;
  }

  &__symbol {
    display: block;
    width: 100%;

    &:empty {
      display: none;
    }

    :deep(svg) {
      display: block;
      max-width: 100%;
      height: auto;
    }
  }

  &__icon {
    flex: none;
    width: rem(16);
    height: rem(16);
    color: var(--color-text-secondary);
  }

  &__value {
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);

    @include truncate;

    .barcode-cell--detail & {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
}
</style>
