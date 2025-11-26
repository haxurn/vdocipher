import { Hono } from 'hono';
import routes from './routes/index';
import { requestLogger } from './middleware/logger';

const app = new Hono();

// Global request/response logger
app.use('*', requestLogger());

app.get('/', (c) => {
  return c.text('Hello, Hono!');
});

// Mount API routes under /api
app.route('/api', routes);

export default app;
