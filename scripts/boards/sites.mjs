// Which board becomes which page. `app` is the user app (apps/web); its entry is the path there.
export const SITES = { landing: { port: 3001 }, product: { port: 3002 }, support: { port: 3003 } };

export const PAGES = {
  Main: ['landing', 'index.html'],
  ProductHome: ['product', 'index.html'],
  ProductRoadmap: ['product', 'roadmap.html'],
  ProductResearch: ['product', 'research.html'],
  ProductCaseStudy: ['product', 'case-study.html'],
  ProductLog: ['product', 'log.html'],
  SupportHome: ['support', 'index.html'],
  SupportArticle: ['support', 'article.html'],
  SupportBlog: ['support', 'guides.html'],
  SupportNewTicket: ['support', 'new-ticket.html'],
  SupportMyTickets: ['support', 'tickets.html'],
  Connect: ['app', '/connect'],
  Home: ['app', '/overview'],
  Registry: ['app', '/registry'],
  DesktopRegistry: ['app', '/registry'],
};
