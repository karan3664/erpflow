import { Module } from "@nestjs/common";
import { DocumentsController } from "./documents.controller";
import { DocumentsService } from "./documents.service";
import { SubscriptionModule } from "../subscription/subscription.module";
import { StorageModule } from "../storage/storage.module";

@Module({
  imports: [SubscriptionModule, StorageModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}
