import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import { Problems } from '../../common/errors.js';
import { CompanyParams } from '../../contract/schemas.js';
import type { CompaniesService } from './companies.service.js';

export interface CompaniesRoutesDeps {
  companies: CompaniesService;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
}

export const companiesRoutes: FastifyPluginAsync<CompaniesRoutesDeps> = async (app, { companies, requireUser }) => {
  const userId = (request: FastifyRequest): string => {
    if (!request.auth) throw Problems.unauthorized();
    return request.auth.user.id; // from the session, never from the request
  };

  app.get('/v1/companies', { preHandler: requireUser }, async (request) => {
    const id = userId(request);
    const [shown, excluded] = await Promise.all([companies.list(id), companies.listExcluded(id)]);
    return { companies: shown, excluded };
  });

  // "Not mine" and its undo, idempotent like "keep".
  app.put('/v1/companies/:id/not-mine', { preHandler: requireUser }, async (request) => {
    const { id } = CompanyParams.parse(request.params);
    return { company: await companies.setNotMine(userId(request), id, request.id) };
  });

  app.delete('/v1/companies/:id/not-mine', { preHandler: requireUser }, async (request) => {
    const { id } = CompanyParams.parse(request.params);
    return { company: await companies.undoNotMine(userId(request), id, request.id) };
  });

  // PUT and DELETE are idempotent: setting a kept company again, or clearing one that is not kept, changes nothing.
  app.put('/v1/companies/:id/keep', { preHandler: requireUser }, async (request) => {
    const { id } = CompanyParams.parse(request.params);
    return { company: await companies.setKeep(userId(request), id, true, request.id) };
  });

  app.delete('/v1/companies/:id/keep', { preHandler: requireUser }, async (request) => {
    const { id } = CompanyParams.parse(request.params);
    return { company: await companies.setKeep(userId(request), id, false, request.id) };
  });
};
