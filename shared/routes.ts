import { z } from 'zod';
import { insertSessionSchema, updateSessionSchema, insertLikeSchema, restaurants, sessions } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  sessions: {
    create: {
      method: 'POST' as const,
      path: '/api/sessions',
      input: insertSessionSchema,
      responses: {
        201: z.custom<typeof sessions.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/sessions/:sessionId',
      input: updateSessionSchema,
      responses: {
        200: z.custom<typeof sessions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/sessions/:sessionId',
      responses: {
        200: z.custom<typeof sessions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    }
  },
  restaurants: {
    list: {
      method: 'GET' as const,
      path: '/api/restaurants',
      input: z.object({
        sessionId: z.string(),
      }),
      responses: {
        200: z.array(z.custom<typeof restaurants.$inferSelect>()),
      },
    },
    swipe: {
      method: 'POST' as const,
      path: '/api/likes',
      input: insertLikeSchema,
      responses: {
        201: z.custom<typeof insertLikeSchema>(),
      },
    },
  },
  cuisines: {
    list: {
      method: 'GET' as const,
      path: '/api/cuisines',
      responses: {
        200: z.array(z.string()),
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
