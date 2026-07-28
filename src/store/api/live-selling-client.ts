import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { Env } from '@/lib/env';

/**
 * Client for the Apptile live-selling gateway (`live-selling.apptile.io`), which fronts
 * both the live-selling and live-feeds services. Separate from `baseApi` — that one points
 * at our own API and carries the customer's bearer token, which this host must never see.
 *
 * Auth is the company id alone: the engine's Lively datasource sends exactly these two
 * headers and no token. `X-Request-Source` marks the traffic as first-party app.
 */
export const liveSellingBaseQuery = fetchBaseQuery({
  baseUrl: Env.liveSelling.apiUrl,
  prepareHeaders: (headers) => {
    headers.set('x-company-id', Env.liveSelling.companyId);
    headers.set('X-Request-Source', 'APPTILE');
    return headers;
  },
});

/**
 * The widget id is a path segment on the shoppable-feeds endpoint, but the service resolves
 * the company from the header and never reads it. The engine threads through a `widget_uuid`
 * it stores at integration-setup time; we have no such value and do not need one.
 */
export const SHOPPABLE_FEED_WIDGET_PLACEHOLDER = 'app';
