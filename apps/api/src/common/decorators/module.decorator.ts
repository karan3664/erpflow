import { SetMetadata } from "@nestjs/common";

export const MODULE_KEY = "module";
export const RequireModule = (code: string) => SetMetadata(MODULE_KEY, code);
