import { reactive } from 'vue'

function resetDialogVisibility() {
  popupState.guestDialogVisible = false
  popupState.markdownDialogVisible = false
  popupState.passwordDialogVisible = false
}

export const popupState = reactive({
  overlayVisible: false,
  guestDialogVisible: false,
  popup: {
    title: '',
    detail: '',
    type: 'info',
    is_question: false,
    use_primary_button: false,
    input: false,
    input_placeholder: '',
    input_value: '',
    yes_button_text: 'Yes',
    no_button_text: 'No',
  },
})

let confirmCallback = null
let cancelCallback = null
let resolvePopup = null

function showPopup({
  title = '',
  detail = '',
  type = 'info',
  is_question = false,
  use_primary_button = false,
  input = false,
  input_placeholder = '',
  input_value = '',
  onConfirm = null,
  onCancel = null,
  yes_button_text = 'Yes',
  no_button_text = 'No',
} = {}) {
  resetDialogVisibility()
  popupState.popup = {
    title,
    detail,
    type,
    is_question,
    use_primary_button,
    input,
    input_placeholder,
    input_value,
    yes_button_text,
    no_button_text,
  }

  confirmCallback = onConfirm
  cancelCallback = onCancel

  popupState.overlayVisible = true
}

export function hidePopup() {
  resetDialogVisibility()
  popupState.overlayVisible = false
  popupState.guestDialogVisible = false

  confirmCallback = null
  cancelCallback = null
  resolvePopup = null
}

export function onConfirm(value) {
  if (confirmCallback) confirmCallback(value)
  if (resolvePopup) resolvePopup(value)
  hidePopup()
}

export function onCancel() {
  if (cancelCallback) cancelCallback()
  if (resolvePopup) resolvePopup(null)
  hidePopup()
}

export function popupConfirm(
  title,
  detail = '',
  { type = 'question', use_primary_button = true } = {},
) {
  resetDialogVisibility()
  return new Promise((resolve) => {
    resolvePopup = (value) => resolve(value !== null)
    showPopup({ title, detail, type, is_question: true, use_primary_button })
  })
}

export function guestPrompt() {
  resetDialogVisibility()
  return new Promise((resolve) => {
    resolvePopup = resolve
    popupState.guestDialogVisible = true
    popupState.overlayVisible = true
  })
}

export function markdownPrompt(title, initialValue = '', options = {}) {
  resetDialogVisibility()
  return new Promise((resolve) => {
    resolvePopup = resolve

    popupState.popup = {
      title,
      input_value: initialValue,
      input_placeholder: options.placeholder ?? 'Enter Markdown content...',
      yes_button_text: options.confirmButton ?? 'Confirm',
      minimumLength: options.minimumLength,
      maximumLength: options.maximumLength,
    }

    popupState.guestDialogVisible = false
    popupState.markdownDialogVisible = true
    popupState.overlayVisible = true
  })
}

export function passwordPrompt(endpoint, body = {}, options = {}) {
  resetDialogVisibility()
  return new Promise((resolve) => {
    resolvePopup = resolve

    popupState.popup = {
      title: options.title ?? 'Confirm your identity',
      yes_button_text: options.confirmButton ?? 'Proceed',
      endpoint,
      body,
    }

    popupState.guestDialogVisible = false
    popupState.markdownDialogVisible = false
    popupState.passwordDialogVisible = true
    popupState.overlayVisible = true
  })
}

export function popupPrompt(title, detail = '', props = {}) {
  props = {
    type: 'question',
    placeholder: '',
    value: '',
    use_primary_button: true,
    yes_button_text: 'Yes',
    no_button_text: 'No',
    ...props,
  }

  resetDialogVisibility()

  return new Promise((resolve) => {
    resolvePopup = resolve
    showPopup({
      title,
      detail,
      type: props.type,
      is_question: true,
      use_primary_button: props.use_primary_button,
      input: true,
      input_placeholder: props.placeholder,
      input_value: props.value,
      yes_button_text: props.yes_button_text,
      no_button_text: props.no_button_text,
    })
  })
}

export function popupAlert(title, detail = '', { type = 'info', use_primary_button = false } = {}) {
  resetDialogVisibility()

  return new Promise((resolve) => {
    resolvePopup = () => resolve()
    showPopup({ title, detail, type, is_question: false, use_primary_button })
  })
}

export const popup = {
  show: showPopup,
  hide: hidePopup,
  alert: popupAlert,
  confirm: popupConfirm,
  prompt: popupPrompt,
  markdown: markdownPrompt,
  password: passwordPrompt,
  guest: guestPrompt,
}
