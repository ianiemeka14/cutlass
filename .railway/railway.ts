// Railway configuration for the licence server (service "cutlass", project
// "beautiful-freedom"). Replaces railway.toml, which Railway stops reading at
// its Config-as-Code cutoff. Railway itself had no build settings of its own
// (builder RAILPACK, no Dockerfile, no health check), so without this a deploy
// after the cutoff would guess how to build the server.
//
//   railway config plan    shows what would change; reads only
//   railway config apply   changes the service's settings on Railway
//
// THE VOLUME IS THE LICENCE DATABASE. Keep `data` declared, mounted at /data,
// and listed in resources. Railway's own migrate generated this file without
// them, and its plan then read `mountPath "/data" -> null`: applying it would
// have detached the volume and started the server on an empty database, with
// every trial and licence apparently gone. Never apply a plan that shows a
// volume change or "destructive" unless that is exactly what you mean.
//
// Variables are unmanaged: this file never reads or writes them. The signing
// key, admin token and API keys stay set on Railway, as before.
import { defineRailway, project, service, volume } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "cutlass";
export default defineRailway(() => {
  // As it already exists: same name, region and size, so nothing moves.
  const data = volume("cutlass-volume", { region: "sfo", sizeMB: 500 });

  const cutlass = service("cutlass", {
    build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "crates/cutlass-license-server/Dockerfile" },
    healthcheck: "/health",
    healthcheckTimeout: 120,
    replicas: { "sfo": 1 },
    volumeMounts: { "/data": data },
  });

  return project("beautiful-freedom", {
    variables: { managed: false },
    resources: [cutlass, data],
  });
});
