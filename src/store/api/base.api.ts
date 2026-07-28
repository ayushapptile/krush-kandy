import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { Env } from '@/lib/env';
import { AuthTokenKey, SecureStorage } from '@/lib/secure-storage';

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: Env.apiUrl,
    prepareHeaders: async (headers) => {
      const token = await SecureStorage.get(AuthTokenKey);
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [],
  endpoints: () => ({}),
});
