#!/usr/bin/env node
import { Command } from "commander";
import { registerCleanNonPublishedCommand } from "./commands/clean-non-published.js";
import { registerDoctorCommand } from "./commands/doctor.js";
import { registerTrashCommand } from "./commands/trash.js";
import { toUserFacingError } from "../errors/user-facing-errors.js";

const program = new Command();

program
  .name("sunoctl")
  .description("Safety-first bulk actions for an authenticated Suno Chrome session.")
  .version("0.1.0");

registerDoctorCommand(program);
registerCleanNonPublishedCommand(program);
registerTrashCommand(program);

program.exitOverride();

try {
  await program.parseAsync(process.argv);
} catch (error) {
  const userError = toUserFacingError(error);
  console.error(`Error: ${userError.message}`);
  if (userError.hint) {
    console.error(`Hint: ${userError.hint}`);
  }
  process.exitCode = 1;
}
