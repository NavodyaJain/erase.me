import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { Problems } from '../../common/errors.js';
import type { RateLimiter } from '../../common/rate-limit.js';
import type { ExportService } from './export.service.js';

export interface ExportRoutesDeps {
  exporter: ExportService;
  /** Lets a person whose deletion is pending in: "Your data" is the one place that still works for them (F15). */
  requireAccount: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  /** Per person: the file is built from the database on every call. */
  limiter: RateLimiter;
}

export const exportRoutes: FastifyPluginAsync<ExportRoutesDeps> = async (app, { exporter, requireAccount, limiter }) => {
  app.get('/v1/me/export', { preHandler: requireAccount }, async (request, reply) => {
    const a = request.auth;
    if (!a) throw Problems.unauthorized();
    if (!limiter.allow(a.user.id)) throw Problems.tooManyRequests();
    const data = await exporter.build(a.user.id, request.id);
    const day = data.generatedAt.slice(0, 10);
    return reply
      .header('cache-control', 'no-store')
      .header('content-disposition', `attachment; filename="erase-me-data-${day}.json"`)
      .send(data);
  });
};
