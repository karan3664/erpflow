import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiTags, ApiBearerAuth } from "@nestjs/swagger";
import { StorageService } from "./storage.service";
import { PlatformAuthGuard } from "../../common/guards/auth.guard";

@ApiTags("Storage")
@Controller({ path: "storage", version: "1" })
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  @Get("status")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  status() {
    return this.storage.getStatus();
  }

  @Get("verify")
  @UseGuards(PlatformAuthGuard)
  @ApiBearerAuth()
  verify() {
    return this.storage.verifyConnection();
  }
}
