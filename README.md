# Map App — Single-file Download (Client + Server + Docker)

This archive contains a minimal, runnable scaffold for the Map Application (React client + ASP.NET Core server + MongoDB).
It is packaged as a multi-project repository. You can run it locally or with Docker Compose.

## Structure
- client/  — React app (uses react-leaflet)
- server/  — ASP.NET Core Web API (.NET 7) with MongoDB models
- docker-compose.yml — services: mongo, server, client
- README.md — this file

## Quick run (Docker Compose)
Requirements: Docker & Docker Compose installed on your machine.

1. Extract the project and `cd` into it.
2. Build & run:

```bash
docker compose up --build
```

- MongoDB will run on port 27017
- ASP.NET server will run on port 5000
- React client will run on port 3000

Open http://localhost:3000

## Quick run (locally, without Docker)
### Server
- Install .NET 7 SDK
- `cd server`
- `dotnet restore`
- `dotnet run`

### Client
- Node.js 18+
- `cd client`
- `npm install`
- `npm start`

## Notes
- This is a minimal interview-style scaffold. In Docker the client uses the server URL `http://server:5000/api` via the compose network. When running locally, the client expects the server at http://localhost:5000/api (see client/src/services/api.js).
- The server stores geometry as GeoJSON. Ensure coordinate order when using the map (Leaflet uses [lat, lng] while GeoJSON expects [lng, lat]).
