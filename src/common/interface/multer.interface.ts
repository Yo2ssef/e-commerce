import type multer from "multer";
import { StorageApproachEnum } from "../enum/index.js";
import { FileType } from "../types/index.js";

export interface IUploadConfigOptions {
  maxFileSize?: number;
  storageApproach?: StorageApproachEnum;
}
export interface IProcessFileOptions {
  file: FileType;
  validation: string[];
  isRequired?: boolean;
}
export interface IProcessFilesOptions extends Omit<IProcessFileOptions, "file"> {
  files: FileType[];
}
export interface IProcessFieldsOptions {
  customPath?: string;
  fields: Record<string, FileType[]>;
  validation: string[];
  isRequired?: boolean;
}
export interface IFileUploadResponse {
  storage: multer.StorageEngine;
  limits: {
    fileSize: number;
  };
}