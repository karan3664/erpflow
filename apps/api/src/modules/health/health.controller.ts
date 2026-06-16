import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { HealthService } from "./health.service";

@ApiTags("Health")
@Controller({ path: "health", version: "1" })
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOperation({ summary: "Health check" })
  check() {
    return this.health.live();
  }

  @Get("live")
  @ApiOperation({ summary: "Liveness probe" })
  live() {
    return this.health.live();
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe (DB + Redis)" })
  async ready() {
    const result = await this.health.ready();
    if (result.status !== "ready") {
      throw new ServiceUnavailableException(result);
    }
    return result;
  }
}
