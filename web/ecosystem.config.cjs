module.exports = {
  apps: [
    {
      name: 'raceintospace',
      cwd: '/home/liam/game/raceintospace/web/client',
      script: 'npm',
      args: 'run dev',
      env: {
        NODE_ENV: 'development',
      },
    },
    {
      name: 'raceintospace-server',
      cwd: '/home/liam/game/raceintospace/web/server',
      script: 'node',
      args: 'dist/index.js',
      env: {
        NODE_ENV: 'production',
        PORT: '3006',
        HOST: '0.0.0.0',
      },
    },
  ],
};
