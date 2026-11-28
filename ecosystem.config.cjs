module.exports = {
  apps: [
    {
      name: "fanding",
      script: "server.js",
      cwd: "/home/ubuntu/fanding",
      node_args: "--env-file=.env",
      env: {
        PORT: "3456",
        NODE_ENV: "production",
        HOSTNAME: "127.0.0.1",
      },
    },
  ],
};
