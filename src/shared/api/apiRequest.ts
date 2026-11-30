import { z } from 'zod';
import { getParsedApiResponse } from './getParsedApiResponse';

interface ApiRequestOptions<ResponseSchema extends z.ZodType> {
  responseValidationSchema: ResponseSchema;
  fallbackErrorMessage: string;
}

export type ApiRequestParameters<ResponseSchema extends z.ZodType> = [
  fetchInput: RequestInfo | URL,
  fetchInitOptions: RequestInit,
  apiRequestOptions: ApiRequestOptions<ResponseSchema>
];

export type ApiRequestFunction = <ResponseSchema extends z.ZodType>(
  ...apiRequestParameters: ApiRequestParameters<ResponseSchema>
) => Promise<z.output<ResponseSchema>>;

export const apiRequest: ApiRequestFunction = async (fetchInput, fetchInitOptions, apiRequestOptions) => {
  let response: Response;

  try {
    response = await fetch(fetchInput, fetchInitOptions);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new Error('Cannot connect to the server', {
      cause: error,
    });
  }

  return getParsedApiResponse(
    response,
    apiRequestOptions.responseValidationSchema,
    apiRequestOptions.fallbackErrorMessage,
  );
};
