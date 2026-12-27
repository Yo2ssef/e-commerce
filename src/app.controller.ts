import { Controller, Get, Header, Param, Query, StreamableFile } from "@nestjs/common";
import { AppService } from "./app.service.js";
import { AssetParamsDTO, AssetQueryDTO } from "./common/dto/index.js";
import { Lang } from "./common/decorator/lang.decorator.js";
import { LanguageEnum } from "./common/enum/security.enum.js";

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService
  ) { }

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("uploads/*path")
  @Header("Cross-Origin-Resource-Policy", "cross-origin")
  async getAssets(
    @Param() params: AssetParamsDTO,
    @Query() query: AssetQueryDTO,
    @Lang() lang: LanguageEnum
  ): Promise<StreamableFile> {
    const { path } = params
    console.log(path);
    
    const {
      body,
      contentType,
      contentLength,
    } = await this.appService.getAsset(path.join("/"), lang)

    const fileName = query.fileName?.trim() || path.at(-1) || "download"

    return new StreamableFile(body,
      {
        type: contentType,
        ...(contentLength !== undefined && { length: contentLength, }),
        ...(query.download && { disposition: this.getContentDisposition(fileName), }),
      }
    )
  }

  private getContentDisposition(fileName: string): string {
    const safeName = fileName
      .replace(/[\\/]/g, "_")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim() || "download"

    const fallback = safeName
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/["\\]/g, "_")

    const encoded = encodeURIComponent(safeName).replace(
      /[!'()*]/g,
      char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
    )
    return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
  }
}