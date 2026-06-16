import { Module } from "@nestjs/common";
import { LaunchController } from "./launch.controller";

@Module({
  controllers: [LaunchController],
})
export class LaunchModule {}
