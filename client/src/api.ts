export async function readApiResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const body = data as { message?: unknown; error?: unknown } | string | null;
    const message =
      typeof body === 'string'
        ? body
        : body && typeof body.message === 'string'
          ? body.message
          : body && typeof body.error === 'string'
            ? body.error
            : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data as T;
}
