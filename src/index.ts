import 'dotenv/config';
import app from './main';
import routes from './routes/index';
import { serve } from '@hono/node-server';

// mount API routes (routes also mounted in main but ensure here)
app.route('/api', routes);

serve(
  {
    fetch: app.fetch,
    port: Number(process.env.PORT) || 8000,
  },
  (info) => {
    console.log(`Server running at http://localhost:${info.port}`);
  }
);
