import { validationError } from "@/lib/api/errors";
import { isPostgresBackend } from "@/lib/db/backend/config";
import {
  listDevTargetCpfs,
  listDevTargetProfiles,
} from "@/lib/dev-panel/list-dev-accounts";
import { maskCpf } from "@/lib/dev-panel/mask-cpf";
import { runR1Robot } from "@/lib/dev-panel/robots/run-r1-robot";
import {
  runDevRobotForCpf,
  runDevRobotGlobal,
} from "@/lib/dev-panel/robots/dispatch-dev-robot";
import type {
  DevRobotRunRequest,
  DevRobotRunResult,
  DevRobotTargetResult,
} from "@/lib/dev-panel/types";

export async function runDevRobots(
  input: DevRobotRunRequest
): Promise<DevRobotRunResult> {
  const mode = input.mode ?? "deep";
  const results: DevRobotTargetResult[] = [];

  if (isPostgresBackend()) {
    const profiles = await listDevTargetProfiles({
      scope: input.scope,
      accountRef: input.accountRef,
    });

    if (profiles.length === 0) {
      throw validationError("Nenhuma conta elegível com credencial do portal.");
    }

    if (input.scope === "global") {
      if (input.robots.r2) {
        results.push(await runDevRobotGlobal("r2"));
      }
      if (input.robots.r3) {
        results.push(await runDevRobotGlobal("r3"));
      }
      if (input.robots.r1) {
        for (const profile of profiles) {
          results.push(await runR1Robot(profile.cpf, mode, profile));
        }
      }
      return { scope: input.scope, results };
    }

    const profile = profiles[0];
    const isUemg = profile.instituicaoId === "uemg-div";

    if (input.robots.r1) {
      results.push(await runR1Robot(profile.cpf, mode, profile));
    }
    if (input.robots.r2) {
      results.push(
        isUemg
          ? {
              cpfMasked: maskCpf(profile.cpf),
              robot: "r2",
              status: "skipped",
              message: "Robô exclusivo do SIGAA (UFCIMG).",
            }
          : await runDevRobotForCpf("r2", profile.cpf, mode)
      );
    }
    if (input.robots.r3) {
      results.push(
        isUemg
          ? {
              cpfMasked: maskCpf(profile.cpf),
              robot: "r3",
              status: "skipped",
              message: "Robô exclusivo do SIGAA (UFCIMG).",
            }
          : await runDevRobotForCpf("r3", profile.cpf, mode)
      );
    }

    return { scope: input.scope, results };
  }

  const cpfs = await listDevTargetCpfs({
    scope: input.scope,
    accountRef: input.accountRef,
  });

  if (cpfs.length === 0) {
    throw validationError("Nenhuma conta elegível com credencial do portal.");
  }

  if (input.scope === "global") {
    if (input.robots.r2) {
      results.push(await runDevRobotGlobal("r2"));
    }
    if (input.robots.r3) {
      results.push(await runDevRobotGlobal("r3"));
    }
    if (input.robots.r1) {
      for (const cpf of cpfs) {
        results.push(await runDevRobotForCpf("r1", cpf, mode));
      }
    }
    return { scope: input.scope, results };
  }

  const cpf = cpfs[0];
  if (input.robots.r1) {
    results.push(await runDevRobotForCpf("r1", cpf, mode));
  }
  if (input.robots.r2) {
    results.push(await runDevRobotForCpf("r2", cpf, mode));
  }
  if (input.robots.r3) {
    results.push(await runDevRobotForCpf("r3", cpf, mode));
  }

  return { scope: input.scope, results };
}
