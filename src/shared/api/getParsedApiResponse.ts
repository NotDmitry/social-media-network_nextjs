import { z } from 'zod';
import { BackendResponseError } from './backendResponseError';

export async function getParsedApiResponse<ResponseSchema extends z.ZodType>(
  response: Response,
  responseValidationSchema: ResponseSchema,
  fallbackErrorMessage: string
): Promise<z.output<ResponseSchema>> {
  if (!response.ok) {
    throw await BackendResponseError.parse(response, fallbackErrorMessage);
  }

  let responseBody: unknown;

  if (response.status === 204) {
    responseBody = undefined;
  } else {
    try {
      responseBody = await response.json();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }

      throw new Error('Unable to parse the response body', {
        cause: error,
      });
    }
  }

  const parsedResponseBody = responseValidationSchema.safeParse(responseBody);

  if (!parsedResponseBody.success) {
    throw new Error('Response body is malformed', {
      cause: parsedResponseBody.error,
    });
  }

  return parsedResponseBody.data;
}
