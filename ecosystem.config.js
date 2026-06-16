/**
 * PM2 ecosystem — hybrid fallback when not using full Docker stack
 * Usage: pm2 start ecosystem.config.js
 */
module.exports = {
  apps: [
    {
      name: "erpflow-api",
      cwd: "./apps/api",
      script: "dist/main.js",
      instances: 1,
      exec_mode: "fork",
      env_production: {
        NODE_ENV: "production",
        PORT: 4000,
      },
      max_memory_restart: "512M",
      error_file: "/var/log/erpflow/api-error.log",
      out_file: "/var/log/erpflow/api-out.log",
    },
    {
      name: "erpflow-web",
      cwd: "./apps/web",
      script: "node_modules/next/dist/bin/next",
      args: "start --port 3000",
      instances: 1,
      env_production: { NODE_ENV: "production" },
      max_memory_restart: "512M",
    },
    {
      name: "erpflow-admin",
      cwd: "./apps/admin",
      script: "node_modules/next/dist/bin/next",
      args: "start --port 3001",
      instances: 1,
      env_production: { NODE_ENV: "production" },
      max_memory_restart: "256M",
    },
    {
      name: "erpflow-worker",
      cwd: "./apps/worker",
      script: "dist/index.js",
      instances: 1,
      env_production: { NODE_ENV: "production" },
      max_memory_restart: "128M",
    },
  ],
};
