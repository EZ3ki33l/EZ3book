/* eslint-disable security/detect-non-literal-fs-filename -- chemins construits depuis un dossier temporaire de test */
import { execFile, spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

const run = promisify(execFile);
let work: string;
let env: NodeJS.ProcessEnv;

// `docker compose` avec des secrets factices, des dossiers temporaires et le vrai compose.yaml.
const compose = (...args: string[]) =>
  run("docker", ["compose", "-f", "infra/compose.yaml", ...args], {
    env,
    maxBuffer: 64 * 1024 * 1024,
  });
// Échec attendu : renvoie le code de sortie au lieu de lever.
const failing = async (...args: string[]) => {
  try {
    await compose(...args);
    return 0;
  } catch (error) {
    return (error as { code: number }).code;
  }
};
const runIn = (service: string, ...cmd: string[]) =>
  compose(
    "run",
    "--rm",
    "--no-deps",
    "-T",
    "--entrypoint",
    cmd[0],
    service,
    ...cmd.slice(1),
  );

beforeAll(async () => {
  work = mkdtempSync(join(tmpdir(), "vitrine-infra-"));
  for (const dir of ["env", "data"]) mkdirSync(join(work, dir));
  writeFileSync(
    join(work, "env/builder.env"),
    [
      "DISCORD_BOT_TOKEN=SECRET-BOT-TOKEN",
      "DISCORD_CHANNEL_ID=1",
      "DISCORD_OWNER_ID=2",
      "GITHUB_LOGIN=octo",
      "SITE_ORIGIN=https://ez3ki33l.ovh",
    ].join("\n"),
  );
  writeFileSync(
    join(work, "env/contact.env"),
    [
      "DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1/SECRET-WEBHOOK-TOKEN",
      "ALLOWED_ORIGIN=https://ez3ki33l.ovh",
    ].join("\n"),
  );
  // Map CSP vide : ce que le builder écrit en production.
  writeFileSync(
    join(work, "data/csp-map.conf"),
    'map $csp_page $csp_scripts { default ""; }\n',
  );
  env = {
    ...process.env,
    VITRINE_ENV_DIR: join(work, "env"),
    VITRINE_DATA_DIR: join(work, "data"),
  };
  // Poste dont le réseau Docker par défaut n'a pas de DNS sortant : DOCKER_BUILD_NETWORK=host.
  const network = process.env.DOCKER_BUILD_NETWORK;
  if (network)
    for (const [tag, file] of [
      ["vitrine-contact:local", "services/contact/Dockerfile"],
      ["vitrine-builder:local", "infra/docker/builder.Dockerfile"],
    ])
      await run(
        "docker",
        ["build", "--network", network, "-f", file, "-t", tag, "."],
        {
          maxBuffer: 64 * 1024 * 1024,
        },
      );
  else await compose("build", "contact", "builder");
});
afterAll(async () => {
  // Retire les réseaux créés par `compose run`.
  await compose("down", "--remove-orphans").catch(() => undefined);
  rmSync(work, { recursive: true, force: true });
});

describe("compose.yaml", () => {
  test("`docker compose config` valide ; nginx n'a ni secret ni environnement, les trois services sont durcis", async () => {
    const { stdout } = await compose(
      "--profile",
      "build",
      "config",
      "--format",
      "json",
    );
    const { services } = JSON.parse(stdout) as {
      services: Record<string, Record<string, unknown>>;
    };
    expect(services.nginx.env_file).toBeUndefined();
    expect(services.nginx.environment).toBeUndefined();
    for (const name of ["nginx", "contact", "builder"]) {
      expect(services[name].cap_drop, name).toEqual(["ALL"]);
      expect(services[name].security_opt, name).toContain(
        "no-new-privileges:true",
      );
    }
    expect(services.nginx.read_only).toBe(true);
    expect(services.contact.read_only).toBe(true);
    // Seul le builder porte le jeton du bot ; seul contact porte le webhook.
    expect(JSON.stringify(services.contact)).not.toContain("SECRET-BOT-TOKEN");
    expect(JSON.stringify(services.builder)).not.toContain(
      "SECRET-WEBHOOK-TOKEN",
    );
  });

  test("nginx lit le site en lecture seule", async () => {
    const { stdout } = await compose("config", "--format", "json");
    const nginx = JSON.parse(stdout).services.nginx as {
      volumes: { target: string; read_only?: boolean }[];
    };
    expect(
      nginx.volumes.find((v) => v.target === "/srv/vitrine")?.read_only,
    ).toBe(true);
  });

  test("nginx n'est publié que sur loopback : le proxy de l'hôte est le seul point d'entrée", async () => {
    const { stdout } = await compose("config", "--format", "json");
    const { ports } = JSON.parse(stdout).services.nginx as {
      ports: { host_ip: string; target: number }[];
    };
    expect(ports).toHaveLength(1);
    expect(ports[0].host_ip).toBe("127.0.0.1");
    expect(ports[0].target).toBe(80);
  });

  test("le service contact n'est joignable que par le réseau interne", async () => {
    const { stdout } = await compose("config", "--format", "json");
    const { networks } = JSON.parse(stdout) as {
      networks: Record<string, { internal?: boolean }>;
    };
    expect(networks.backend.internal).toBe(true);
    // Aucun port publié par contact.
    expect(JSON.parse(stdout).services.contact.ports).toBeUndefined();
  });
});

describe("conteneurs", () => {
  test("l'image contact tourne en utilisateur non root", async () => {
    expect((await runIn("contact", "id", "-u")).stdout.trim()).not.toBe("0");
  });

  test("l'écriture dans le système de fichiers de contact échoue", async () => {
    expect(
      await failing(
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "--entrypoint",
        "sh",
        "contact",
        "-c",
        "touch /app/x",
      ),
    ).not.toBe(0);
    expect(
      await failing(
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "--entrypoint",
        "sh",
        "contact",
        "-c",
        "touch /tmp/x",
      ),
    ).not.toBe(0);
  });

  test("le service contact démarre dans l'image réduite et refuse un GET (405)", async () => {
    const { stdout } = await runIn(
      "contact",
      "sh",
      "-c",
      `node services/contact/server.ts >/dev/null & sleep 2; node -e 'fetch("http://127.0.0.1:8080").then(r=>console.log(r.status))'`,
    );
    expect(stdout.trim()).toBe("405");
  });

  test("le conteneur nginx n'a aucune variable contenant TOKEN ou WEBHOOK", async () => {
    const { stdout } = await runIn("nginx", "env");
    expect(stdout).not.toMatch(/TOKEN|WEBHOOK/i);
  });

  test("la configuration nginx passe `nginx -t` avec les montages de compose.yaml", async () => {
    const { stderr } = await runIn("nginx", "nginx", "-t");
    expect(stderr).toContain("test is successful");
  });

  test("le conteneur builder ne s'exécute pas en root", async () => {
    expect((await runIn("builder", "id", "-u")).stdout.trim()).not.toBe("0");
  });

  test("le builder sait construire le site (next build sur le contenu de repli)", async () => {
    const { stdout } = await runIn(
      "builder",
      "sh",
      "-c",
      "node node_modules/next/dist/bin/next build >/dev/null 2>&1 && test -f out/fr/index.html && echo built",
    );
    expect(stdout.trim()).toBe("built");
  });

  test("l'image du builder ne contient aucun fichier .env", async () => {
    const { stdout } = await runIn(
      "builder",
      "sh",
      "-c",
      "ls -a /app | grep -c '^.env' || true",
    );
    expect(stdout.trim()).toBe("0");
  });
});

describe("systemd", () => {
  const verify = spawnSync("systemd-analyze", ["--version"]);
  test.skipIf(verify.error !== undefined)(
    "le service et le minuteur sont valides",
    () => {
      const out = spawnSync(
        "systemd-analyze",
        [
          "verify",
          "infra/systemd/vitrine-build.service",
          "infra/systemd/vitrine-build.timer",
        ],
        { encoding: "utf-8" },
      );
      // Seules nos unités comptent (l'hôte a ses propres avertissements) ; WorkingDirectory est absent hors du serveur.
      const problems = `${out.stdout}${out.stderr}`
        .split("\n")
        .filter(
          (l) =>
            l.includes("vitrine-build") &&
            !/WorkingDirectory|\/srv\/docker\/ez3book/.test(l),
        );
      expect(problems).toEqual([]);
    },
  );
});
