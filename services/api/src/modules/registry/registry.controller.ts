import type { FastifyPluginAsync } from 'fastify';
import { describeMethodology, methodologyOn } from './methodology.js';

/** The public registry (PRD F9, F9b). No session: everything here is counts and published rules, never a person or a request. */
export const registryRoutes: FastifyPluginAsync<{ now: () => Date }> = async (app, { now }) => {
  app.get('/v1/registry/methodology', async (_request, reply) =>
    reply.header('cache-control', 'public, max-age=300').send(describeMethodology(methodologyOn(now()))),
  );
};
