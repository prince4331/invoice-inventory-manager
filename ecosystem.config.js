module.exports = {
  apps: [
    {
      name: 'invoice-generator',
      script: 'node_modules/next/dist/bin/next',
      args: 'start',
      // Single instance required — Puppeteer shared browser singleton
      // does not work in cluster mode (each process gets its own browser)
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      // Graceful shutdown for Puppeteer cleanup
      kill_timeout: 10000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        PDF_BASE_URL: 'http://localhost:3000',
      },
    },
  ],
};
