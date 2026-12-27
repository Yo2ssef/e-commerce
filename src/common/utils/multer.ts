import multer from 'multer';
import type { Request } from 'express';
import { fileTypeFromBuffer } from 'file-type';
import { randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { BadRequestException } from '@nestjs/common';
import { tmpdir } from 'node:os';
import { StorageApproachEnum } from '../enum/index.js';
import { FileType } from '../types/index.js';
import { IUploadConfigOptions } from '../interface/index.js';
import { IFileUploadResponse, IProcessFieldsOptions, IProcessFileOptions, IProcessFilesOptions } from '../interface/index.js';

export const fileUpload = ({
    maxFileSize = 2,
    storageApproach = StorageApproachEnum.MEMORY
}: IUploadConfigOptions = {}): IFileUploadResponse => {
    const storage = storageApproach === StorageApproachEnum.MEMORY ?
        multer.memoryStorage() :
        multer.diskStorage({
            destination(req: Request, file: FileType, callback: Function) {
                callback(null, tmpdir())
            },
            filename(req: Request, file: FileType, callback: Function) {
                callback(null, randomUUID() + "_" + file.originalname)
            },
        })
    return { storage, limits: { fileSize: maxFileSize * 1024 * 1024 } }

}

const processFile = async ({
    file,
    validation = []
}: IProcessFileOptions): Promise<FileType> => {
    if (file.path) {
        file.buffer = await readFile(file.path);
    }

    const result = await fileTypeFromBuffer(file.buffer);

    if (!result || !validation.includes(result.mime)) {
        if (file.path) {
            await unlink(file.path);
        }

        throw new BadRequestException(`Invalid file type. Allowed types: ${validation.join(", ")}`);
    }

    if (file.path) {
        await unlink(file.path);
    }

    return file;
};

const processFiles = async ({
    files = [],
    validation = []
}: IProcessFilesOptions): Promise<FileType[]> => {
    return Promise.all(
        files.map(file => processFile({ file, validation }))
    );
};

const processFields = async ({
    fields = {},
    validation = []
}: IProcessFieldsOptions): Promise<{ field: string; files: FileType[] }[]> => {
    return Promise.all(
        Object.entries(fields).map(async ([field, files]) => ({
            field,
            files: await processFiles({ files: files as FileType[], validation })
        }))
    );
};

export const processUpload = async ({
    req,
    validation = [],
    isRequired = false
}: {
    req: Request;
    validation: string[];
    isRequired?: boolean;
}): Promise<void> => {    
    if (req.file) {
        await processFile({ file: req.file, validation });
    } else if (Array.isArray(req.files)) {
        if (isRequired && !req.files.length) {
            throw new BadRequestException("File is required.");
        }
        await processFiles({ files: req.files, validation });
    } else if (req.files && typeof req.files === "object") {
        const fields = req.files;
        const hasFiles = Object.values(fields).some(files => files.length > 0);
        if (isRequired && !hasFiles) {
            throw new BadRequestException("File is required.");
        }
        await processFields({ fields, validation });
    } else if (isRequired) {
        throw new BadRequestException("File is required.");
    }
};
