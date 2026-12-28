mkdir -p public\js

cat > package.json <<'E0F'
{
  "name": "home-budget",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": { "start": "node server.js" },
  "dependencies": { "express": "^5.1.0
}
E0F
