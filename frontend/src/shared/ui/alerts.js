import Swal from 'sweetalert2'

function getThemeColors() {
  const styles = window.getComputedStyle(document.documentElement)
  const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback
  return {
    background: read('--bg-surface', '#16191d'),
    color: read('--text-primary', '#f7f5f0'),
    confirmButtonColor: read('--brand-primary', '#c9a45c'),
    cancelButtonColor: read('--bg-elevated', '#1e2228'),
    dangerColor: read('--status-danger', '#ef4444'),
    textOnBrand: read('--text-on-brand', '#0f1113'),
    borderColor: read('--border-brand', 'rgba(201, 164, 92, 0.45)'),
  }
}

function getBaseOptions() {
  const colors = getThemeColors()
  return {
    background: colors.background,
    color: colors.color,
    confirmButtonColor: colors.confirmButtonColor,
    cancelButtonColor: colors.cancelButtonColor,
    customClass: {
      popup: 'rounded-2xl border',
      confirmButton: 'touch-target rounded-xl font-semibold px-6',
      cancelButton: 'touch-target rounded-xl font-medium px-6',
    },
    didOpen: (popup) => {
      popup.style.borderColor = colors.borderColor
      const confirmBtn = popup.querySelector('.swal2-confirm')
      if (confirmBtn) {
        confirmBtn.style.color = colors.textOnBrand
      }
      const cancelBtn = popup.querySelector('.swal2-cancel')
      if (cancelBtn) {
        cancelBtn.style.color = colors.color
      }
    },
  }
}

export function showSuccessAlert({ title, text }) {
  return Swal.fire({
    ...getBaseOptions(),
    icon: 'success',
    title,
    text,
    confirmButtonText: 'Entendido',
  })
}

export function showWarningAlert({ title, text }) {
  return Swal.fire({
    ...getBaseOptions(),
    icon: 'warning',
    title,
    text,
    confirmButtonText: 'Revisar',
  })
}

export function showErrorAlert({ title, text }) {
  return Swal.fire({
    ...getBaseOptions(),
    icon: 'error',
    title,
    text,
    confirmButtonText: 'Cerrar',
  })
}

export async function showConfirmAlert({
  title,
  text,
  confirmText = 'Sí, continuar',
  cancelText = 'Cancelar',
  danger = false,
}) {
  const colors = getThemeColors()
  const result = await Swal.fire({
    ...getBaseOptions(),
    icon: 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: danger ? colors.dangerColor : colors.confirmButtonColor,
    reverseButtons: true,
  })
  return result.isConfirmed
}
