import { execFileSync } from "node:child_process";

// Conteneur nginx de test monté sur out/ (Docker requis), arrêté en fin de série.
export default function globalSetup() {
  execFileSync("bash", ["scripts/nginx-test.sh", "up"], { stdio: "inherit" });
  return () =>
    execFileSync("bash", ["scripts/nginx-test.sh", "down"], {
      stdio: "inherit",
    });
}
