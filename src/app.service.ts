import { Injectable, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import { NoSuchKey } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { CloudService } from "./common/service/index.js";
import { AssetResponse } from "./common/entities/index.js";
import { LanguageEnum } from "./common/enum/index.js";

@Injectable()
export class AppService {
  constructor(
    private readonly cloudService: CloudService,
  ) { }
  getHello(): string {
    return 'Hello World!';
  }

  async getAsset(Key: string, lang?: LanguageEnum): Promise<AssetResponse> {
    let result;

    try {
      result = await this.cloudService.getAsset({ Key });
    } catch (error) {
      if (error instanceof NoSuchKey) {
        throw new NotFoundException(
          lang === LanguageEnum.EN ?
            "File not found." :
            "الملف غير موجود."
        );
      }
      throw error;
    }

    const { Body, ContentType, ContentLength, } = result;

    if (!(Body instanceof Readable)) {
      throw new InternalServerErrorException(lang === LanguageEnum.EN ?
        "Invalid S3 file stream." :
        "تيار ملف S3 غير صالح."
      );
    }

    return {
      body: Body,
      contentType: ContentType ?? "application/octet-stream",
      contentLength: ContentLength,
    };
  }
}