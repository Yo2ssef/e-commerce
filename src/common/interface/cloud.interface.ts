import { ObjectCannedACL } from "@aws-sdk/client-s3";
import { FileType } from "../types/index.js";

export interface IUploadAssetOptions {
    Bucket?: string;
    ACL?: ObjectCannedACL;
    file: FileType;
    path: string;
}
export interface IUploadLargeAssetOptions extends IUploadAssetOptions {
    partSize?: number;
}
export interface IUploadAssetsOptions extends Omit<IUploadAssetOptions, "file"> {
    files: FileType[];
}
export interface IGetAssetOptions {
    Bucket?: string;
    Key: string;
}
export interface IDeleteAssetOptions extends IGetAssetOptions { }
export interface IDeleteAssetsOptions extends Omit<IGetAssetOptions, "Key"> {
    Keys: string[];
}
export interface IListFilesDirOptions {
    Bucket?: string;
    prefix: string;
}
export interface IDeleteFilesDirOptions extends IListFilesDirOptions { }
export interface ICreateUploadPreSignedAssetLinkOptions {
    Bucket?: string;
    ContentType: string;
    path: string;
    originalname: string;
    expiresIn?: number;
}
export interface ICreateUploadPreSignedAssetLinkResponse {
    url: string;
    Key: string;
}