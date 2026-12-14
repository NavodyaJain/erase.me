import type { FastifyPluginAsync } from 'fastify';
import { Problems } from '../../common/errors.js';
import { LeaderboardQuery, RegistryCompanyParams } from '../../contract/schemas.js';
import { describeMethodology, methodologyOn } from './methodology.js';
import type { RegistryService } from './registry.service.js';

const PUBLIC_CACHE = 'public, max-age=300';

/** The public registry (PRD F9, F9b). No session: everything here is counts and published rules, never a person or a request. */
export const registryRoutes: FastifyPluginAsync<{ now: () => Date; registry: RegistryService }> = async (app, { now, registry }) => {
  app.get('/v1/registry/methodology', async (_request, reply) =>
    reply.header('cache-control', PUBLIC_CACHE).send(describeMethodology(methodologyOn(now()))),
  );

  app.get('/v1/registry/leaderboard', async (request, reply) => {
    const { sort } = LeaderboardQuery.parse(request.query);
    return reply.header('cache-control', PUBLIC_CACHE).send(await registry.leaderboard(sort));
  });

  app.get('/v1/registry/companies/:slug', async (request, reply) => {
    const { slug } = RegistryCompanyParams.parse(request.params);
    const record = await registry.company(slug);
    if (!record) throw Problems.notFound('The registry has no company with this name.');
    return reply.header('cache-control', PUBLIC_CACHE).send(record);
  });
};
