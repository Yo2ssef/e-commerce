import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Progress, Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { BadRequestException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ICreateUploadPreSignedAssetLinkOptions, ICreateUploadPreSignedAssetLinkResponse, IDeleteAssetOptions, IDeleteAssetsOptions, IDeleteFilesDirOptions, IGetAssetOptions, IListFilesDirOptions, IUploadAssetOptions, IUploadAssetsOptions, IUploadLargeAssetOptions } from "../interface/index.js";

@Injectable()
export class CloudService {
    private readonly REGION: string;
    private readonly AWS_S3_ACCESS_KEY_ID: string;
    private readonly AWS_S3_ACCESS_KEY_SECRET: string;
    private readonly BUCKET_NAME: string;
    private readonly APP_NAME: string;
    private readonly AWS_S3_PRE_SIGNED_URL_EXPIRES_IN: number;
    constructor(
        private readonly configService: ConfigService,
        private readonly client: S3Client
    ) {
        this.REGION = this.configService.getOrThrow<string>("REGION")
        this.AWS_S3_ACCESS_KEY_ID = this.configService.getOrThrow<string>("AWS_S3_ACCESS_KEY_ID")
        this.AWS_S3_ACCESS_KEY_SECRET = this.configService.getOrThrow<string>("AWS_S3_ACCESS_KEY_SECRET")
        this.BUCKET_NAME = this.configService.getOrThrow<string>("BUCKET_NAME")
        this.APP_NAME = this.configService.getOrThrow<string>("APP_NAME")
        this.AWS_S3_PRE_SIGNED_URL_EXPIRES_IN = parseInt(this.configService.getOrThrow<string>("AWS_S3_PRE_SIGNED_URL_EXPIRES_IN"), 10)
        this.client = new S3Client({
            region: this.REGION,
            credentials: {
                accessKeyId: this.AWS_S3_ACCESS_KEY_ID,
                secretAccessKey: this.AWS_S3_ACCESS_KEY_SECRET,
            }
        });
    }

    async uploadAsset({
        Bucket = this.BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = "Public"
    }: IUploadAssetOptions): Promise<string> {

        const command = new PutObjectCommand({
            Bucket,
            Key: `${this.APP_NAME}/${path}/${randomUUID()}_${file.originalname.toLocaleLowerCase()}`,
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype,
        })

        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset.");
        }

        await this.client.send(command)
        return command.input.Key
    }

    async uploadLargeAsset({
        Bucket = this.BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        path = "Public",
        partSize = 5
    }: IUploadLargeAssetOptions): Promise<CompleteMultipartUploadCommandOutput> {

        const upload = new Upload({
            client: this.client,
            params: {
                Bucket,
                Key: `${this.APP_NAME}/${path}/${randomUUID()}_${file.originalname}`,
                ACL,
                Body: file.buffer,
            },
            partSize: Math.max(partSize * 1024 * 1024, 5 * 1024 * 1024)
        })

        upload.on("httpUploadProgress", (progress: Progress) => {
            console.log(`Upload is ${Math.round((progress.loaded as number) / (progress.total as number) * 100)}%`);
        })

        return await upload.done()
    }

    async uploadAssets({
        Bucket = this.BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        path = "Public"
    }: IUploadAssetsOptions): Promise<string[]> {

        const urls = await Promise.all(
            files.map((file) => this.uploadAsset({ Bucket, ACL, file, path }))
        )

        return urls.map((file) => { return file }) as string[]
    }

    async getAsset({
        Bucket = this.BUCKET_NAME,
        Key
    }: IGetAssetOptions) {

        const command = new GetObjectCommand({
            Bucket,
            Key,
        })

        return await this.client.send(command)
    }

    async deleteAsset({
        Bucket = this.BUCKET_NAME,
        Key
    }: IDeleteAssetOptions): Promise<DeleteObjectCommandOutput> {

        const command = new DeleteObjectCommand({
            Bucket,
            Key,
        })

        return await this.client.send(command)
    }

    async deleteAssets({
        Bucket = this.BUCKET_NAME,
        Keys
    }: IDeleteAssetsOptions): Promise<DeleteObjectsCommandOutput> {

        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map((key) => { return { Key: key } })
            }
        })

        return await this.client.send(command)
    }

    async listFilesDir({
        Bucket = this.BUCKET_NAME,
        prefix
    }: IListFilesDirOptions): Promise<ListObjectsV2CommandOutput> {

        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${this.APP_NAME}/${prefix}`
        })

        return await this.client.send(command)
    }

    async deleteFilesDir({
        Bucket = this.BUCKET_NAME,
        prefix
    }: IDeleteFilesDirOptions): Promise<DeleteObjectsCommandOutput> {

        const { Contents } = await this.listFilesDir({ Bucket, prefix })

        const Keys = Contents?.map(content => content.Key) as string[]

        return await this.deleteAssets({ Bucket, Keys })
    }

    async createUploadPreSignedAssetLink({
        Bucket = this.BUCKET_NAME,
        ContentType,
        path = "Public",
        originalname,
        expiresIn = this.AWS_S3_PRE_SIGNED_URL_EXPIRES_IN,
    }: ICreateUploadPreSignedAssetLinkOptions):
        Promise<ICreateUploadPreSignedAssetLinkResponse> {

        const command = new PutObjectCommand({
            Bucket,
            Key: `${this.APP_NAME}/${path}/${randomUUID()}_${originalname}`,
            ContentType,
        })

        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset");
        }

        const url = await getSignedUrl(this.client, command, { expiresIn })

        return { url, Key: command.input.Key }
    }
}

// export class CloudService {
//     private readonly client = cloudinary;
//     constructor() {
//         this.client.config({
//             cloud_name: CLOUD_NAME,
//             api_key: API_KEY,
//             api_secret: API_SECRET
//         });
//     }
//     async uploadAsset({ file, nameFolder = "users" }: { file: FileType; nameFolder?: string }) {
//         try {
//             return await this.client.uploader.upload(file.path, {
//                 folder: `${this.APP_NAME}/${nameFolder}`
//             })
//         } finally {
//             await unlink(file.path).catch(() => { })
//         }
//     }

//     async uploadAssets({ files, nameFolder = "users" }: { files: FileType[]; nameFolder?: string }) {
//         return Promise.all(
//             files.map(file => this.uploadAsset({ file, nameFolder }))
//         )
//     }

//     async deleteAsset(idImage: string) {
//         return await this.client.uploader.destroy(idImage)
//     }

//     async deleteAssets(images: IImage[]) {
//         return await this.client.api.delete_resources(images.map(image => image.idImage))
//     }

//     async uploadImage({ file, nameFolder = "users" }: { file: FileType; nameFolder?: string; }) {
//         const uploadedFile = await this.uploadAsset({
//             file,
//             nameFolder
//         });
//         return {
//             idImage: uploadedFile.public_id,
//             urlImage: uploadedFile.secure_url
//         };
//     }

//     async uploadImages({ files, nameFolder = "users" }: { files: FileType[]; nameFolder?: string; }) {
//         return Promise.all(
//             files.map(file => this.uploadImage({ file, nameFolder }))
//         );
//     }
// }
// export const cloudService = new CloudService();