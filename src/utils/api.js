import { popupAlert } from './popup'

export async function submitAPI(
  endpoint,
  method = 'GET',
  credentials = 'omit',
  body = null,
  silent = false,
) {
  try {
    const isFormData = body instanceof FormData

    const response = await fetch(`https://api.maltion.com/${endpoint}`, {
      method,
      credentials,
      ...(method.toUpperCase() !== 'GET' && {
        body: isFormData ? body : JSON.stringify(body),
        ...(!isFormData && {
          headers: {
            'Content-Type': 'application/json',
          },
        }),
      }),
    })

    if (!response.ok && !silent) {
      const data = await response.json().catch(() => ({}))
      const message = data?.detail ?? 'An unknown error has occurred.'
      popupAlert('Error', message, { type: 'error' })
    }

    return response
  } catch (err) {
    popupAlert('Error', 'An error has occurred.', { type: 'error' })
    throw err
  }
}
